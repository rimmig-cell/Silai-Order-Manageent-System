import { act, cleanup, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { GENERAL_SUGGESTIONS } from "@/features/messages/suggestions";
import type { ChatMessage } from "@/features/messages/types";

const send = vi.hoisted(() => vi.fn());

vi.mock("@/features/messages/actions", () => ({ sendMessageToCustomerAction: send }));
vi.mock("next/link", () => ({
  default: ({ href, children, ...rest }: { href: string; children: React.ReactNode }) => (
    <a href={href} {...rest}>
      {children}
    </a>
  ),
}));

import { StaffChat, mergeThread } from "@/features/messages/components/staff-chat";

const message = (overrides: Partial<ChatMessage> = {}): ChatMessage => ({
  id: "m1",
  from: "staff",
  senderName: "Fatima Al Nuaimi",
  body: "Good morning!",
  at: "2026-12-02 09:15",
  ...overrides,
});

let serverMessages: ChatMessage[] = [];
const fetchMock = vi.fn();

function renderChat(initial: ChatMessage[] = []) {
  serverMessages = initial;
  return render(
    <StaffChat
      customerId="c1"
      customerName="Liwa Date & Vegetable Farm"
      customerCode="CUS-0002"
      myName="Fatima Al Nuaimi"
      initialMessages={initial}
    />,
  );
}

async function pass(seconds = 10) {
  for (let step = 0; step < seconds * 2; step++) {
    await act(async () => {
      await vi.advanceTimersByTimeAsync(500);
    });
  }
}

beforeEach(() => {
  vi.useFakeTimers();
  send.mockReset();
  fetchMock.mockReset();
  fetchMock.mockImplementation(async () => ({
    ok: true,
    status: 200,
    json: async () => ({ messages: serverMessages }),
  }));
  vi.stubGlobal("fetch", fetchMock);
  Element.prototype.scrollTo = vi.fn();
  window.matchMedia = vi
    .fn()
    .mockReturnValue({ matches: false }) as unknown as typeof window.matchMedia;
});

afterEach(() => {
  cleanup();
  vi.unstubAllGlobals();
  vi.useRealTimers();
});

describe("mergeThread", () => {
  it("adds only messages it has not seen and keeps time order", () => {
    const a = message({ id: "a", at: "2026-12-02 09:00" });
    const c = message({ id: "c", at: "2026-12-02 09:30" });
    const b = message({ id: "b", at: "2026-12-02 09:10", from: "customer" });
    expect(mergeThread([a, c], [a, b, c]).map((m) => m.id)).toEqual(["a", "b", "c"]);
  });

  it("returns the same array when nothing is new", () => {
    const current = [message()];
    expect(mergeThread(current, [message()])).toBe(current);
  });
});

describe("StaffChat", () => {
  it("invites the user to say hello when there are no messages", () => {
    renderChat();
    expect(screen.getByText(/No messages yet/)).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Send message" })).toBeDisabled();
  });

  it("shows the thread with both sides", () => {
    renderChat([
      message(),
      message({ id: "m2", from: "customer", senderName: "Salem", body: "Hi, thanks." }),
    ]);
    expect(screen.getByText("Good morning!")).toBeInTheDocument();
    expect(screen.getByText("Hi, thanks.")).toBeInTheDocument();
    expect(screen.getByText("CUS-0002", { exact: false })).toBeInTheDocument();
  });

  it("sends a message and shows it once", async () => {
    send.mockResolvedValue({ ok: true, message: message({ body: "On my way" }) });
    renderChat();

    fireEvent.change(screen.getByRole("textbox", { name: /Message Liwa/ }), {
      target: { value: "On my way" },
    });
    await act(async () => {
      fireEvent.click(screen.getByRole("button", { name: "Send message" }));
    });

    expect(send).toHaveBeenCalledWith("c1", "On my way");
    serverMessages = [message({ body: "On my way" })];
    await pass();
    expect(screen.getAllByText("On my way")).toHaveLength(1);
  });

  it("shows the customer's reply live", async () => {
    renderChat([message()]);
    serverMessages = [
      message(),
      message({ id: "m2", from: "customer", senderName: "Salem", body: "Reply from customer" }),
    ];
    await pass();
    expect(screen.getByText("Reply from customer")).toBeInTheDocument();
  });

  it("puts a suggested Arabic message in the box without sending it", () => {
    renderChat();
    const suggestion = screen.getByRole("button", { name: /السلام عليكم/ });
    fireEvent.click(suggestion);
    expect(screen.getByRole("textbox", { name: /Message Liwa/ })).toHaveValue(
      GENERAL_SUGGESTIONS[0]?.text,
    );
    expect(suggestion).toHaveAttribute("aria-pressed", "true");
    expect(send).not.toHaveBeenCalled();
  });

  it("can hide and show the quick replies", () => {
    renderChat();
    const toggle = screen.getByRole("button", { name: /Quick replies/ });
    fireEvent.click(toggle);
    expect(toggle).toHaveAttribute("aria-expanded", "false");
    expect(screen.queryByRole("button", { name: /السلام عليكم/ })).not.toBeInTheDocument();
  });

  it("shows an error when sending fails", async () => {
    send.mockResolvedValue({ ok: false, error: "Your message could not be sent." });
    renderChat();
    fireEvent.change(screen.getByRole("textbox", { name: /Message Liwa/ }), {
      target: { value: "Hello" },
    });
    await act(async () => {
      fireEvent.click(screen.getByRole("button", { name: "Send message" }));
    });
    expect(screen.getByRole("alert")).toHaveTextContent("Your message could not be sent.");
  });

  it("stops polling and says so when the session has ended", async () => {
    renderChat();
    fetchMock.mockImplementation(async () => ({ ok: false, status: 401, json: async () => ({}) }));
    await pass();
    expect(screen.getByRole("alert")).toHaveTextContent(/session has ended/);
  });
});
