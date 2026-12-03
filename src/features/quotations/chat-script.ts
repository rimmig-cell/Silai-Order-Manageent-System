// Pure logic for the Customer Portal chat: turns quotations into the conversation the assistant
// "says". No React or server code here so it can be unit tested.
//
// The assistant presents ONE quotation at a time and then waits for the customer to click
// Accept or Reject. It only moves on to the next one after the customer has answered.

import type { ChatMessage } from "@/features/messages/types";
import type { CustomerResponse } from "@/features/quotations/constants";
import { formatDate, formatDateTime } from "@/lib/date";
import { formatAED } from "@/lib/money";

/** A quotation as the chat shows it (plain data, safe to pass to a client component). */
export type ChatQuotation = {
  id: string;
  number: string;
  issueDate: string;
  validUntil: string;
  deliveryMethodName: string;
  items: {
    name: string;
    unit: string;
    quantity: number;
    unitPriceFils: number;
    lineTotalFils: number;
  }[];
  subtotalFils: number;
  deliveryChargeFils: number;
  vatFils: number;
  totalFils: number;
  customerResponse: CustomerResponse | null;
  customerRespondedName: string | null;
  /** "YYYY-MM-DD HH:MM" in UAE time. */
  customerRespondedAt: string | null;
  customerComment: string | null;
  salesOrderEligible: boolean;
  /** Valid-until has passed and the customer hasn't answered. */
  expired: boolean;
};

export type ChatItem =
  | { id: string; kind: "date"; text: string }
  | { id: string; kind: "bot"; text: string; time: string; instant?: boolean }
  | { id: string; kind: "quote"; quotation: ChatQuotation; time: string; instant?: boolean }
  /** The question for one quotation. Its buttons read the quotation's LIVE state by id. */
  | { id: string; kind: "ask"; quotationId: string; time: string }
  | { id: string; kind: "me"; text: string; time: string }
  /** A free-text message written by a Silal sales user. */
  | { id: string; kind: "staff"; senderName: string; text: string; time: string; instant?: boolean }
  /** A tappable link bubble: the payment link, or the receipt download. */
  | {
      id: string;
      kind: "link";
      href: string;
      label: string;
      variant: "pay" | "receipt";
      time: string;
      instant?: boolean;
    };

/** A sales order as the chat needs it (plain data). */
export type ChatOrder = {
  id: string;
  number: string;
  totalFils: number;
  status: "pending_approval" | "approved" | "rejected" | "paid";
  /** The most recent payment attempt, if any. */
  paymentStatus: "pending_verification" | "verified" | "rejected" | "failed" | null;
  /** Why that attempt failed or was rejected. */
  paymentNote: string | null;
  /** Set once a payment has been verified, for the receipt download. */
  receiptPaymentId: string | null;
  receiptNumber: string | null;
};

/** A chat item without its id (the chat assigns ids as messages are added). */
export type NewChatItem = ChatItem extends infer Item
  ? Item extends unknown
    ? Omit<Item, "id">
    : never
  : never;

const REPLY_LABEL = { accepted: "Accept Quotation", rejected: "Reject Quotation" } as const;

/** "2026-12-05 14:35" -> "14:35". */
function timeOf(dateTime: string | null, fallback: string): string {
  return dateTime?.split(" ")[1] ?? fallback;
}

export function replyLabel(response: CustomerResponse): string {
  return REPLY_LABEL[response];
}

/**
 * A stored thread message as a chat bubble: the sales team's messages arrive from the left with
 * their name, the customer's own messages sit on the right. The id is stable so a message can
 * never be shown twice.
 */
export function messageItem(message: ChatMessage): ChatItem {
  const time = timeOf(message.at, "");
  return message.from === "staff"
    ? {
        id: `msg-${message.id}`,
        kind: "staff",
        senderName: message.senderName,
        text: message.body,
        time,
        instant: true,
      }
    : { id: `msg-${message.id}`, kind: "me", text: message.body, time };
}

/** "Good morning" / "Good afternoon" / "Good evening" for an hour (0-23) in UAE time. */
export function greetingForHour(hour: number): string {
  if (hour < 12) return "Good morning";
  if (hour < 18) return "Good afternoon";
  return "Good evening";
}

/** What the assistant says once a response has been recorded. */
export function confirmationText(
  response: CustomerResponse,
  firstName: string,
  number: string,
  respondedAt: string,
  orderNumber?: string | null,
): string {
  const when = formatDateTime(respondedAt);
  if (response === "accepted" && orderNumber) {
    return `Thank you, ${firstName}! Your acceptance of ${number} was recorded on ${when} (UAE time). Sales order ${orderNumber} has been created and sent to our manager for approval. I'll send you the payment link right here as soon as it is approved.`;
  }
  return response === "accepted"
    ? `Thank you, ${firstName}! Your acceptance of ${number} was recorded on ${when} (UAE time). It is now eligible for sales order creation and our team will be in touch.`
    : `Thank you for letting us know. Your rejection of ${number} was recorded on ${when} (UAE time) and has been shared with the Silal team.`;
}

