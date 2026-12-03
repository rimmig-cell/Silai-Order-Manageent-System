// Arabic formatting for the customer's chat screen only. The rest of the app stays in English.

import type { DeliveryCode } from "@/lib/pricing";

const amount = new Intl.NumberFormat("en-AE", {
  minimumFractionDigits: 2,
  maximumFractionDigits: 2,
});

const date = new Intl.DateTimeFormat("ar-AE-u-ca-gregory-nu-latn", {
  day: "numeric",
  month: "long",
  year: "numeric",
  timeZone: "UTC",
});

/** 1250 -> "12.50 درهم" */
export function arMoney(fils: number): string {
  return `${amount.format(fils / 100)} درهم`;
}

/** "2026-12-05" -> "5 ديسمبر 2026" */
export function arDate(isoDate: string): string {
  return date.format(new Date(`${isoDate}T00:00:00Z`));
}

/** "2026-12-05 14:35" -> "5 ديسمبر 2026، 14:35" */
export function arDateTime(value: string): string {
  const [day, time] = value.split(" ");
  return time ? `${arDate(day)}، ${time}` : arDate(day);
}

export const DELIVERY_LABELS_AR: Record<DeliveryCode, string> = {
  delivery: "التوصيل إلى المزرعة",
  collection: "الاستلام من مركز سلال",
};

/** Messages the system itself produces in English that can surface inside the chat. */
const SYSTEM_TEXT: Record<string, string> = {
  "Quotation not found.": "لم يتم العثور على عرض السعر.",
  "You have already responded to this quotation.": "لقد سبق أن رددت على عرض السعر هذا.",
  "This quotation has expired and can no longer be accepted. You can still reject it.":
    "انتهت صلاحية عرض السعر هذا ولم يعد بالإمكان قبوله. لا يزال بإمكانك رفضه.",
  "Please choose accept or reject.": "يرجى اختيار القبول أو الرفض.",
  "Your card was declined (simulated).": "تم رفض بطاقتك (محاكاة).",
  "Your card has insufficient funds (simulated).": "رصيد بطاقتك غير كافٍ (محاكاة).",
};

/** The Arabic form of a known system message; `fallback` for anything else. */
export function systemTextAr(text: string, fallback: string): string {
  return SYSTEM_TEXT[text] ?? fallback;
}
