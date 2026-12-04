/** Something sent along with an automatic message. A payment link has no address for staff. */
export type ChatAttachment = {
  kind: "quotation" | "payment-link" | "receipt";
  label: string;
  href?: string;
};

/** One chat message (plain data, safe to pass to client components). */
export type ChatMessage = {
  id: string;
  /** "staff" = a Silal sales user; "customer" = the customer. */
  from: "staff" | "customer";
  senderName: string;
  body: string;
  /** "YYYY-MM-DD HH:MM" in UAE time. */
  at: string;
  /** The other side has had the chat open since this was sent. */
  read?: boolean;
  /** Sent by the Silal assistant rather than typed by a person. */
  automatic?: boolean;
  attachment?: ChatAttachment;
};

export type SendMessageResult = { ok: true; message: ChatMessage } | { ok: false; error: string };
