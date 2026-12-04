// Arabic messages suggested on a quotation, chosen by where the deal stands.

import { GENERAL_SUGGESTIONS, type Suggestion } from "@/features/messages/suggestions";
import { arDate } from "@/features/quotations/chat-arabic";
import type { QuotationProgress } from "@/features/quotations/stages";

function forStage(progress: QuotationProgress, number: string, validUntil: string): Suggestion[] {
  const stage = progress.stages[progress.position - 1];

  if (progress.outcome === "completed") {
    return [
      {
        text: `تم تأكيد الدفع لعرض السعر ${number}. شكراً لتعاملك معنا.`,
        title: "Payment confirmed",
        topic: "payment",
        meaning: `Payment for deal ${number} is confirmed. Thank you for your business.`,
      },
    ];
  }
  if (progress.outcome === "stopped") {
    return [
      {
        text: `هل ترغب في أن نعد لك عرض سعر جديداً بدلاً من ${number}؟`,
        title: "Offer a new deal",
        topic: "quotation",
        meaning: `Would you like us to prepare a new deal to replace ${number}?`,
      },
    ];
  }

  switch (stage?.key) {
    case "acceptance":
      return [
        {
          text: `عرض السعر ${number} جاهز. يرجى الاطلاع عليه والرد قبل ${arDate(validUntil)}.`,
          title: "Deal ready",
          topic: "quotation",
          meaning: `Deal ${number} is ready. Please review it and reply before it expires.`,
        },
        {
          text: `هل لديك أي استفسار حول عرض السعر ${number}؟`,
          title: "Any questions?",
          topic: "quotation",
          meaning: `Do you have any questions about deal ${number}?`,
        },
      ];
    case "order":
      return [
        {
          text: `شكراً لقبولك عرض السعر ${number}. طلبك قيد المراجعة.`,
          title: "Order in review",
          topic: "quotation",
          meaning: `Thank you for accepting deal ${number}. Your order is being reviewed.`,
        },
      ];
    case "payment":
      if (progress.outcome === "action_needed") {
        return [
          {
            text: "تعذّر تأكيد الدفع. يرجى المحاولة مرة أخرى من خلال رابط الدفع.",
            title: "Payment problem",
            topic: "payment",
            meaning: "We could not confirm the payment. Please try again using the payment link.",
          },
        ];
      }
      return stage.statusText === "Payment under verification"
        ? [
            {
              text: "استلمنا بيانات الدفع، وجارٍ التحقق منها.",
              title: "Checking payment",
              topic: "payment",
              meaning: "We received your payment details and are verifying them.",
            },
          ]
        : [
            {
              text: "تمت الموافقة على طلبك. يمكنك الدفع من خلال رابط الدفع في المحادثة.",
              title: "Ask for payment",
              topic: "payment",
              meaning: "Your order is approved. You can pay using the payment link in the chat.",
            },
          ];
    default:
      return [
        {
          text: `نقوم بإعداد عرض السعر ${number} وسنرسله إليك قريباً.`,
          title: "Preparing deal",
          topic: "quotation",
          meaning: `We are preparing deal ${number} and will send it to you soon.`,
        },
      ];
  }
}

/** Messages about this quotation first, then the everyday ones. */
export function quotationSuggestions(
  progress: QuotationProgress,
  number: string,
  validUntil: string,
): Suggestion[] {
  const specific = forStage(progress, number, validUntil).map((item) => ({
    ...item,
    featured: true,
  }));
  return [...specific, ...GENERAL_SUGGESTIONS];
}
