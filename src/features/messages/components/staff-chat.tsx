"use client";

import {
  ArrowLeft,
  CheckCheck,
  CreditCard,
  Download,
  FileText,
  MessageCircle,
  SendHorizontal,
  Sparkles,
} from "lucide-react";
import Link from "next/link";
import { Fragment, useEffect, useId, useRef, useState } from "react";

import { sendMessageToCustomerAction } from "@/features/messages/actions";
import { QuickReplies } from "@/features/messages/components/quick-replies";
import { MAX_MESSAGE_LENGTH, MESSAGE_POLL_INTERVAL_MS } from "@/features/messages/constants";
import { GENERAL_SUGGESTIONS, type Suggestion } from "@/features/messages/suggestions";
import type { ChatAttachment, ChatMessage } from "@/features/messages/types";
import { formatDate } from "@/lib/date";
import { cn } from "@/lib/utils";

/**
 * Union by id, ordered by time. Polling and sending can both add a message without duplicates, and
 * a newer copy of a message replaces the old one (its ticks turn blue once it has been read).
 */
export function mergeThread(current: ChatMessage[], incoming: ChatMessage[]): ChatMessage[] {
  const newer = new Map(incoming.map((message) => [message.id, message]));
  let changed = false;
  const updated = current.map((message) => {
    const next = newer.get(message.id);
    newer.delete(message.id);
    if (!next || next.read === message.read) return message;
    changed = true;
    return next;
  });
  if (!changed && newer.size === 0) return current;
  // Array.prototype.sort is stable, so messages sent in the same minute keep their order.
  return [...updated, ...newer.values()].sort((a, b) => a.at.localeCompare(b.at));
}

function Tick({ read }: { read: boolean }) {
  return (
    <CheckCheck
      className={cn("size-3.5", read ? "text-wa-tick" : "text-muted-foreground")}
      aria-label={read ? "Read" : "Delivered"}
    />
  );
}

/** The quotation, payment link or receipt that came with an automatic message. */
function Attachment({ attachment }: { attachment: ChatAttachment }) {
  const Icon = { quotation: FileText, "payment-link": CreditCard, receipt: Download }[
    attachment.kind
  ];
  const box =
    "mt-2 flex items-center justify-center gap-2 rounded-xl px-3 py-2 text-sm font-semibold";
  const content = (
    <>
      <Icon className="size-4 shrink-0" aria-hidden />
      <span dir="auto">{attachment.label}</span>
    </>
  );
  if (!attachment.href) {
    return (
      <p className={cn(box, "border-wa-header/30 text-wa-header border border-dashed bg-white/70")}>
        {content}
        <span className="sr-only"> (payment link sent to the customer)</span>
      </p>
    );
  }
  return (
    <a href={attachment.href} className={cn(box, "bg-wa-header hover:bg-wa-header/90 text-white")}>
      {content}
    </a>
  );
}

