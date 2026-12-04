import { describe, expect, it } from "vitest";

import { buildDealHistory, type DealFacts } from "@/features/quotations/history";

const draft: DealFacts = {
  leadCreatedAt: "2026-12-03 18:18",
  leadQualifiedAt: "2026-12-04 08:46",
  status: "draft",
  validityPassed: false,
  createdAt: "2026-12-04 09:00",
  createdBy: "Fatima",
  submittedAt: null,
  decidedAt: null,
  decidedBy: null,
  response: null,
  respondedAt: null,
  respondedBy: null,
  order: null,
  payment: null,
};

const accepted: DealFacts = {
  ...draft,
  status: "approved",
  submittedAt: "2026-12-04 09:10",
  decidedAt: "2026-12-04 09:20",
  decidedBy: "Khalid",
  response: "accepted",
  respondedAt: "2026-12-04 09:30",
  respondedBy: "Salem",
  order: {
    number: "SO-1",
    status: "approved",
    createdAt: "2026-12-04 09:30",
    decidedAt: "2026-12-04 09:40",
    decidedBy: "Khalid",
  },
};

describe("buildDealHistory", () => {
  it("shows what is done, where a draft is and how much remains", () => {
    const history = buildDealHistory(draft);
    expect(history).toMatchObject({ completed: 3, remaining: 7, total: 10, closed: false });
    expect(history.steps[3]).toMatchObject({ key: "submitted", state: "current" });
    expect(history.steps[4]).toMatchObject({ state: "remaining", detail: "Still to come" });
  });

  it("completes every step once the payment is confirmed", () => {
    const history = buildDealHistory({
      ...accepted,
      order: { ...accepted.order!, status: "paid" },
      payment: {
        status: "verified",
        method: "Bank transfer",
        submittedAt: "2026-12-04 10:00",
        verifiedAt: "2026-12-04 10:10",
        verifiedBy: "Khalid",
        receiptNumber: "RCT-1",
      },
    });
    expect(history).toMatchObject({ completed: 10, remaining: 0 });
    expect(history.steps.at(-1)?.detail).toBe("Receipt RCT-1 issued by Khalid");
  });

  it("stops at a rejection and says the rest will not happen", () => {
    const history = buildDealHistory({
      ...accepted,
      status: "rejected",
      response: null,
      order: null,
    });
    expect(history.closed).toBe(true);
    expect(history.steps[4]).toMatchObject({ state: "failed", detail: "Rejected by Khalid" });
    expect(history.steps[5]?.detail).toBe("Will not happen");
  });

  it("flags a rejected payment for another attempt", () => {
    const history = buildDealHistory({
      ...accepted,
      payment: {
        status: "rejected",
        method: "Cheque",
        submittedAt: "2026-12-04 10:00",
        verifiedAt: null,
        verifiedBy: null,
        receiptNumber: null,
      },
    });
    expect(history.steps[8]).toMatchObject({ key: "payment", state: "attention", at: null });
    expect(history.completed).toBe(8);
  });
});
