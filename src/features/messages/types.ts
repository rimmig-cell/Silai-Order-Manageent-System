/** One chat message (plain data, safe to pass to client components). */
export type ChatMessage = {
  id: string;
  /** "staff" = a Silal sales user; "customer" = the customer. */
  from: "staff" | "customer";
  senderName: string;
  body: string;
  /** "YYYY-MM-DD HH:MM" in UAE time. */
  at: string;
};

export type SendMessageResult = { ok: true; message: ChatMessage } | { ok: false; error: string };