/** The sales user's side of the conversation with one customer. */
export function StaffChat({
  customerId,
  customerName,
  customerCode,
  myName,
  initialMessages,
  variant = "page",
  suggestions = GENERAL_SUGGESTIONS,
}: {
  /** Ready-made Arabic messages offered above the message box. */
  suggestions?: Suggestion[];
  /**
   * "page" fills the chat screen; "panel" sits beside other content; "tab" fits under a header;
   * "fill" takes exactly the size of its (positioned) container, without ever stretching it.
   */
  variant?: "page" | "panel" | "tab" | "fill";
  customerId: string;
  customerName: string;
  customerCode: string;
  myName: string;
  initialMessages: ChatMessage[];
}) {
  const [messages, setMessages] = useState<ChatMessage[]>(initialMessages);
  const [draft, setDraft] = useState("");
  const [sending, setSending] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [live, setLive] = useState(true);
  const scroller = useRef<HTMLDivElement>(null);
  const input = useRef<HTMLInputElement>(null);
  const [repliesOpen, setRepliesOpen] = useState(true);
  const repliesId = useId();

  // Keep the newest message in view (scrolls the chat only, never the page).
  useEffect(() => {
    const element = scroller.current;
    if (!element) return;
    element.scrollTo({
      top: element.scrollHeight,
      behavior: window.matchMedia("(prefers-reduced-motion: reduce)").matches ? "auto" : "smooth",
    });
  }, [messages.length]);

  // Real-time: look for the customer's replies every few seconds while the tab is visible.
  useEffect(() => {
    let stopped = false;
    let timer: ReturnType<typeof setTimeout> | undefined;

    async function tick() {
      if (stopped) return;
      if (document.visibilityState === "visible") {
        try {
          const response = await fetch(`/api/user/customers/${customerId}/messages`, {
            cache: "no-store",
          });
          if (stopped) return;
          if (response.status === 401 || response.status === 404) {
            stopped = true;
            setLive(false);
            setError(
              response.status === 401
                ? "Your session has ended. Please sign in again."
                : "This customer is no longer available.",
            );
            return;
          }
          if (!response.ok) throw new Error("refresh failed");
          const data = (await response.json()) as { messages: ChatMessage[] };
          setLive(true);
          setMessages((current) => mergeThread(current, data.messages));
        } catch {
          if (!stopped) setLive(false);
        }
      }
      if (!stopped) timer = setTimeout(tick, MESSAGE_POLL_INTERVAL_MS);
    }

    timer = setTimeout(tick, MESSAGE_POLL_INTERVAL_MS);
    return () => {
      stopped = true;
      clearTimeout(timer);
    };
  }, [customerId]);

  async function send() {
    const text = draft.trim();
    if (!text || sending) return;
    setSending(true);
    setError(null);
    const result = await sendMessageToCustomerAction(customerId, text);
    setSending(false);
    if (result.ok) {
      setDraft("");
      setMessages((current) => mergeThread(current, [result.message]));
    } else {
      setError(result.error);
    }
  }

  /** Fills the message box; the user still decides whether to send it. */
  function pick(text: string) {
    setDraft(text);
    input.current?.focus();
  }

  return (
    <section
      aria-label={`Chat with ${customerName}`}
      className={cn(
        "shadow-soft text-wa-text flex w-full min-w-0 flex-col overflow-hidden border bg-white",
        variant === "page" && "mx-auto h-[calc(100dvh-13rem)] min-h-[26rem] max-w-2xl rounded-3xl",
        variant === "panel" && "h-[34rem] max-h-[calc(100dvh-6rem)] min-h-[26rem] rounded-2xl",
        variant === "fill" && "absolute inset-0 rounded-2xl",
        variant === "tab" && "h-[calc(100dvh-15rem)] max-h-[36rem] min-h-[26rem] rounded-2xl",
      )}
    >
      <header className="bg-wa-header flex items-center gap-3 px-4 py-2.5 text-white">
        {variant === "page" ? (
          <Link
            href={`/user/customers/${customerId}`}
            aria-label="Back to customer"
            className="flex size-9 shrink-0 items-center justify-center rounded-full hover:bg-white/10"
          >
            <ArrowLeft className="size-5" aria-hidden />
          </Link>
        ) : null}
        <span
          aria-hidden
          className="flex size-10 shrink-0 items-center justify-center rounded-full bg-white/20 font-semibold"
        >
          {customerName.trim().charAt(0).toUpperCase()}
        </span>
        <div className="min-w-0 flex-1 leading-tight">
          <p className="truncate font-semibold">{customerName}</p>
          <p className="flex items-center gap-1.5 text-xs text-white/90">
            <span
              aria-hidden
              className={cn(
                "size-2 rounded-full",
                live ? "bg-wa-out motion-safe:animate-pulse" : "bg-amber-400",
              )}
            />
            {live ? "live · " : "reconnecting… · "}
            {customerCode}
          </p>
        </div>
      </header>

      <div
        ref={scroller}
        role="log"
        aria-live="polite"
        aria-label="Conversation"
        className="bg-wa-wall relative min-h-0 flex-1 space-y-2.5 overflow-y-auto [background-image:radial-gradient(var(--color-wa-dot)_1px,transparent_1px)] [background-size:18px_18px] px-3 py-4 sm:px-5"
      >
        {messages.length === 0 ? (
          <div className="mx-auto grid max-w-xs justify-items-center gap-2 rounded-2xl bg-white/95 px-5 py-4 text-center shadow-sm">
            <span
              aria-hidden
              className="bg-wa-out text-wa-header flex size-11 items-center justify-center rounded-full"
            >
              <MessageCircle className="size-5" />
            </span>
            <p className="text-sm font-semibold">No messages yet</p>
            <p className="text-muted-foreground text-xs">
              Pick a quick reply below or type your own. {customerName} will see it as soon as they
              sign in.
            </p>
          </div>
        ) : null}

        {messages.map((message, index) => {
          const day = message.at.slice(0, 10);
          const newDay = index === 0 || messages[index - 1].at.slice(0, 10) !== day;
          const mine = message.from === "staff";
          return (
            <Fragment key={message.id}>
              {newDay ? (
                <div className="flex justify-center">
                  <span className="rounded-lg bg-white/90 px-3 py-1 text-xs font-medium text-stone-600 shadow-sm">
                    {formatDate(day)}
                  </span>
                </div>
              ) : null}
              <div className={cn("flex", mine && "justify-end")}>
                <div
                  className={cn(
                    "max-w-[80%] rounded-2xl px-3.5 py-2 text-sm shadow-sm",
                    mine ? "bg-wa-out rounded-tr-sm" : "rounded-tl-sm bg-white",
                  )}
                >
                  {mine && (message.automatic || message.senderName !== myName) ? (
                    <p className="text-wa-header text-xs font-semibold">
                      {message.senderName}
                      {message.automatic ? " · automatic" : ""}
                    </p>
                  ) : null}
                  {!mine ? (
                    <p className="text-wa-header text-xs font-semibold">{message.senderName}</p>
                  ) : null}
                  <p dir="auto" className="[overflow-wrap:anywhere] whitespace-pre-wrap">
                    {message.body}
                  </p>
                  {message.attachment ? <Attachment attachment={message.attachment} /> : null}
                  <span className="text-muted-foreground mt-1 flex items-center justify-end gap-1 text-[10px]">
                    {message.at.slice(11)}
                    {mine ? <Tick read={message.read === true} /> : null}
                  </span>
                </div>
              </div>
            </Fragment>
          );
        })}
      </div>

      {error ? (
        <p role="alert" className="bg-red-50 px-4 py-2 text-xs text-red-800">
          {error}
        </p>
      ) : null}

      <QuickReplies
        id={repliesId}
        open={repliesOpen}
        suggestions={suggestions}
        selected={draft}
        onPick={pick}
      />

      <form
        onSubmit={(event) => {
          event.preventDefault();
          void send();
        }}
        className={cn(
          "bg-wa-bar flex items-center gap-2 px-3 pt-1 pb-3",
          !repliesOpen && "border-t pt-3",
        )}
      >
        <button
          type="button"
          aria-label="Quick replies"
          aria-expanded={repliesOpen}
          aria-controls={repliesId}
          title={repliesOpen ? "Hide quick replies" : "Show quick replies"}
          onClick={() => setRepliesOpen((value) => !value)}
          className={cn(
            "focus-visible:ring-ring/50 flex size-10 shrink-0 items-center justify-center rounded-full border transition-colors focus-visible:ring-3 focus-visible:outline-none",
            repliesOpen
              ? "bg-wa-out border-wa-send text-wa-header"
              : "text-muted-foreground bg-white",
          )}
        >
          <Sparkles className="size-5" aria-hidden />
        </button>
        <input
          ref={input}
          dir="auto"
          value={draft}
          onChange={(event) => setDraft(event.target.value)}
          maxLength={MAX_MESSAGE_LENGTH}
          aria-label={`Message ${customerName}`}
          placeholder={`Message ${customerName}`}
          autoComplete="off"
          className="focus-visible:ring-ring/50 h-10 min-w-0 flex-1 rounded-full border bg-white px-4 text-sm shadow-sm outline-none focus-visible:ring-3"
        />
        <button
          type="submit"
          disabled={sending || draft.trim() === ""}
          aria-label="Send message"
          className="bg-wa-send hover:bg-wa-header focus-visible:ring-ring/50 flex size-10 shrink-0 items-center justify-center rounded-full text-white shadow-sm focus-visible:ring-3 focus-visible:outline-none disabled:cursor-not-allowed disabled:opacity-50"
        >
          <SendHorizontal className="size-5" aria-hidden />
        </button>
      </form>
    </section>
  );
}
