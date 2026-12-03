"use client";

import { CheckCheck, CreditCard, Download, FileText, SendHorizontal } from "lucide-react";
import Link from "next/link";
import { useEffect, useRef, useState } from "react";

import { BrandMark } from "@/components/layout/brand-mark";
import { MAX_MESSAGE_LENGTH } from "@/features/messages/constants";
import { sendCustomerMessageAction } from "@/features/messages/actions";
import type { ChatMessage } from "@/features/messages/types";
import { respondInChatAction } from "@/features/quotations/actions";
import {
  CAUGHT_UP_TEXT,
  askText,
  confirmationText,
  leadForNew,
  leadForNext,
  messageItem,
  presentQuotation,
  replyLabel,
  type ChatItem,
  orderUpdates,
  type ChatOrder,
  type ChatQuotation,
} from "@/features/quotations/chat-script";
import { formatDate, formatDateTime } from "@/lib/date";
import { formatAED } from "@/lib/money";
import { VAT_PERCENT } from "@/lib/pricing";
import { cn } from "@/lib/utils";

/** How often the chat checks for changes (new approvals, answers from another window...). */
export const POLL_INTERVAL_MS = 4000;

function clockNow(): string {
  return new Intl.DateTimeFormat("en-GB", {
    hour: "2-digit",
    minute: "2-digit",
    timeZone: "Asia/Dubai",
  }).format(new Date());
}

function prefersReducedMotion(): boolean {
  return window.matchMedia("(prefers-reduced-motion: reduce)").matches;
}

function isInstant(item: ChatItem): boolean {
  return item.kind === "date" || item.kind === "me" || ("instant" in item && item.instant === true);
}

/** How long the assistant "types" before a message appears. */
function typingDelay(item: ChatItem): number {
  if (item.kind === "quote") return 900;
  if (item.kind === "ask") return 600;
  if (item.kind === "link") return 400;
  if (item.kind === "bot") return 500 + Math.min(item.text.length * 8, 700);
  return 0;
}

function Time({ value, ticks }: { value: string; ticks?: boolean }) {
  return (
    <span className="text-muted-foreground mt-1 flex items-center justify-end gap-1 text-[10px]">
      {value}
      {ticks ? <CheckCheck className="size-3.5 text-sky-500" aria-label="Read" /> : null}
    </span>
  );
}

function BotBubble({ children, time }: { children: React.ReactNode; time: string }) {
  return (
    <div className="flex">
      <div className="max-w-[85%] rounded-2xl rounded-tl-sm bg-white px-3.5 py-2 text-sm shadow-sm">
        {children}
        <Time value={time} />
      </div>
    </div>
  );
}

function QuoteCard({ quotation, time }: { quotation: ChatQuotation; time: string }) {
  return (
    <div className="flex">
      <div className="w-full max-w-sm overflow-hidden rounded-2xl rounded-tl-sm bg-white text-sm shadow-sm">
        <div className="bg-navy flex items-center justify-between gap-3 px-4 py-2.5 text-white">
          <span className="flex items-center gap-2 font-mono text-sm font-semibold">
            <FileText className="size-4" aria-hidden /> {quotation.number}
          </span>
          <span className="text-[11px] text-white/80">
            Valid until {formatDate(quotation.validUntil)}
          </span>
        </div>

        <ul className="divide-y px-4">
          {quotation.items.map((item) => (
            <li key={`${item.name}-${item.unit}`} className="flex justify-between gap-3 py-2.5">
              <span>
                <span className="block font-medium">{item.name}</span>
                <span className="text-muted-foreground block text-xs">
                  {item.quantity} × {item.unit} @ {formatAED(item.unitPriceFils)}
                </span>
              </span>
              <span className="shrink-0 font-medium">{formatAED(item.lineTotalFils)}</span>
            </li>
          ))}
        </ul>

        <dl className="bg-muted/40 grid gap-1 border-t px-4 py-3 text-xs">
          <div className="flex justify-between">
            <dt>Subtotal</dt>
            <dd>{formatAED(quotation.subtotalFils)}</dd>
          </div>
          <div className="flex justify-between">
            <dt>{quotation.deliveryMethodName}</dt>
            <dd>{formatAED(quotation.deliveryChargeFils)}</dd>
          </div>
          <div className="flex justify-between">
            <dt>VAT ({VAT_PERCENT}%)</dt>
            <dd>{formatAED(quotation.vatFils)}</dd>
          </div>
          <div className="flex justify-between border-t pt-1.5 text-sm font-semibold">
            <dt>Total</dt>
            <dd>{formatAED(quotation.totalFils)}</dd>
          </div>
        </dl>

        <div className="flex items-center justify-between border-t px-4 py-2">
          <Link
            href={`/customer/quotations/${quotation.id}`}
            className="text-primary text-xs font-medium hover:underline"
          >
            View full details
          </Link>
          <Time value={time} />
        </div>
      </div>
    </div>
  );
}

