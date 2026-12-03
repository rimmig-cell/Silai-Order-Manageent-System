"use client";

import { ArrowLeft, CheckCheck, SendHorizontal } from "lucide-react";
import Link from "next/link";
import { Fragment, useEffect, useRef, useState } from "react";

import { sendMessageToCustomerAction } from "@/features/messages/actions";
import { MAX_MESSAGE_LENGTH, MESSAGE_POLL_INTERVAL_MS } from "@/features/messages/constants";
import type { ChatMessage } from "@/features/messages/types";
import { formatDate } from "@/lib/date";
import { cn } from "@/lib/utils";

/** Union by id, ordered by time. Polling and sending can both add a message without duplicates. */
export function mergeThread(current: ChatMessage[], incoming: ChatMessage[]): ChatMessage[] {
  const known = new Set(current.map((message) => message.id));
  const fresh = incoming.filter((message) => !known.has(message.id));
  if (fresh.length === 0) return current;
  // Array.prototype.sort is stable, so messages sent in the same minute keep their order.
  return [...current, ...fresh].sort((a, b) => a.at.localeCompare(b.at));
}

function Tick() {
  return <CheckCheck className="text-wa-tick size-3.5" aria-label="Sent" />;
}

/** The sales user's side of the conversation with one customer. */
export function StaffChat({
  customerId,
  customerName,
  customerCode,
  myName,
  initialMessages,
  variant = "page",
}: {
  /** "page" fills the chat screen; "panel" sits inside another page. */
  variant?: "page" | "panel";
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

  return (
    <section
      aria-label={`Chat with ${customerName}`}
      className={cn(
        "shadow-soft text-wa-text flex w-full min-w-0 flex-col overflow-hidden border bg-white",
        variant === "page"
          ? "mx-auto h-[calc(100dvh-13rem)] min-h-[30rem] max-w-2xl rounded-3xl"
          : "h-[36rem] rounded-2xl",
      )}
    >
      <header className="bg-wa-header flex items-center gap-3 px-4 py-3 text-white">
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
        className="bg-wa-wall flex-1 space-y-2.5 overflow-y-auto [background-image:radial-gradient(var(--color-wa-dot)_1px,transparent_1px)] [background-size:18px_18px] px-3 py-4 sm:px-5"
      >
        {messages.length === 0 ? (
          <p className="text-muted-foreground mx-auto max-w-xs rounded-xl bg-white/90 px-4 py-3 text-center text-sm shadow-sm">
            No messages yet. Say hello to {customerName}. They will see it in their chat as soon as
            they sign in.
          </p>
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
                  {mine && message.senderName !== myName ? (
                    <p className="text-wa-header text-xs font-semibold">{message.senderName}</p>
                  ) : null}
                  {!mine ? (
                    <p className="text-wa-header text-xs font-semibold">{message.senderName}</p>
                  ) : null}
                  <p className="[overflow-wrap:anywhere] whitespace-pre-wrap">{message.body}</p>
                  <span className="text-muted-foreground mt-1 flex items-center justify-end gap-1 text-[10px]">
                    {message.at.slice(11)}
                    {mine ? <Tick /> : null}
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

      <form
        onSubmit={(event) => {
          event.preventDefault();
          void send();
        }}
        className="bg-wa-bar flex items-center gap-2 border-t px-3 py-3"
      >
        <input
          value={draft}
          onChange={(event) => setDraft(event.target.value)}
          maxLength={MAX_MESSAGE_LENGTH}
          aria-label={`Message ${customerName}`}
          placeholder={`Message ${customerName}`}
          autoComplete="off"
          className="focus-visible:ring-ring/50 h-10 flex-1 rounded-full border bg-white px-4 text-sm outline-none focus-visible:ring-3"
        />
        <button
          type="submit"
          disabled={sending || draft.trim() === ""}
          aria-label="Send message"
          className="bg-wa-send hover:bg-wa-header focus-visible:ring-ring/50 flex size-10 items-center justify-center rounded-full text-white focus-visible:ring-3 focus-visible:outline-none disabled:cursor-not-allowed disabled:opacity-50"
        >
          <SendHorizontal className="size-5" aria-hidden />
        </button>
      </form>
    </section>
  );
}
