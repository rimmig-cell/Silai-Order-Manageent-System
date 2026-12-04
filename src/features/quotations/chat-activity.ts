// What the Silal assistant has sent a customer (quotations, approvals, payment links, receipts)
// and how the customer answered, as thread entries for the sales user's side of the chat. The
// wording comes from the customer's own chat script, so both screens show the same messages.

import type { ChatAttachment, ChatMessage } from "@/features/messages/types";
import {
  confirmationText,
  leadForNew,
  orderUpdates,
  receiptHref,
  replyLabel,
  type ChatOrder,
  type ChatQuotation,
} from "@/features/quotations/chat-script";
import type { CustomerResponse } from "@/features/quotations/constants";
import { arMoney } from "@/features/quotations/chat-arabic";

export const ASSISTANT_NAME = "Silal Assistant";

/** Times are "YYYY-MM-DD HH:MM:SS" in UAE time. */
export type SentQuotation = {
  id: string;
  number: string;
  issueDate: string;
  validUntil: string;
  totalFils: number;
  approvedAt: string;
  response: CustomerResponse | null;
  respondedAt: string | null;
  respondedName: string | null;
  comment: string | null;
  order: {
    id: string;
    number: string;
    totalFils: number;
    rejected: boolean;
    approvedAt: string | null;
    rejectedAt: string | null;
  } | null;
  payments: {
    id: string;
    status: "pending_verification" | "verified" | "rejected" | "failed";
    /** Card payments are confirmed at once, so they are never "waiting". */
    byCard: boolean;
    submittedAt: string;
    reviewedAt: string | null;
    note: string | null;
    receiptNumber: string | null;
  }[];
};

export type TimedMessage = ChatMessage & { sortAt: string };

export function chatActivity(quotations: SentQuotation[]): TimedMessage[] {
  const entries: TimedMessage[] = [];

  const add = (
    id: string,
    at: string,
    body: string,
    extra: { from?: "customer"; senderName?: string; attachment?: ChatAttachment } = {},
  ) => {
    entries.push({
      id,
      from: extra.from ?? "staff",
      senderName: extra.senderName ?? ASSISTANT_NAME,
      automatic: extra.from === undefined,
      body,
      at: at.slice(0, 16),
      sortAt: at,
      ...(extra.attachment ? { attachment: extra.attachment } : {}),
    });
  };

  for (const q of quotations) {
    // The script only needs these fields for the messages used here.
    const card = { number: q.number, issueDate: q.issueDate, validUntil: q.validUntil };
    add(`auto-quote-${q.id}`, q.approvedAt, leadForNew(card as ChatQuotation), {
      attachment: {
        kind: "quotation",
        label: `${q.number} · ${arMoney(q.totalFils)}`,
        href: `/user/quotations/${q.id}`,
      },
    });

    if (q.response && q.respondedAt) {
      const name = q.respondedName ?? "Customer";
      const reply = replyLabel(q.response);
      add(`auto-reply-${q.id}`, q.respondedAt, q.comment ? `${reply}\n${q.comment}` : reply, {
        from: "customer",
        senderName: name,
      });
      add(
        `auto-confirm-${q.id}`,
        q.respondedAt,
        confirmationText(
          q.response,
          name.split(" ")[0] ?? name,
          q.number,
          q.respondedAt.slice(0, 16),
          q.order?.number,
        ),
      );
    }

    if (!q.order) continue;
    const base: ChatOrder = {
      id: q.order.id,
      number: q.order.number,
      totalFils: q.order.totalFils,
      status: "approved",
      paymentStatus: null,
      paymentNote: null,
      receiptPaymentId: null,
      receiptNumber: null,
    };

    /** Adds the assistant's message for a change of order state, with its link if it has one. */
    const report = (tag: string, at: string, previous: ChatOrder | undefined, next: ChatOrder) => {
      const items = orderUpdates(previous, next, "");
      const text = items.find((item) => item.kind === "bot");
      const link = items.find((item) => item.kind === "link");
      if (!text) return;
      add(`auto-${tag}`, at, text.text, {
        attachment: link
          ? link.variant === "receipt"
            ? { kind: "receipt", label: link.label, href: receiptHref(next.receiptPaymentId ?? "") }
            : // Only the customer can pay, so the sales user sees that the link was sent.
              { kind: "payment-link", label: link.label }
          : undefined,
      });
    };

    if (q.order.rejected && q.order.rejectedAt) {
      report(`order-${q.order.id}-rejected`, q.order.rejectedAt, undefined, {
        ...base,
        status: "rejected",
      });
    }
    if (q.order.approvedAt) {
      report(`order-${q.order.id}-approved`, q.order.approvedAt, undefined, base);
    }

    for (const payment of q.payments) {
      const waiting: ChatOrder = { ...base, paymentStatus: "pending_verification" };
      if (!payment.byCard) {
        report(`pay-${payment.id}-received`, payment.submittedAt, base, waiting);
      }
      if (payment.status === "rejected") {
        report(`pay-${payment.id}-rejected`, payment.reviewedAt ?? payment.submittedAt, waiting, {
          ...base,
          paymentStatus: "rejected",
          paymentNote: payment.note,
        });
      }
      if (payment.status === "verified") {
        report(`pay-${payment.id}-paid`, payment.reviewedAt ?? payment.submittedAt, undefined, {
          ...base,
          status: "paid",
          paymentStatus: "verified",
          receiptPaymentId: payment.id,
          receiptNumber: payment.receiptNumber,
        });
      }
    }
  }

  return entries.sort((a, b) => a.sortAt.localeCompare(b.sortAt));
}
