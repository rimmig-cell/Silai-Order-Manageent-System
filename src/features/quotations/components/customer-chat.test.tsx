import { act, cleanup, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import type { ChatMessage } from "@/features/messages/types";
import {
  buildInitialChat,
  type ChatOrder,
  type ChatQuotation,
} from "@/features/quotations/chat-script";

const respond = vi.hoisted(() => vi.fn());
const sendMessage = vi.hoisted(() => vi.fn());

vi.mock("@/features/quotations/actions", () => ({ respondInChatAction: respond }));
vi.mock("@/features/messages/actions", () => ({ sendCustomerMessageAction: sendMessage }));
vi.mock("next/link", () => ({
  default: ({ href, children, ...rest }: { href: string; children: React.ReactNode }) => (
    <a href={href} {...rest}>
      {children}
    </a>
  ),
}));

import { CustomerChat } from "@/features/quotations/components/customer-chat";

function quotation(overrides: Partial<ChatQuotation> = {}): ChatQuotation {
  return {
    id: "q-1",
    number: "QT-2026-0004",
    issueDate: "2026-12-01",
    validUntil: "2026-12-06",
    deliveryMethodName: "Delivery to farm",
    items: [
      {
        name: "Romaine Lettuce Seeds",
        unit: "packet (5,000 seeds)",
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

const answered = (overrides: Partial<ChatQuotation> = {}) =>
  quotation({
    customerResponse: "accepted",
    customerRespondedName: "Salem Al Mansoori",
    customerRespondedAt: "2026-12-02 10:08",
    ...overrides,
  });

// What the live-update endpoint returns; tests change this to simulate things happening elsewhere.
let snapshot: ChatQuotation[] = [];
let ordersSnapshot: ChatOrder[] = [];
let messagesSnapshot: ChatMessage[] = [];
const fetchMock = vi.fn();

function renderChat(
  quotations: ChatQuotation[],
  orders: ChatOrder[] = [],
  messages: ChatMessage[] = [],
) {
  snapshot = quotations;
  ordersSnapshot = orders;
  messagesSnapshot = messages;
  const chat = buildInitialChat({
    quotations,
    orders,
    messages,
    firstName: "Salem",
    customerName: "Liwa Farm",
    now: "10:30",
    dayLabel: "Today",
    greeting: "Good morning",
  });
  return render(
    <CustomerChat
      initialItems={chat.items}
      initialQueue={chat.queue}
      initialOpenId={chat.openId}
      quotations={quotations}
      initialOrders={orders}
      initialMessages={messages}
      firstName="Salem"
      customerName="Liwa Farm"
    />,
  );
}

/**
 * Lets time pass. React only schedules the next reveal / poll after it re-renders, so time is
 * advanced in small steps with a render flush in between.
 */
async function pass(seconds = 20) {
  for (let step = 0; step < seconds * 2; step++) {
    await act(async () => {
      await vi.advanceTimersByTimeAsync(500);
    });
  }
}

const ACCEPT = { name: "Accept Quotation" };
const REJECT = { name: "Reject Quotation" };

beforeEach(() => {
  vi.useFakeTimers();
  respond.mockReset();
  sendMessage.mockReset();
  fetchMock.mockReset();
  fetchMock.mockImplementation(async () => ({
    ok: true,
    status: 200,
    json: async () => ({
      quotations: snapshot,
      orders: ordersSnapshot,
      messages: messagesSnapshot,
    }),
  }));
  vi.stubGlobal("fetch", fetchMock);
  Element.prototype.scrollTo = vi.fn();
  window.matchMedia = vi
    .fn()
    .mockReturnValue({ matches: false }) as unknown as typeof window.matchMedia;
});

afterEach(() => {
  cleanup(); // this project does not enable Vitest globals, so Testing Library will not do it
  vi.unstubAllGlobals();
  vi.useRealTimers();
});

describe("CustomerChat conversation", () => {
  it("greets the customer, shows the quotation card and asks for approval", async () => {
    renderChat([quotation()]);
    await pass();

    expect(screen.getByText(/Good morning, Salem/)).toBeInTheDocument();
    expect(screen.getByText(/1 quotation waiting for your approval/)).toBeInTheDocument();
    expect(screen.getByText("Romaine Lettuce Seeds")).toBeInTheDocument();
    expect(screen.getByText("Delivery to farm")).toBeInTheDocument();
    expect(screen.getByText(/VAT \(5%\)/)).toBeInTheDocument();
    expect(screen.getAllByText(/5,827\.50/).length).toBeGreaterThan(0);
    expect(screen.getByText(/Would you like to accept QT-2026-0004\?/)).toBeInTheDocument();
    expect(screen.getByRole("button", ACCEPT)).toBeEnabled();
    expect(screen.getByRole("button", REJECT)).toBeEnabled();
    expect(screen.getByRole("link", { name: "View full details" })).toHaveAttribute(
      "href",
      "/customer/quotations/q-1",
    );
    expect(screen.getByText("Liwa Farm")).toBeInTheDocument();
  });

  it("types the messages out one at a time rather than all at once", async () => {
    renderChat([quotation()]);
    expect(screen.queryByText(/Good morning, Salem/)).not.toBeInTheDocument();
    await pass(2);
    expect(screen.getByText(/Good morning, Salem/)).toBeInTheDocument();
    expect(screen.queryByRole("button", ACCEPT)).not.toBeInTheDocument();
  });

  it("does NOT answer for the customer: it waits until they click", async () => {
    renderChat([quotation()]);
    await pass(60); // a full minute with no click

    expect(respond).not.toHaveBeenCalled();
    expect(screen.getByRole("button", ACCEPT)).toBeEnabled();
    expect(screen.queryByText(/recorded on/)).not.toBeInTheDocument();
  });

  it("records an acceptance and confirms it in the chat", async () => {
    respond.mockResolvedValue({
      ok: true,
      response: "accepted",
      name: "Salem Al Mansoori",
      at: "2026-12-02 14:35",
      eligible: true,
    });
    renderChat([quotation()]);
    await pass();

    fireEvent.click(screen.getByRole("button", ACCEPT));
    await pass();

    expect(respond).toHaveBeenCalledWith("q-1", "accept", null);
    expect(screen.getAllByText("Accept Quotation").length).toBe(1); // the customer's own reply
    expect(
      screen.getByText(/Your acceptance of QT-2026-0004 was recorded on 2 Dec 2026, 14:35/),
    ).toBeInTheDocument();
    expect(screen.getByText(/eligible for sales order creation/)).toBeInTheDocument();
    expect(screen.getByText(/all caught up/)).toBeInTheDocument();
    expect(screen.queryByRole("button", REJECT)).not.toBeInTheDocument();
  });

  it("asks for an optional reason before recording a rejection", async () => {
    respond.mockResolvedValue({
      ok: true,
      response: "rejected",
      name: "Salem Al Mansoori",
      at: "2026-12-02 14:40",
      eligible: false,
    });
    renderChat([quotation()]);
    await pass();

    fireEvent.click(screen.getByRole("button", REJECT));
    await pass();
    expect(respond).not.toHaveBeenCalled();
    expect(screen.getByText(/Would you like to tell us why\?/)).toBeInTheDocument();

    fireEvent.change(screen.getByLabelText("Reason for rejecting (optional)"), {
      target: { value: "Price is too high" },
    });
    fireEvent.click(screen.getByRole("button", { name: "Send reason" }));
    await pass();

    expect(respond).toHaveBeenCalledWith("q-1", "reject", "Price is too high");
    expect(screen.getByText("Price is too high")).toBeInTheDocument();
    expect(screen.getByText(/Your rejection of QT-2026-0004 was recorded/)).toBeInTheDocument();
    expect(screen.queryByText(/eligible for sales order creation/)).not.toBeInTheDocument();
  });

  it("lets the customer skip the reason", async () => {
    respond.mockResolvedValue({
      ok: true,
      response: "rejected",
      name: "Salem Al Mansoori",
      at: "2026-12-02 14:40",
      eligible: false,
    });
    renderChat([quotation()]);
    await pass();

    fireEvent.click(screen.getByRole("button", REJECT));
    await pass();
    fireEvent.click(screen.getByRole("button", { name: "Skip" }));
    await pass();

    expect(respond).toHaveBeenCalledWith("q-1", "reject", null);
  });

  it("shows the server's message and lets the customer try again when saving fails", async () => {
    respond.mockResolvedValue({
      ok: false,
      message: "Something went wrong saving the quotation. Please try again.",
    });
    renderChat([quotation()]);
    await pass();

    fireEvent.click(screen.getByRole("button", ACCEPT));
    await pass();

    expect(screen.getByText(/Something went wrong saving the quotation/)).toBeInTheDocument();
    expect(screen.getByRole("button", ACCEPT)).toBeEnabled();
  });

  it("disables Accept for an expired quotation but still allows Reject", async () => {
    renderChat([quotation({ expired: true })]);
    await pass();

    expect(screen.getByText(/can no longer be accepted/)).toBeInTheDocument();
    expect(screen.getByRole("button", ACCEPT)).toBeDisabled();
    expect(screen.getByRole("button", REJECT)).toBeEnabled();
  });

  it("shows earlier answers as history with no reply buttons", async () => {
    renderChat([answered()]);
    await pass();

    expect(screen.getByText(/Your acceptance of QT-2026-0004 was recorded/)).toBeInTheDocument();
    expect(screen.queryByRole("button", ACCEPT)).not.toBeInTheDocument();
    expect(screen.getByText(/all caught up/)).toBeInTheDocument();
  });

  it("explains when there is nothing to approve yet", async () => {
    renderChat([]);
    await pass();
    expect(screen.getByText(/no approved quotations at the moment/)).toBeInTheDocument();
  });
});

describe("CustomerChat handles several quotations one at a time", () => {
  const first = quotation({ id: "a", number: "QT-2026-0004" });
  const second = quotation({ id: "b", number: "QT-2026-0008" });

  it("asks about only the first and waits, even with more pending", async () => {
    renderChat([first, second]);
    await pass(60);

    expect(screen.getByText(/2 quotations, worth/)).toBeInTheDocument();
    expect(screen.getAllByRole("button", ACCEPT)).toHaveLength(1);
    expect(screen.getByText(/accept QT-2026-0004\?/)).toBeInTheDocument();
    expect(screen.queryByText(/QT-2026-0008/)).not.toBeInTheDocument();
  });

  it("moves to the next quotation only after the customer answers", async () => {
    respond.mockResolvedValue({
      ok: true,
      response: "accepted",
      name: "Salem Al Mansoori",
      at: "2026-12-02 14:35",
      eligible: true,
    });
    renderChat([first, second]);
    await pass();

    fireEvent.click(screen.getByRole("button", ACCEPT));
    await pass();

    expect(respond).toHaveBeenCalledTimes(1);
    expect(
      screen.getByText(/Here is the next quotation waiting for your approval/),
    ).toBeInTheDocument();
    expect(screen.getByText(/accept QT-2026-0008\?/)).toBeInTheDocument();
    // Still waiting: the assistant does not answer the second one itself.
    expect(respond).toHaveBeenCalledTimes(1);
    expect(screen.getByRole("button", ACCEPT)).toBeEnabled();
  });
});

describe("CustomerChat live updates", () => {
  it("shows a newly approved quotation straight away when the customer is idle", async () => {
    renderChat([answered()]);
    await pass();
    expect(screen.queryByRole("button", ACCEPT)).not.toBeInTheDocument();

    snapshot = [answered(), quotation({ id: "new", number: "QT-2026-0009" })];
    await pass(10); // next poll picks it up

    expect(screen.getByText(/A new quotation has just been approved for you/)).toBeInTheDocument();
    expect(screen.getByText(/accept QT-2026-0009\?/)).toBeInTheDocument();
    expect(screen.getByRole("button", ACCEPT)).toBeEnabled();
    expect(respond).not.toHaveBeenCalled();
  });

  it("queues a new quotation behind the one the customer is deciding on", async () => {
    renderChat([quotation({ id: "a", number: "QT-2026-0004" })]);
    await pass();

    snapshot = [
      quotation({ id: "a", number: "QT-2026-0004" }),
      quotation({ id: "new", number: "QT-2026-0009" }),
    ];
    await pass(10);

    expect(screen.getByText(/QT-2026-0009, has just been approved for you/)).toBeInTheDocument();
    expect(screen.getByText(/I'll show it after this one/)).toBeInTheDocument();
    expect(screen.queryByText(/accept QT-2026-0009\?/)).not.toBeInTheDocument();
    expect(screen.getAllByRole("button", ACCEPT)).toHaveLength(1);
  });

  it("closes the question if the quotation was answered in another window", async () => {
    renderChat([quotation({ id: "a" }), quotation({ id: "b", number: "QT-2026-0008" })]);
    await pass();

    snapshot = [answered({ id: "a" }), quotation({ id: "b", number: "QT-2026-0008" })];
    await pass(10);

    expect(
      screen.getByText(/already accepted on 2 Dec 2026, 10:08 from another window/),
    ).toBeInTheDocument();
    // The assistant moves on to the next quotation, and the bot never clicked anything.
    expect(screen.getByText(/accept QT-2026-0008\?/)).toBeInTheDocument();
    expect(respond).not.toHaveBeenCalled();
  });

  it("disables Accept when the open quotation expires while the customer is reading", async () => {
    renderChat([quotation()]);
    await pass();
    expect(screen.getByRole("button", ACCEPT)).toBeEnabled();

    snapshot = [quotation({ expired: true })];
    await pass(10);

    expect(screen.getByText(/has just expired/)).toBeInTheDocument();
    expect(screen.getByRole("button", ACCEPT)).toBeDisabled();
    expect(screen.getByRole("button", REJECT)).toBeEnabled();
  });

  it("tells the customer when their session has ended and stops checking", async () => {
    renderChat([quotation()]);
    await pass();

    fetchMock.mockImplementation(async () => ({ ok: false, status: 401, json: async () => ({}) }));
    await pass(10);
    expect(screen.getByText(/Your session has ended/)).toBeInTheDocument();

    const calls = fetchMock.mock.calls.length;
    await pass(30);
    expect(fetchMock.mock.calls.length).toBe(calls);
  });

  it("shows reconnecting when the connection drops and recovers by itself", async () => {
    renderChat([quotation()]);
    await pass();
    expect(screen.getByText(/online · live updates/)).toBeInTheDocument();

    fetchMock.mockImplementation(async () => {
      throw new Error("offline");
    });
    await pass(10);
    expect(screen.getByText(/reconnecting/)).toBeInTheDocument();

    fetchMock.mockImplementation(async () => ({
      ok: true,
      status: 200,
      json: async () => ({
        quotations: snapshot,
        orders: ordersSnapshot,
        messages: messagesSnapshot,
      }),
    }));
    await pass(10);
    expect(screen.getByText(/online · live updates/)).toBeInTheDocument();
  });

  it("checks the server about every four seconds", async () => {
    renderChat([quotation()]);
    await pass(20);
    expect(fetchMock.mock.calls.length).toBeGreaterThanOrEqual(4);
    expect(fetchMock.mock.calls[0][0]).toBe("/api/customer/chat");
  });
});

const order = (overrides: Partial<ChatOrder> = {}): ChatOrder => ({
  id: "o1",
  number: "SO-2026-1001",
  totalFils: 278250,
  status: "pending_approval",
  paymentStatus: null,
  paymentNote: null,
  receiptPaymentId: null,
  receiptNumber: null,
  ...overrides,
});

describe("CustomerChat payment link", () => {
  it("sends the payment link live when the manager approves the order", async () => {
    renderChat([answered()], [order()]);
    await pass();
    expect(screen.getByText(/with our manager for approval/)).toBeInTheDocument();
    expect(screen.queryByRole("link", { name: /Pay AED/ })).not.toBeInTheDocument();

    ordersSnapshot = [order({ status: "approved" })];
    await pass(10); // next poll

    expect(
      screen.getByText(/Sales order SO-2026-1001 has been approved by our manager/),
    ).toBeInTheDocument();
    const link = screen.getByRole("link", { name: /Pay AED.*2,782\.50.* now/ });
    expect(link).toHaveAttribute("href", "/customer/orders/o1/pay");
  });

  it("shows the payment link straight away for an order that is already approved", async () => {
    renderChat([answered()], [order({ status: "approved" })]);
    await pass();
    expect(screen.getByRole("link", { name: /Pay AED/ })).toHaveAttribute(
      "href",
      "/customer/orders/o1/pay",
    );
  });

  it("does not announce a brand-new order twice after the customer accepts", async () => {
    renderChat([answered()], []);
    await pass();
    ordersSnapshot = [order()];
    await pass(10);
    expect(screen.queryByText(/with our manager for approval/)).not.toBeInTheDocument();
    expect(screen.queryByRole("link", { name: /Pay AED/ })).not.toBeInTheDocument();
  });

  it("says a payment is waiting for verification", async () => {
    renderChat([answered()], [order({ status: "approved" })]);
    await pass();
    ordersSnapshot = [order({ status: "approved", paymentStatus: "pending_verification" })];
    await pass(10);
    expect(screen.getByText(/waiting for verification/)).toBeInTheDocument();
  });

  it("explains a rejected payment and offers the link again", async () => {
    renderChat(
      [answered()],
      [order({ status: "approved", paymentStatus: "pending_verification" })],
    );
    await pass();
    ordersSnapshot = [
      order({
        status: "approved",
        paymentStatus: "rejected",
        paymentNote: "Amount on the slip does not match",
      }),
    ];
    await pass(10);
    expect(
      screen.getByText(/could not be verified: Amount on the slip does not match/),
    ).toBeInTheDocument();
    expect(screen.getByRole("link", { name: /Pay AED/ })).toBeInTheDocument();
  });

  it("confirms the payment and offers the receipt download once paid", async () => {
    renderChat(
      [answered()],
      [order({ status: "approved", paymentStatus: "pending_verification" })],
    );
    await pass();
    ordersSnapshot = [
      order({
        status: "paid",
        paymentStatus: "verified",
        receiptPaymentId: "p1",
        receiptNumber: "RCT-2026-1001",
      }),
    ];
    await pass(10);
    expect(screen.getByText(/Payment confirmed\. Thank you!/)).toBeInTheDocument();
    expect(screen.getByRole("link", { name: /Download receipt RCT-2026-1001/ })).toHaveAttribute(
      "href",
      "/api/payments/p1/receipt",
    );
  });

  it("tells the customer when the order is not approved", async () => {
    renderChat([answered()], [order()]);
    await pass();
    ordersSnapshot = [order({ status: "rejected" })];
    await pass(10);
    expect(screen.getByText(/was not approved by our manager/)).toBeInTheDocument();
  });
});

const staffMessage = (overrides: Partial<ChatMessage> = {}): ChatMessage => ({
  id: "m1",
  from: "staff",
  senderName: "Fatima Al Nuaimi",
  body: "Hello! Your seedlings are ready for collection.",
  at: "2026-12-02 09:15",
  ...overrides,
});

describe("CustomerChat messages from the sales team", () => {
  it("shows earlier messages from the sales team with the sender's name", async () => {
    renderChat([answered()], [], [staffMessage()]);
    await pass();
    expect(screen.getByText("Hello! Your seedlings are ready for collection.")).toBeInTheDocument();
    expect(screen.getByText(/Fatima Al Nuaimi · Silal sales team/)).toBeInTheDocument();
  });

  it("delivers a new message live, exactly once", async () => {
    renderChat([answered()]);
    await pass();
    expect(screen.queryByText(/ready for collection/)).not.toBeInTheDocument();

    messagesSnapshot = [staffMessage()];
    await pass(10); // several polls later
    expect(screen.getAllByText(/ready for collection/)).toHaveLength(1);
  });

  it("sends the customer's reply and shows it once even though polling returns it too", async () => {
    const reply = staffMessage({
      id: "m2",
      from: "customer",
      senderName: "Salem Al Mansoori",
      body: "Thanks, I will come on Sunday.",
      at: "2026-12-02 09:20",
    });
    sendMessage.mockResolvedValue({ ok: true, message: reply });
    renderChat([answered()]);
    await pass();

    fireEvent.change(screen.getByRole("textbox", { name: "Message the Silal sales team" }), {
      target: { value: "Thanks, I will come on Sunday." },
    });
    await act(async () => {
      fireEvent.click(screen.getByRole("button", { name: "Send message" }));
    });

    expect(sendMessage).toHaveBeenCalledWith("Thanks, I will come on Sunday.");
    messagesSnapshot = [reply];
    await pass(10);
    expect(screen.getAllByText("Thanks, I will come on Sunday.")).toHaveLength(1);
  });

  it("does not send an empty message", async () => {
    renderChat([answered()]);
    await pass();
    expect(screen.getByRole("button", { name: "Send message" })).toBeDisabled();
    expect(sendMessage).not.toHaveBeenCalled();
  });

  it("tells the customer when the message could not be sent", async () => {
    sendMessage.mockResolvedValue({ ok: false, error: "Your message could not be sent." });
    renderChat([answered()]);
    await pass();
    fireEvent.change(screen.getByRole("textbox", { name: "Message the Silal sales team" }), {
      target: { value: "Hello" },
    });
    await act(async () => {
      fireEvent.click(screen.getByRole("button", { name: "Send message" }));
    });
    await pass(2);
    expect(screen.getByText("Your message could not be sent.")).toBeInTheDocument();
  });
});
