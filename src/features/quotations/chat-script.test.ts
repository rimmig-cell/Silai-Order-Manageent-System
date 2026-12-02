import { describe, expect, it } from "vitest";

import {
  askText,
  buildInitialChat,
  confirmationText,
  greetingForHour,
  leadForNew,
  orderUpdates,
  presentQuotation,
  type ChatOrder,
  type ChatQuotation,
} from "@/features/quotations/chat-script";

function quotation(overrides: Partial<ChatQuotation> = {}): ChatQuotation {
  return {
    id: "q1",
    number: "QT-2026-0004",
    issueDate: "2026-12-01",
    validUntil: "2026-12-06",
    deliveryMethodName: "Delivery to farm",
    items: [
      {
        name: "Romaine Lettuce Seeds",
        unit: "packet",
        quantity: 40,
        unitPriceFils: 13500,
        lineTotalFils: 540000,
      },
    ],
    subtotalFils: 540000,
    deliveryChargeFils: 15000,
    vatFils: 27750,
    totalFils: 582750,
    customerResponse: null,
    customerRespondedName: null,
    customerRespondedAt: null,
    customerComment: null,
    salesOrderEligible: false,
    expired: false,
    ...overrides,
  };
}

const base = {
  firstName: "Salem",
  customerName: "Liwa Farm",
  now: "10:30",
  dayLabel: "Today",
  greeting: "Good morning",
};

function botTexts(items: ReturnType<typeof buildInitialChat>["items"]) {
  return items.flatMap((item) => (item.kind === "bot" ? [item.text] : []));
}

describe("greetingForHour", () => {
  it("changes through the day", () => {
    expect(greetingForHour(7)).toBe("Good morning");
    expect(greetingForHour(11)).toBe("Good morning");
    expect(greetingForHour(12)).toBe("Good afternoon");
    expect(greetingForHour(17)).toBe("Good afternoon");
    expect(greetingForHour(18)).toBe("Good evening");
    expect(greetingForHour(23)).toBe("Good evening");
  });
});

describe("buildInitialChat", () => {
  it("greets the customer by name and company, using the time-of-day greeting", () => {
    const { items } = buildInitialChat({ ...base, quotations: [] });
    expect(botTexts(items)[0]).toContain("Good morning, Salem!");
    expect(botTexts(items)[0]).toContain("Liwa Farm");
  });

  it("says when there is nothing yet and promises live updates", () => {
    const { items, queue, openId } = buildInitialChat({ ...base, quotations: [] });
    expect(botTexts(items).at(-1)).toContain("no approved quotations");
    expect(botTexts(items).at(-1)).toContain("no need to refresh");
    expect(items.some((item) => item.kind === "ask")).toBe(false);
    expect(queue).toEqual([]);
    expect(openId).toBeNull();
  });

  it("presents one pending quotation and then waits for the customer", () => {
    const { items, queue, openId } = buildInitialChat({ ...base, quotations: [quotation()] });
    expect(items.map((item) => item.kind)).toEqual(["date", "bot", "bot", "bot", "quote", "ask"]);
    expect(items.at(-1)).toMatchObject({ kind: "ask", quotationId: "q1" });
    expect(openId).toBe("q1");
    expect(queue).toEqual([]);
    expect(botTexts(items).some((text) => text.includes("1 quotation waiting"))).toBe(true);
  });

  it("with several pending quotations, asks about only the first and queues the rest", () => {
    const { items, queue, openId } = buildInitialChat({
      ...base,
      quotations: [
        quotation({ id: "a", number: "QT-A" }),
        quotation({ id: "b", number: "QT-B" }),
        quotation({ id: "c", number: "QT-C" }),
      ],
    });
    expect(items.filter((item) => item.kind === "ask")).toHaveLength(1);
    expect(items.filter((item) => item.kind === "quote")).toHaveLength(1);
    expect(openId).toBe("a");
    expect(queue).toEqual(["b", "c"]);
    expect(botTexts(items).join(" ")).toContain("3 quotations");
    expect(botTexts(items).join(" ")).toContain("one at a time");
  });

  it("shows answered quotations as instant history with the customer's reply", () => {
    const answered = quotation({
      id: "q9",
      number: "QT-2026-0006",
      customerResponse: "accepted",
      customerRespondedName: "Salem Al Mansoori",
      customerRespondedAt: "2026-12-02 10:08",
    });
    const { items, openId } = buildInitialChat({ ...base, quotations: [answered] });
    const me = items.find((item) => item.kind === "me");
    expect(me).toMatchObject({ text: "Accept Quotation", time: "10:08" });
    const done = items.find((item) => item.id === "done-q9");
    expect(done?.kind === "bot" && done.text).toContain("eligible for sales order creation");
    expect(items.some((item) => item.kind === "ask")).toBe(false);
    expect(botTexts(items).at(-1)).toContain("all caught up");
    expect(openId).toBeNull();
  });

  it("puts earlier answers before the pending quotation", () => {
    const answered = quotation({
      id: "a",
      number: "QT-A",
      customerResponse: "rejected",
      customerRespondedAt: "2026-12-02 09:00",
    });
    const pending = quotation({ id: "p", number: "QT-P" });
    const { items } = buildInitialChat({ ...base, quotations: [pending, answered] });
    const meIndex = items.findIndex((item) => item.kind === "me");
    const askIndex = items.findIndex((item) => item.kind === "ask");
    expect(meIndex).toBeGreaterThan(-1);
    expect(meIndex).toBeLessThan(askIndex);
  });
});