/** One-line summary above each quotation card. */
export function quotationIntro(quotation: ChatQuotation): string {
  return `Quotation ${quotation.number}, issued ${formatDate(quotation.issueDate)} and valid until ${formatDate(quotation.validUntil)}.`;
}

/** The question under a card. Pass the LIVE quotation so expiry changes are reflected. */
export function askText(quotation: ChatQuotation): string {
  return quotation.expired
    ? `${quotation.number} has expired, so it can no longer be accepted. You can still reject it.`
    : `Total ${formatAED(quotation.totalFils)} including VAT. Would you like to accept ${quotation.number}?`;
}

export const leadForNext = (q: ChatQuotation) =>
  `Here is the next quotation waiting for your approval. ${quotationIntro(q)}`;

export const leadForNew = (q: ChatQuotation) =>
  `A new quotation has just been approved for you. ${quotationIntro(q)}`;

export const CAUGHT_UP_TEXT =
  "You're all caught up. Nothing is waiting for your approval right now.";

/** The intro line, the details card and the question for one quotation. */
export function presentQuotation(q: ChatQuotation, time: string, lead?: string): ChatItem[] {
  return [
    { id: `intro-${q.id}`, kind: "bot", time, text: lead ?? quotationIntro(q) },
    { id: `quote-${q.id}`, kind: "quote", quotation: q, time },
    { id: `ask-${q.id}`, kind: "ask", quotationId: q.id, time },
  ];
}

export type InitialChat = {
  items: ChatItem[];
  /** Pending quotations not shown yet (shown one by one, after each answer). */
  queue: string[];
  /** The quotation currently waiting for the customer's click, if any. */
  openId: string | null;
};

/**
 * Builds the opening conversation: greeting, earlier answers as instant history, then the FIRST
 * pending quotation with its question. Any others wait in `queue` until the customer answers.
 */
export function buildInitialChat(input: {
  quotations: ChatQuotation[];
  /** The customer's sales orders, so payment links and receipts show up in the chat too. */
  orders?: ChatOrder[];
  /** Earlier messages with the Silal sales team, oldest first. */
  messages?: ChatMessage[];
  firstName: string;
  customerName: string;
  /** "HH:MM" now in UAE time (from the server, so it matches on hydration). */
  now: string;
  /** e.g. "Today". */
  dayLabel: string;
  /** e.g. "Good morning". */
  greeting: string;
}): InitialChat {
  const { quotations, firstName, customerName, now, dayLabel, greeting } = input;
  const orders = input.orders ?? [];
  const messageItems = (input.messages ?? []).map(messageItem);
  const pending = quotations.filter((q) => q.customerResponse === null);
  const answered = quotations.filter((q) => q.customerResponse !== null);

  const items: ChatItem[] = [
    { id: "day", kind: "date", text: dayLabel },
    {
      id: "hello",
      kind: "bot",
      time: now,
      text: `${greeting}, ${firstName}! I'm the Silal assistant, here to help with the quotations prepared for ${customerName}.`,
    },
  ];

  if (quotations.length === 0) {
    items.push({
      id: "none",
      kind: "bot",
      time: now,
      text: "You have no approved quotations at the moment. A new one will appear here the moment it is approved, no need to refresh.",
    });
    items.push(...messageItems);
    return { items, queue: [], openId: null };
  }

  if (answered.length > 0) {
    items.push({
      id: "history",
      kind: "bot",
      time: now,
      instant: true,
      text: "Here are the quotations you have already answered:",
    });
    for (const q of answered) {
      const response = q.customerResponse;
      if (response === null) continue;
      const time = timeOf(q.customerRespondedAt, now);
      items.push(
        { id: `quote-${q.id}`, kind: "quote", quotation: q, time, instant: true },
        { id: `me-${q.id}`, kind: "me", text: replyLabel(response), time },
        {
          id: `done-${q.id}`,
          kind: "bot",
          time,
          instant: true,
          text: confirmationText(
            response,
            firstName,
            q.number,
            q.customerRespondedAt ?? `${q.issueDate} ${time}`,
          ),
        },
      );
    }
  }

  // Sales orders: payment links (actionable) come before the next quotation question.
  for (const order of orders) items.push(...orderUpdates(undefined, order, now));

  // Messages from the sales team (and the customer's replies) keep their place in the thread.
  items.push(...messageItems);

  if (pending.length === 0) {
    items.push({ id: "caught-up", kind: "bot", time: now, text: CAUGHT_UP_TEXT });
    return { items, queue: [], openId: null };
  }

  const totalFils = pending.reduce((sum, q) => sum + q.totalFils, 0);
  const count =
    pending.length === 1
      ? "1 quotation"
      : `${pending.length} quotations, worth ${formatAED(totalFils)} in total`;
  items.push({
    id: "summary",
    kind: "bot",
    time: now,
    text:
      pending.length === 1
        ? `You have 1 quotation waiting for your approval, worth ${formatAED(totalFils)}.`
        : `You have ${count} waiting for your approval. I'll take you through them one at a time.`,
  });

  items.push(...presentQuotation(pending[0], now));
  return { items, queue: pending.slice(1).map((q) => q.id), openId: pending[0].id };
}

