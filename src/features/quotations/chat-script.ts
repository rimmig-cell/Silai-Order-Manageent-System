// Pure logic for the Customer Portal chat: turns quotations into the conversation the assistant
// "says". No React or server code here so it can be unit tested.
//
// The assistant presents ONE quotation at a time and then waits for the customer to click
// Accept or Reject. It only moves on to the next one after the customer has answered.

import type { ChatMessage } from "@/features/messages/types";
import { arDate, arDateTime, arMoney, systemTextAr } from "@/features/quotations/chat-arabic";
import type { CustomerResponse } from "@/features/quotations/constants";
import type { DeliveryCode } from "@/lib/pricing";

/** A quotation as the chat shows it (plain data, safe to pass to a client component). */
export type ChatQuotation = {
  id: string;
  number: string;
  issueDate: string;
  validUntil: string;
  deliveryMethod: DeliveryCode;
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
  | { id: string; kind: "me"; text: string; time: string; read?: boolean }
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
  /** When the order reached this state, "YYYY-MM-DD HH:MM" in UAE time. */
  at?: string;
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

// The chat speaks Arabic; names, product details and typed messages are shown as stored.
const REPLY_LABEL = { accepted: "قبول عرض السعر", rejected: "رفض عرض السعر" } as const;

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
    : {
        id: `msg-${message.id}`,
        kind: "me",
        text: message.body,
        time,
        ...(message.read === undefined ? {} : { read: message.read }),
      };
}

/** The Arabic greeting for an hour (0-23) in UAE time: morning or evening. */
export function greetingForHour(hour: number): string {
  return hour < 12 ? "صباح الخير" : "مساء الخير";
}

/** What the assistant says once a response has been recorded. */
export function confirmationText(
  response: CustomerResponse,
  firstName: string,
  number: string,
  respondedAt: string,
  orderNumber?: string | null,
): string {
  const when = arDateTime(respondedAt);
  if (response === "accepted" && orderNumber) {
    return `شكراً لك يا ${firstName}! تم تسجيل قبولك لعرض السعر ${number} بتاريخ ${when} (بتوقيت الإمارات). تم إنشاء أمر البيع ${orderNumber} وإرساله إلى المدير للموافقة. سأرسل لك رابط الدفع هنا فور اعتماده.`;
  }
  return response === "accepted"
    ? `شكراً لك يا ${firstName}! تم تسجيل قبولك لعرض السعر ${number} بتاريخ ${when} (بتوقيت الإمارات). أصبح الآن مؤهلاً لإنشاء أمر بيع وسيتواصل معك فريقنا.`
    : `شكراً لإبلاغنا. تم تسجيل رفضك لعرض السعر ${number} بتاريخ ${when} (بتوقيت الإمارات) وتمت مشاركته مع فريق سلال.`;
}

/** One-line summary above each quotation card. */
export function quotationIntro(quotation: ChatQuotation): string {
  return `عرض السعر ${quotation.number}، صادر بتاريخ ${arDate(quotation.issueDate)} وصالح حتى ${arDate(quotation.validUntil)}.`;
}

/** The question under a card. Pass the LIVE quotation so expiry changes are reflected. */
export function askText(quotation: ChatQuotation): string {
  return quotation.expired
    ? `انتهت صلاحية عرض السعر ${quotation.number} ولم يعد بالإمكان قبوله. لا يزال بإمكانك رفضه.`
    : `الإجمالي ${arMoney(quotation.totalFils)} شاملاً ضريبة القيمة المضافة. هل تود قبول عرض السعر ${quotation.number}؟`;
}

export const leadForNext = (q: ChatQuotation) =>
  `إليك عرض السعر التالي بانتظار موافقتك. ${quotationIntro(q)}`;

export const leadForNew = (q: ChatQuotation) =>
  `تم للتو اعتماد عرض سعر جديد لك. ${quotationIntro(q)}`;

export const CAUGHT_UP_TEXT = "لقد أنجزت كل شيء. لا يوجد ما ينتظر موافقتك حالياً.";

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

type Entry = { at: string; items: ChatItem[] };

