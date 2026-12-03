import { describe, expect, it } from "vitest";

import type { ChatMessage } from "@/features/messages/types";
import { buildInitialChat, messageItem } from "@/features/quotations/chat-script";

const staff: ChatMessage = {
  id: "m1",
  from: "staff",
  senderName: "Fatima Al Nuaimi",
  body: "Your order is ready.",
  at: "2026-12-02 09:15",
};
const customer: ChatMessage = {
  id: "m2",
  from: "customer",
  senderName: "Salem Al Mansoori",
  body: "Thank you!",
  at: "2026-12-02 09:20",
};

describe("messageItem", () => {
  it("turns a sales message into a left-hand bubble with the sender's name", () => {
    expect(messageItem(staff)).toEqual({
      id: "msg-m1",
      kind: "staff",
      senderName: "Fatima Al Nuaimi",
      text: "Your order is ready.",
      time: "09:15",
      instant: true,
    });
  });

  it("turns the customer's own message into a right-hand bubble", () => {
    expect(messageItem(customer)).toEqual({
      id: "msg-m2",
      kind: "me",
      text: "Thank you!",
      time: "09:20",
    });
  });
});

describe("buildInitialChat with messages", () => {
  const base = {
    firstName: "Salem",
    customerName: "Liwa Farm",
    now: "10:30",
    dayLabel: "Today",
    greeting: "Good morning",
  };

  it("includes earlier messages when there are no quotations", () => {
    const chat = buildInitialChat({ ...base, quotations: [], messages: [staff, customer] });
    expect(chat.items.map((item) => item.id)).toEqual(expect.arrayContaining(["msg-m1", "msg-m2"]));
    expect(chat.openId).toBeNull();
  });

  it("works without any messages", () => {
    const chat = buildInitialChat({ ...base, quotations: [] });
    expect(chat.items.some((item) => item.kind === "staff")).toBe(false);
  });
});
