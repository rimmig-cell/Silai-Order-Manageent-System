import { describe, expect, it } from "vitest";

import { chatActivity, type SentQuotation } from "@/features/quotations/chat-activity";

const quotation = (overrides: Partial<SentQuotation> = {}): SentQuotation => ({
  id: "q1",
  number: "QT-1",
  issueDate: "2026-12-03",
  validUntil: "2026-12-08",
  totalFils: 10500,
  approvedAt: "2026-12-03 10:00:00",
  response: null,
  respondedAt: null,
  respondedName: null,
  comment: null,
  order: null,
  payments: [],
  ...overrides,
});

const paid = quotation({
  response: "accepted",
  respondedAt: "2026-12-03 11:00:00",
  respondedName: "Salem Al Mansoori",
  order: {
    id: "o1",
    number: "SO-1",
    totalFils: 10500,
    rejected: false,
    approvedAt: "2026-12-03 12:00:00",
    rejectedAt: null,
  },
  payments: [
    {
      id: "p1",
      status: "verified",
      byCard: false,
      submittedAt: "2026-12-03 13:00:00",
      reviewedAt: "2026-12-03 14:00:00",
      note: null,
      receiptNumber: "RCT-1",
    },
  ],
});

describe("chatActivity", () => {
  it("shows a newly approved deal as sent to the customer", () => {
    const [entry, ...rest] = chatActivity([quotation()]);
    expect(rest).toEqual([]);
    expect(entry).toMatchObject({
      from: "staff",
      automatic: true,
      at: "2026-12-03 10:00",
      attachment: { kind: "quotation", href: "/user/quotations/q1" },
    });
  });

  it("follows the order through approval, payment link and receipt, in time order", () => {
    const entries = chatActivity([paid]);
    expect(entries.map((entry) => entry.id)).toEqual([
      "auto-quote-q1",
      "auto-reply-q1",
      "auto-confirm-q1",
      "auto-order-o1-approved",
      "auto-pay-p1-received",
      "auto-pay-p1-paid",
    ]);
    expect(entries[1]).toMatchObject({ from: "customer", senderName: "Salem Al Mansoori" });
    expect(entries[3]?.body).toContain("اعتمد المدير");
    expect(entries[3]?.attachment).toEqual(expect.objectContaining({ kind: "payment-link" }));
    expect(entries[3]?.attachment).not.toHaveProperty("href");
    expect(entries[5]?.attachment).toMatchObject({
      kind: "receipt",
      href: "/api/payments/p1/receipt",
    });
  });
});