/** Everything that already happened, oldest first, with a date label whenever the day changes. */
function history(
  orders: ChatOrder[],
  messages: ChatMessage[],
  answers: Entry[],
  now: string,
): ChatItem[] {
  const entries: Entry[] = [
    ...answers,
    ...orders.map((order) => ({
      at: order.at ?? "",
      items: orderUpdates(undefined, order, timeOf(order.at ?? null, now)),
    })),
    ...messages.map((message) => ({ at: message.at, items: [messageItem(message)] })),
  ].sort((a, b) => a.at.localeCompare(b.at));

  let day = "";
  return entries.flatMap((entry, index) => {
    const date = entry.at.slice(0, 10);
    if (!date || date === day) return entry.items;
    day = date;
    return [{ id: `day-${date}-${index}`, kind: "date", text: arDate(date) }, ...entry.items];
  });
}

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
  const pending = quotations.filter((q) => q.customerResponse === null);
  const answered = quotations.filter((q) => q.customerResponse !== null);

  const items: ChatItem[] = [
    { id: "day", kind: "date", text: dayLabel },
    {
      id: "hello",
      kind: "bot",
      time: now,
      text: `${greeting} يا ${firstName}! أنا مساعد سلال، وأنا هنا لمساعدتك في عروض الأسعار المعدّة لـ ${customerName}.`,
    },
  ];

  if (quotations.length === 0) {
    items.push({
      id: "none",
      kind: "bot",
      time: now,
      text: "لا توجد لديك عروض أسعار معتمدة حالياً. سيظهر أي عرض جديد هنا فور اعتماده، دون الحاجة إلى تحديث الصفحة.",
    });
    items.push(...history(orders, input.messages ?? [], [], now));
    return { items, queue: [], openId: null };
  }

  if (answered.length > 0) {
    items.push({
      id: "history",
      kind: "bot",
      time: now,
      instant: true,
      text: "إليك عروض الأسعار التي سبق أن رددت عليها:",
    });
  }

  // Earlier answers, order updates and typed messages, in the order they happened.
  const answers = answered.flatMap((q) => {
    const response = q.customerResponse;
    if (response === null) return [];
    const time = timeOf(q.customerRespondedAt, now);
    const entry: Entry = {
      at: q.customerRespondedAt ?? "",
      items: [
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
      ],
    };
    return [entry];
  });
  items.push(...history(orders, input.messages ?? [], answers, now));

  if (pending.length === 0) {
    items.push({ id: "caught-up", kind: "bot", time: now, text: CAUGHT_UP_TEXT });
    return { items, queue: [], openId: null };
  }

  const totalFils = pending.reduce((sum, q) => sum + q.totalFils, 0);
  items.push({
    id: "summary",
    kind: "bot",
    time: now,
    text:
      pending.length === 1
        ? `لديك عرض سعر واحد بانتظار موافقتك، بقيمة ${arMoney(totalFils)}.`
        : `لديك عروض أسعار بانتظار موافقتك (العدد: ${pending.length})، بقيمة إجمالية ${arMoney(totalFils)}. سأعرضها عليك واحداً تلو الآخر.`,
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
  `خبر سار! اعتمد المدير أمر البيع ${order.number}. المبلغ المستحق: ${arMoney(order.totalFils)}. اضغط على رابط الدفع أدناه للدفع بأمان (بطاقة تجريبية، تحويل بنكي، شيك أو شيك مؤجل).`;

const paymentRejectedLead = (order: ChatOrder) =>
  `تعذّر التحقق من دفعتك لأمر البيع ${order.number}${order.paymentNote ? `: ${systemTextAr(order.paymentNote, order.paymentNote)}` : "."} يمكنك المحاولة مجدداً عبر رابط الدفع أدناه.`;

const paidText = (order: ChatOrder) =>
  `تم تأكيد الدفع. شكراً لك! سُدّد أمر البيع ${order.number} بالكامل.${order.receiptNumber ? ` الإيصال ${order.receiptNumber} جاهز للتنزيل أدناه.` : ""}`;

function payLinkItems(order: ChatOrder, lead: string, time: string, tag: string): ChatItem[] {
  return [
    { id: `order-${order.id}-${tag}`, kind: "bot", time, text: lead },
    {
      id: `order-${order.id}-${tag}-link`,
      kind: "link",
      time,
      href: payHref(order),
      label: `ادفع ${arMoney(order.totalFils)} الآن`,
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
      label: order.receiptNumber ? `تنزيل الإيصال ${order.receiptNumber}` : "تنزيل الإيصال",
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
        `لم يعتمد المدير أمر البيع ${next.number}. يرجى التواصل مع مندوب مبيعات سلال.`,
      ),
    ];
  }
  if (next.status === "pending_approval") {
    // Right after accepting, the confirmation already said it was sent for approval.
    if (previous !== undefined) return [];
    return [
      bot(
        "waiting",
        `أمر البيع ${next.number} لدى المدير للموافقة. سأرسل لك رابط الدفع هنا فور اعتماده.`,
      ),
    ];
  }

  // status === "approved": the order can be paid.
  if (next.paymentStatus === "pending_verification") {
    if (previous?.paymentStatus === "pending_verification") return [];
    return [
      bot(
        "pending",
        `استلمنا دفعتك لأمر البيع ${next.number} وهي بانتظار التحقق. سأبلغك هنا فور تأكيدها.`,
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