describe("presentQuotation", () => {
  it("gives an intro, the details card and the question, with stable ids", () => {
    const items = presentQuotation(quotation(), "10:31", leadForNew(quotation()));
    expect(items.map((item) => item.id)).toEqual(["intro-q1", "quote-q1", "ask-q1"]);
    expect(items[0]).toMatchObject({ kind: "bot" });
    expect(items[0].kind === "bot" && items[0].text).toContain("has just been approved");
  });
});

describe("confirmationText", () => {
  it("mentions sales order eligibility only for acceptances", () => {
    const accepted = confirmationText("accepted", "Salem", "QT-1", "2026-12-02 14:35");
    expect(accepted).toContain("2 Dec 2026, 14:35");
    expect(accepted).toContain("eligible for sales order creation");
    const rejected = confirmationText("rejected", "Salem", "QT-1", "2026-12-02 14:35");
    expect(rejected).not.toContain("eligible");
    expect(rejected).toContain("rejection of QT-1");
  });
});

describe("confirmationText with a sales order", () => {
  it("tells the customer the order was created and sent for approval", () => {
    const text = confirmationText("accepted", "Salem", "QT-1", "2026-12-02 14:35", "SO-2026-1001");
    expect(text).toContain("Sales order SO-2026-1001 has been created");
    expect(text).toContain("sent to our manager for approval");
    expect(text).toContain("payment link right here");
  });

  it("ignores the order number for rejections", () => {
    const text = confirmationText("rejected", "Salem", "QT-1", "2026-12-02 14:35", "SO-2026-1001");
    expect(text).not.toContain("SO-2026-1001");
  });
});

describe("askText", () => {
  it("asks for approval with the total for a valid quotation", () => {
    expect(askText(quotation())).toContain("Would you like to accept QT-2026-0004?");
  });

  it("explains an expired quotation can only be rejected", () => {
    expect(askText(quotation({ expired: true }))).toContain("can still reject it");
  });
});

const order = (overrides: Partial<ChatOrder> = {}): ChatOrder => ({
  id: "o1",
  number: "SO-2026-1001",
  totalFils: 278250,
  status: "approved",
  paymentStatus: null,
  paymentNote: null,
  receiptPaymentId: null,
  receiptNumber: null,
  ...overrides,
});

describe("orderUpdates (payment link)", () => {
  it("sends the payment link when an order becomes approved", () => {
    const items = orderUpdates(order({ status: "pending_approval" }), order(), "10:30");
    expect(items.map((item) => item.kind)).toEqual(["bot", "link"]);
    expect(items[0].kind === "bot" && items[0].text).toContain("has been approved by our manager");
    expect(items[1]).toMatchObject({
      kind: "link",
      variant: "pay",
      href: "/customer/orders/o1/pay",
      label: expect.stringContaining("2,782.50"),
    });
  });

  it("says nothing when nothing changed", () => {
    expect(orderUpdates(order(), order(), "10:30")).toEqual([]);
    expect(orderUpdates(order({ status: "paid" }), order({ status: "paid" }), "10:30")).toEqual([]);
  });

  it("describes where a pending order stands when the chat first opens, but not afterwards", () => {
    const first = orderUpdates(undefined, order({ status: "pending_approval" }), "10:30");
    expect(first[0].kind === "bot" && first[0].text).toContain("with our manager for approval");
    expect(
      orderUpdates(
        order({ status: "pending_approval" }),
        order({ status: "pending_approval" }),
        "10:30",
      ),
    ).toEqual([]);
  });

  it("reports a payment waiting for verification once", () => {
    const pending = order({ paymentStatus: "pending_verification" });
    const items = orderUpdates(order(), pending, "10:30");
    expect(items[0].kind === "bot" && items[0].text).toContain("waiting for verification");
    expect(orderUpdates(pending, pending, "10:30")).toEqual([]);
  });

  it("explains a rejected payment with the reason and sends the link again", () => {
    const rejected = order({ paymentStatus: "rejected", paymentNote: "Slip is unreadable" });
    const items = orderUpdates(order({ paymentStatus: "pending_verification" }), rejected, "10:30");
    expect(items[0].kind === "bot" && items[0].text).toContain(
      "could not be verified: Slip is unreadable",
    );
    expect(items[1]).toMatchObject({ kind: "link", variant: "pay" });
  });

  it("confirms payment and links the receipt, as instant history when first seen", () => {
    const paid = order({
      status: "paid",
      paymentStatus: "verified",
      receiptPaymentId: "p1",
      receiptNumber: "RCT-2026-1001",
    });
    const live = orderUpdates(order({ paymentStatus: "pending_verification" }), paid, "10:30");
    expect(live[0].kind === "bot" && live[0].text).toContain("Payment confirmed");
    expect(live[1]).toMatchObject({
      kind: "link",
      variant: "receipt",
      href: "/api/payments/p1/receipt",
    });
    const history = orderUpdates(undefined, paid, "10:30");
    expect(history.every((item) => "instant" in item && item.instant === true)).toBe(true);
  });

  it("tells the customer when the manager does not approve the order", () => {
    const items = orderUpdates(
      order({ status: "pending_approval" }),
      order({ status: "rejected" }),
      "10:30",
    );
    expect(items[0].kind === "bot" && items[0].text).toContain("was not approved");
    expect(items).toHaveLength(1);
  });
});

describe("buildInitialChat with orders", () => {
  it("places the payment link before the next quotation question", () => {
    const { items } = buildInitialChat({
      ...base,
      quotations: [quotation({ id: "p", number: "QT-P" })],
      orders: [order()],
    });
    const linkIndex = items.findIndex((item) => item.kind === "link");
    const askIndex = items.findIndex((item) => item.kind === "ask");
    expect(linkIndex).toBeGreaterThan(-1);
    expect(linkIndex).toBeLessThan(askIndex);
  });
});
