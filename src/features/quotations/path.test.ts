import { describe, expect, it } from "vitest";

import { buildDealPath, duration, shortTime, type DealTimes } from "@/features/quotations/path";
import { buildQuotationProgress, type QuotationProgressInput } from "@/features/quotations/stages";

const input: QuotationProgressInput = {
  status: "submitted",
  customerResponse: null,
  validityPassed: false,
  issueDate: "2026-12-03",
  submittedDate: "2026-12-03",
  decidedDate: null,
  respondedDate: null,
  order: null,
  payment: null,
};

const times: DealTimes = {
  leadCreatedAt: null,
  leadQualifiedAt: null,
  createdAt: "2026-12-03 10:05",
  approvedAt: null,
  respondedAt: null,
  paidAt: null,
};

const path = (overrides: Partial<QuotationProgressInput> = {}, at: Partial<DealTimes> = {}) =>
  buildDealPath(buildQuotationProgress({ ...input, ...overrides }), { ...times, ...at });

describe("buildDealPath", () => {
  it("is at Deal setup while the manager has not decided", () => {
    const steps = path();
    expect(steps.map((step) => step.state)).toEqual([
      "done",
      "done",
      "current",
      "upcoming",
      "upcoming",
      "upcoming",
    ]);
    expect(steps[0]?.detail).toBe("Existing customer");
    expect(steps[2]?.detail).toBe("Awaiting manager review");
  });

  it("moves to Customer review once approved", () => {
    const steps = path({ status: "approved", decidedDate: "2026-12-03" });
    expect(steps[3]).toMatchObject({ state: "current", detail: "Awaiting customer response" });
  });

  it("stops where the customer declined", () => {
    const steps = path({ status: "approved", customerResponse: "rejected" });
    expect(steps[3]).toMatchObject({ state: "failed", detail: "Declined by customer" });
    expect(steps[5]?.state).toBe("upcoming");
  });

  it("completes every step, with times, once paid", () => {
    const steps = path(
      {
        status: "approved",
        customerResponse: "accepted",
        order: { status: "paid", createdDate: "2026-12-03", decidedDate: "2026-12-04" },
      },
      {
        leadCreatedAt: "2026-12-03 09:12",
        leadQualifiedAt: "2026-12-03 09:41",
        approvedAt: "2026-12-03 10:42",
        respondedAt: "2026-12-04 08:15",
        paidAt: "2026-12-04 12:10",
      },
    );
    expect(steps.every((step) => step.state === "done")).toBe(true);
    expect(steps[0]?.detail).toBe("03 Dec 09:12");
    expect(steps[5]?.detail).toBe("04 Dec 12:10");
  });
});

describe("time helpers", () => {
  it("formats times and durations", () => {
    expect(shortTime("2026-12-04 12:10")).toBe("04 Dec 12:10");
    expect(duration("2026-12-03 09:12", "2026-12-04 12:10")).toBe("26 h 58 m");
    expect(duration("2026-12-03 09:12", "2026-12-03 09:57")).toBe("45 m");
    expect(duration("2026-12-01 09:00", "2026-12-05 12:00")).toBe("4 d 3 h");
  });
});
