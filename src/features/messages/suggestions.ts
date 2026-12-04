// Ready-made Arabic messages a sales user can drop into the chat. Choosing one only fills the
// message box, so it can be checked or edited before sending. `meaning` is the English sense.

export type SuggestionTopic =
  "greeting" | "reply" | "products" | "delivery" | "call" | "thanks" | "quotation" | "payment";

export type Suggestion = {
  text: string;
  meaning: string;
  /** A few English words naming the message. */
  title: string;
  topic: SuggestionTopic;
  /** Written for the record on screen, so it is highlighted. */
  featured?: boolean;
};

export const GENERAL_SUGGESTIONS: Suggestion[] = [
  {
    text: "السلام عليكم، كيف يمكنني مساعدتك اليوم؟",
    title: "Greeting",
    topic: "greeting",
    meaning: "Peace be upon you, how can I help you today?",
  },
  {
    text: "شكراً لتواصلك معنا. سأرد عليك قريباً.",
    title: "Will reply soon",
    topic: "reply",
    meaning: "Thank you for contacting us. I will get back to you shortly.",
  },
  {
    text: "ما هي الكميات والأصناف التي تحتاجها؟",
    title: "Ask quantities",
    topic: "products",
    meaning: "Which quantities and varieties do you need?",
  },
  {
    text: "هل تفضل التوصيل أم الاستلام من عندنا؟",
    title: "Delivery or collection",
    topic: "delivery",
    meaning: "Would you prefer delivery or collection?",
  },
  {
    text: "متى يكون الوقت المناسب للاتصال بك؟",
    title: "Arrange a call",
    topic: "call",
    meaning: "When is a good time to call you?",
  },
  {
    text: "شكراً لك، ونتمنى لك يوماً سعيداً.",
    title: "Say goodbye",
    topic: "thanks",
    meaning: "Thank you, and have a nice day.",
  },
];