export function CustomerChat({
  initialItems,
  initialQueue,
  initialOpenId,
  quotations,
  initialOrders = [],
  initialMessages = [],
  firstName,
  customerName,
}: {
  initialItems: ChatItem[];
  /** Pending quotations still to be shown, one at a time, after each answer. */
  initialQueue: string[];
  /** The quotation the assistant is already waiting on. */
  initialOpenId: string | null;
  /** Every quotation, so the chat can read their live state. */
  quotations: ChatQuotation[];
  firstName: string;
  customerName: string;
  /** The customer's sales orders, so payment links and receipts can be sent live. */
  initialOrders?: ChatOrder[];
  /** Messages already in the thread with the Silal sales team (already part of `initialItems`). */
  initialMessages?: ChatMessage[];
}) {
  const [items, setItems] = useState<ChatItem[]>(initialItems);
  const [revealed, setRevealed] = useState(0);
  const [byId, setById] = useState<Record<string, ChatQuotation>>(() =>
    Object.fromEntries(quotations.map((q) => [q.id, q])),
  );
  const [choice, setChoice] = useState<Record<string, "accept" | "reject">>({});
  const [reasonForId, setReasonForId] = useState<string | null>(null);
  const [reason, setReason] = useState("");
  const [busy, setBusy] = useState(false);
  const [live, setLive] = useState(true);
  const [draft, setDraft] = useState("");
  const [sending, setSending] = useState(false);

  // Conversation state that must always be current inside timers and async callbacks.
  const queueRef = useRef<string[]>([...initialQueue]);
  const openRef = useRef<string | null>(initialOpenId);
  const byIdRef = useRef<Record<string, ChatQuotation>>(byId);
  const answeringRef = useRef<Set<string>>(new Set());
  const counter = useRef(0);
  const scroller = useRef<HTMLDivElement>(null);
  const ordersRef = useRef<Record<string, ChatOrder>>(
    Object.fromEntries(initialOrders.map((order) => [order.id, order])),
  );
  const snapshotRef = useRef<
    (list: ChatQuotation[], orders: ChatOrder[], messages: ChatMessage[]) => void
  >(() => {});
  // Ids of thread messages already on screen, so polling and sending never show one twice.
  const messagesSeenRef = useRef<Set<string>>(new Set(initialMessages.map((m) => m.id)));

  const typing = revealed < items.length && !isInstant(items[revealed]);
  const reasonFor = reasonForId ? byId[reasonForId] : undefined;

  // Reveal messages one by one; the assistant "types" before each of its messages.
  useEffect(() => {
    if (revealed >= items.length) return;
    const next = items[revealed];
    const delay = isInstant(next) || prefersReducedMotion() ? 0 : typingDelay(next);
    const timer = setTimeout(() => setRevealed((count) => count + 1), delay);
    return () => clearTimeout(timer);
  }, [revealed, items]);

  // Keep the newest message in view (scrolls the chat only, never the page).
  useEffect(() => {
    const element = scroller.current;
    if (!element) return;
    element.scrollTo({
      top: element.scrollHeight,
      behavior: prefersReducedMotion() ? "auto" : "smooth",
    });
  }, [revealed, typing, reasonForId]);

  function append(...next: ChatItem[]) {
    setItems((current) => [...current, ...next]);
  }

  function say(text: string) {
    append({ id: `live-${counter.current++}`, kind: "bot", time: clockNow(), text });
  }

  function remember(next: Record<string, ChatQuotation>) {
    byIdRef.current = next;
    setById(next);
  }

  /** Shows the next waiting quotation, or says we're all caught up. */
  function presentNext(lead?: (q: ChatQuotation) => string) {
    let next: ChatQuotation | undefined;
    while (queueRef.current.length > 0 && !next) {
      const candidate = byIdRef.current[queueRef.current.shift() ?? ""];
      if (candidate && candidate.customerResponse === null) next = candidate;
    }
    if (!next) {
      openRef.current = null;
      say(CAUGHT_UP_TEXT);
      return;
    }
    openRef.current = next.id;
    append(...presentQuotation(next, clockNow(), (lead ?? leadForNext)(next)));
  }

  /** Called once the customer has answered the open quotation. */
  function afterAnswer() {
    openRef.current = null;
    presentNext();
  }

  // Merge what the server now says (new approvals, answers elsewhere, expiry) into the chat.
  /** Adds thread messages that are not on screen yet (from polling or from our own send). */
  function mergeMessages(messages: ChatMessage[]) {
    const fresh = messages.filter((message) => !messagesSeenRef.current.has(message.id));
    if (fresh.length === 0) return;
    for (const message of fresh) messagesSeenRef.current.add(message.id);
    append(...fresh.map(messageItem));
  }

  async function sendDraft() {
    const text = draft.trim();
    if (!text || sending) return;
    setSending(true);
    const result = await sendCustomerMessageAction(text);
    setSending(false);
    if (result.ok) {
      setDraft("");
      mergeMessages([result.message]);
    } else {
      say(result.error);
    }
  }

  function applySnapshot(list: ChatQuotation[], orders: ChatOrder[], messages: ChatMessage[]) {
    mergeMessages(messages);
    const known = byIdRef.current;
    const merged = { ...known };
    const fresh: ChatQuotation[] = [];

    for (const q of list) {
      const prev = known[q.id];
      merged[q.id] = q;

      if (!prev) {
        if (q.customerResponse === null) fresh.push(q);
        continue;
      }

      const answeredElsewhere =
        prev.customerResponse === null &&
        q.customerResponse !== null &&
        !answeringRef.current.has(q.id);
      if (answeredElsewhere) {
        queueRef.current = queueRef.current.filter((id) => id !== q.id);
        if (openRef.current === q.id) {
          setReasonForId((current) => (current === q.id ? null : current));
          const when = q.customerRespondedAt ? ` on ${formatDateTime(q.customerRespondedAt)}` : "";
          say(
            `${q.number} was already ${q.customerResponse}${when} from another window or device.`,
          );
          byIdRef.current = merged;
          afterAnswer();
        }
      } else if (!prev.expired && q.expired && openRef.current === q.id) {
        say(
          `${q.number} has just expired, so it can no longer be accepted. You can still reject it.`,
        );
      }
    }

    byIdRef.current = merged;
    setById(merged);

    // Sales orders: when a manager approves one, the payment link arrives right here; then
    // payment received / rejected and the receipt follow the same way.
    for (const order of orders) {
      const previous = ordersRef.current[order.id];
      ordersRef.current[order.id] = order;
      // A brand-new order was already announced by the acceptance confirmation.
      if (previous === undefined && order.status === "pending_approval") continue;
      const updates = orderUpdates(previous, order, clockNow());
      if (updates.length > 0) {
        append(...updates.map((item) => ({ ...item, id: `${item.id}-${counter.current++}` })));
      }
    }

    if (fresh.length === 0) return;
    for (const q of fresh) queueRef.current.push(q.id);
    if (openRef.current === null) {
      presentNext(leadForNew);
    } else {
      say(
        fresh.length === 1
          ? `A new quotation, ${fresh[0].number}, has just been approved for you. I'll show it after this one.`
          : `${fresh.length} new quotations have just been approved for you. I'll show them after this one.`,
      );
    }
  }

  useEffect(() => {
    snapshotRef.current = applySnapshot;
  });

  // Real-time updates: check the server every few seconds while the tab is visible.
  useEffect(() => {
    let stopped = false;
    let timer: ReturnType<typeof setTimeout> | undefined;

    async function tick() {
      if (stopped) return;
      if (document.visibilityState === "visible") {
        try {
          const response = await fetch("/api/customer/chat", { cache: "no-store" });
          if (stopped) return;
          if (response.status === 401) {
            stopped = true;
            setLive(false);
            say("Your session has ended. Please sign in again to continue.");
            return;
          }
          if (!response.ok) throw new Error("refresh failed");
          const data = (await response.json()) as {
            quotations: ChatQuotation[];
            orders?: ChatOrder[];
            messages?: ChatMessage[];
          };
          setLive(true);
          snapshotRef.current(data.quotations, data.orders ?? [], data.messages ?? []);
        } catch {
          if (!stopped) setLive(false);
        }
      }
      if (!stopped) timer = setTimeout(tick, POLL_INTERVAL_MS);
    }

    timer = setTimeout(tick, POLL_INTERVAL_MS);
    return () => {
      stopped = true;
      clearTimeout(timer);
    };
    // The polling loop is set up once; it reaches current state through refs.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  async function submit(
    quotation: ChatQuotation,
    response: "accept" | "reject",
    comment: string | null,
  ) {
    setBusy(true);
    const result = await respondInChatAction(quotation.id, response, comment);
    setBusy(false);

    if (result.ok) {
      const updated: ChatQuotation = {
        ...quotation,
        customerResponse: result.response,
        customerRespondedName: result.name,
        customerRespondedAt: result.at,
        customerComment: comment,
        salesOrderEligible: result.eligible,
      };
      remember({ ...byIdRef.current, [quotation.id]: updated });
      say(
        confirmationText(
          result.response,
          firstName,
          quotation.number,
          result.at,
          result.orderNumber,
        ),
      );
      afterAnswer();
      return;
    }

    // Let the customer try again (e.g. reject an expired quotation).
    answeringRef.current.delete(quotation.id);
    setChoice((current) => {
      const rest = { ...current };
      delete rest[quotation.id];
      return rest;
    });
    say(result.message);
  }

  function choose(quotation: ChatQuotation, response: "accept" | "reject") {
    answeringRef.current.add(quotation.id);
    setChoice((current) => ({ ...current, [quotation.id]: response }));
    append({
      id: `live-${counter.current++}`,
      kind: "me",
      time: clockNow(),
      text: replyLabel(response === "accept" ? "accepted" : "rejected"),
    });

    if (response === "reject") {
      say(
        "I'm sorry to hear that. Would you like to tell us why? You can type a reason below, or skip.",
      );
      setReasonForId(quotation.id);
      return;
    }
    void submit(quotation, "accept", null);
  }

  function sendReason(skip: boolean) {
    const quotation = reasonFor;
    if (!quotation) return;
    const text = skip ? "" : reason.trim();
    append({ id: `live-${counter.current++}`, kind: "me", time: clockNow(), text: text || "Skip" });
    setReasonForId(null);
    setReason("");
    void submit(quotation, "reject", text || null);
  }

  return (
    <section
      aria-label="Chat with the Silal assistant"
      className="shadow-soft mx-auto flex h-[calc(100dvh-9.5rem)] min-h-[34rem] w-full max-w-2xl flex-col overflow-hidden rounded-3xl border bg-white lg:h-[calc(100dvh-7rem)]"
    >
      {/* Header */}
      <header className="bg-navy flex items-center gap-3 px-4 py-3 text-white">
        <BrandMark className="size-10 rounded-full" />
        <div className="min-w-0 flex-1 leading-tight">
          <p className="font-semibold">Silal Sales Assistant</p>
          <p className="flex items-center gap-1.5 text-xs text-white/70">
            <span
              aria-hidden
              className={cn(
                "size-2 rounded-full",
                live ? "bg-emerald-400 motion-safe:animate-pulse" : "bg-amber-400",
              )}
            />
            {live ? "online · live updates" : "reconnecting…"}
          </p>
        </div>
        <p className="hidden max-w-[14rem] truncate rounded-full bg-white/10 px-3 py-1 text-xs text-white/90 sm:block">
          {customerName}
        </p>
      </header>

      {/* Conversation */}
      <div
        ref={scroller}
        role="log"
        aria-live="polite"
        aria-label="Conversation"
        className="bg-secondary/60 flex-1 space-y-2.5 overflow-y-auto [background-image:radial-gradient(oklch(0.7_0.03_255/0.22)_1px,transparent_1px)] [background-size:18px_18px] px-3 py-4 sm:px-5"
      >
        {items.slice(0, revealed).map((item) => {
          switch (item.kind) {
            case "date":
              return (
                <div key={item.id} className="flex justify-center">
                  <span className="rounded-lg bg-white/90 px-3 py-1 text-xs font-medium text-stone-600 shadow-sm">
                    {item.text}
                  </span>
                </div>
              );
            case "bot":
              return (
                <BotBubble key={item.id} time={item.time}>
                  {item.text}
                </BotBubble>
              );
            case "quote":
              return <QuoteCard key={item.id} quotation={item.quotation} time={item.time} />;
            case "ask": {
              const current = byId[item.quotationId];
              if (!current) return null;
              const waiting = current.customerResponse === null && !choice[current.id];
              return (
                <div key={item.id} className="flex">
                  <div className="w-full max-w-sm overflow-hidden rounded-2xl rounded-tl-sm bg-white text-sm shadow-sm">
                    <div className="px-3.5 pt-2 pb-1">
                      {askText(current)}
                      <Time value={item.time} />
                    </div>
                    {waiting ? (
                      <div className="divide-y border-t">
                        <button
                          type="button"
                          onClick={() => choose(current, "accept")}
                          disabled={busy || current.expired}
                          className="text-primary hover:bg-accent focus-visible:bg-accent w-full py-2.5 text-center text-sm font-medium transition-colors focus-visible:outline-none disabled:cursor-not-allowed disabled:opacity-40"
                        >
                          Accept Quotation
                        </button>
                        <button
                          type="button"
                          onClick={() => choose(current, "reject")}
                          disabled={busy}
                          className="text-destructive hover:bg-destructive/5 focus-visible:bg-destructive/5 w-full py-2.5 text-center text-sm font-medium transition-colors focus-visible:outline-none disabled:cursor-not-allowed disabled:opacity-40"
                        >
                          Reject Quotation
                        </button>
                      </div>
                    ) : null}
                  </div>
                </div>
              );
            }
            case "link":
              return (
                <div key={item.id} className="flex">
                  <div className="rounded-2xl rounded-tl-sm bg-white p-2.5 shadow-sm">
                    {item.variant === "receipt" ? (
                      <a
                        href={item.href}
                        className="bg-primary hover:bg-primary/90 focus-visible:ring-ring/50 inline-flex items-center gap-2 rounded-full px-5 py-2.5 text-sm font-semibold text-white focus-visible:ring-3 focus-visible:outline-none"
                      >
                        <Download className="size-4" aria-hidden /> {item.label}
                      </a>
                    ) : (
                      <Link
                        href={item.href as `/customer/orders/${string}/pay`}
                        className="bg-primary hover:bg-primary/90 focus-visible:ring-ring/50 inline-flex items-center gap-2 rounded-full px-5 py-2.5 text-sm font-semibold text-white focus-visible:ring-3 focus-visible:outline-none"
                      >
                        <CreditCard className="size-4" aria-hidden /> {item.label}
                      </Link>
                    )}
                    <Time value={item.time} />
                  </div>
                </div>
              );
            case "staff":
              return (
                <div key={item.id} className="flex">
                  <div className="max-w-[85%] rounded-2xl rounded-tl-sm bg-white px-3.5 py-2 text-sm shadow-sm">
                    <p className="text-primary text-xs font-semibold">
                      {item.senderName} · Silal sales team
                    </p>
                    <p className="mt-0.5 [overflow-wrap:anywhere] whitespace-pre-wrap">
                      {item.text}
                    </p>
                    <Time value={item.time} />
                  </div>
                </div>
              );
            case "me":
              return (
                <div key={item.id} className="flex justify-end">
                  <div className="max-w-[80%] rounded-2xl rounded-tr-sm bg-emerald-100 px-3.5 py-2 text-sm [overflow-wrap:anywhere] whitespace-pre-wrap shadow-sm">
                    {item.text}
                    <Time value={item.time} ticks />
                  </div>
                </div>
              );
          }
        })}

        {typing ? (
          <div className="flex" aria-hidden>
            <div className="flex items-center gap-1 rounded-2xl rounded-tl-sm bg-white px-4 py-3 shadow-sm">
              {[0, 150, 300].map((delay) => (
                <span
                  key={delay}
                  style={{ animationDelay: `${delay}ms` }}
                  className="size-2 rounded-full bg-stone-400 motion-safe:animate-bounce"
                />
              ))}
            </div>
          </div>
        ) : null}
        {typing ? <span className="sr-only">The assistant is typing</span> : null}
      </div>

      {/* Input bar */}
      {reasonFor ? (
        <form
          onSubmit={(event) => {
            event.preventDefault();
            sendReason(false);
          }}
          className="flex items-center gap-2 border-t bg-stone-100 px-3 py-3"
        >
          <input
            value={reason}
            onChange={(event) => setReason(event.target.value)}
            maxLength={500}
            aria-label="Reason for rejecting (optional)"
            placeholder="Type a reason (optional)"
            className="focus-visible:ring-ring/50 h-10 flex-1 rounded-full border bg-white px-4 text-sm outline-none focus-visible:ring-3"
          />
          <button
            type="submit"
            aria-label="Send reason"
            className="bg-primary hover:bg-primary/90 focus-visible:ring-ring/50 flex size-10 items-center justify-center rounded-full text-white focus-visible:ring-3 focus-visible:outline-none"
          >
            <SendHorizontal className="size-5" aria-hidden />
          </button>
          <button
            type="button"
            onClick={() => sendReason(true)}
            className="text-muted-foreground hover:text-foreground rounded-full px-3 py-2 text-sm font-medium"
          >
            Skip
          </button>
        </form>
      ) : (
        <form
          onSubmit={(event) => {
            event.preventDefault();
            void sendDraft();
          }}
          className="flex items-center gap-2 border-t bg-stone-100 px-3 py-3"
        >
          <input
            value={draft}
            onChange={(event) => setDraft(event.target.value)}
            maxLength={MAX_MESSAGE_LENGTH}
            aria-label="Message the Silal sales team"
            placeholder="Message the Silal sales team"
            autoComplete="off"
            className="focus-visible:ring-ring/50 h-10 flex-1 rounded-full border bg-white px-4 text-sm outline-none focus-visible:ring-3"
          />
          <button
            type="submit"
            disabled={sending || draft.trim() === ""}
            aria-label="Send message"
            className="bg-primary hover:bg-primary/90 focus-visible:ring-ring/50 flex size-10 items-center justify-center rounded-full text-white focus-visible:ring-3 focus-visible:outline-none disabled:cursor-not-allowed disabled:opacity-50"
          >
            <SendHorizontal className="size-5" aria-hidden />
          </button>
        </form>
      )}
    </section>
  );
}