// ---------------------------------------------------------------------------------------------
// Sales orders and payments in the chat: the assistant sends the payment link once the Manager
// approves the order, then follows the payment through to the receipt.
// ---------------------------------------------------------------------------------------------

export const payHref = (order: ChatOrder) => `/customer/orders/${order.id}/pay`;
export const receiptHref = (paymentId: string) => `/api/payments/${paymentId}/receipt`;

const payLead = (order: ChatOrder) =>
  `Good news! Sales order ${order.number} has been approved by our manager. Total due: ${formatAED(order.totalFils)}. Tap the payment link below to pay securely (card demo, bank transfer, cheque or PDC).`;

const paymentRejectedLead = (order: ChatOrder) =>
  `Your payment for ${order.number} could not be verified${order.paymentNote ? `: ${order.paymentNote}` : "."} You can try again with the payment link below.`;

const paidText = (order: ChatOrder) =>
  `Payment confirmed. Thank you! Sales order ${order.number} is paid in full.${order.receiptNumber ? ` Your receipt ${order.receiptNumber} is ready to download below.` : ""}`;

function payLinkItems(order: ChatOrder, lead: string, time: string, tag: string): ChatItem[] {
  return [
    { id: `order-${order.id}-${tag}`, kind: "bot", time, text: lead },
    {
      id: `order-${order.id}-${tag}-link`,
      kind: "link",
      time,
      href: payHref(order),
      label: `Pay ${formatAED(order.totalFils)} now`,
      variant: "pay",
    },
  ];
}

function paidItems(order: ChatOrder, time: string, instant: boolean): ChatItem[] {
  const items: ChatItem[] = [
    { id: `order-${order.id}-paid`, kind: "bot", time, text: paidText(order), instant },
  ];
  if (order.receiptPaymentId) {
    items.push({
      id: `order-${order.id}-paid-link`,
      kind: "link",
      time,
      href: receiptHref(order.receiptPaymentId),
      label: order.receiptNumber ? `Download receipt ${order.receiptNumber}` : "Download receipt",
      variant: "receipt",
      instant,
    });
  }
  return items;
}

/**
 * What the assistant says about an order. With no `previous` state (the chat just opened) it
 * describes where the order stands; with a previous state it only reports what CHANGED, so a
 * manager approving an order while the chat is open produces the payment link in real time.
 */
export function orderUpdates(
  previous: ChatOrder | undefined,
  next: ChatOrder,
  time: string,
): ChatItem[] {
  const bot = (tag: string, text: string, instant = false): ChatItem => ({
    id: `order-${next.id}-${tag}`,
    kind: "bot",
    time,
    text,
    instant,
  });

  if (next.status === "paid") {
    if (previous?.status === "paid") return [];
    return paidItems(next, time, previous === undefined);
  }
  if (next.status === "rejected") {
    if (previous?.status === "rejected") return [];
    return [
      bot(
        "rejected",
        `Sales order ${next.number} was not approved by our manager. Please contact your Silal sales representative.`,
      ),
    ];
  }
  if (next.status === "pending_approval") {
    // Right after accepting, the confirmation already said it was sent for approval.
    if (previous !== undefined) return [];
    return [
      bot(
        "waiting",
        `Sales order ${next.number} is with our manager for approval. I'll send you the payment link here as soon as it is approved.`,
      ),
    ];
  }

  // status === "approved": the order can be paid.
  if (next.paymentStatus === "pending_verification") {
    if (previous?.paymentStatus === "pending_verification") return [];
    return [
      bot(
        "pending",
        `Your payment for ${next.number} was received and is waiting for verification. I'll tell you here as soon as it is confirmed.`,
      ),
    ];
  }
  if (next.paymentStatus === "rejected" && previous?.paymentStatus !== "rejected") {
    return payLinkItems(next, paymentRejectedLead(next), time, "retry");
  }
  const justApproved = previous === undefined || previous.status !== "approved";
  // Also re-send the link if a payment that was waiting is no longer pending (e.g. cancelled).
  if (justApproved || previous?.paymentStatus === "pending_verification") {
    return payLinkItems(next, payLead(next), time, "pay");
  }
  return [];
}
