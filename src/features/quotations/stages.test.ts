import { describe, expect, it } from "vitest";

import { buildQuotationProgress, type QuotationProgressInput } from "@/features/quotations/stages";

const base: QuotationProgressInput = {
  status: "draft",
  customerResponse: null,
  validityPassed: false,
  issueDate: "2026-12-01",
  submittedDate: null,
  decidedDate: null,
  respondedDate: null,
  order: null,
  payment: null,
};

const approved: QuotationProgressInput = {
  ...base,
  status: "approved",
  submittedDate: "2026-12-01",
  decidedDate: "2026-12-02",
};

const accepted: QuotationProgressInput = {
  ...approved,
  customerResponse: "accepted",
  respondedDate: "2026-12-02",
};

const approvedOrder = {
  status: "approved",
  createdDate: "2026-12-02",
  decidedDate: "2026-12-03",
} as const;

function summary(input: QuotationProgressInput) {
  const progress = buildQuotationProgress(input);
  const stage = progress.stages[progress.position - 1];
  return [progress.position, stage?.state, stage?.statusText, progress.outcome];
}

describe("buildQuotationProgress", () => {
  it.each<[string, QuotationProgressInput, unknown[]]>([
    ["draft", base, [1, "current", "Draft in preparation", "in_progress"]],
    [
      "expired draft",
      { ...base, validityPassed: true },
      [1, "failed", "Expired before submission", "stopped"],
    ],
    [
      "submitted",
      { ...base, status: "submitted" },
      [2, "current", "Awaiting manager review", "in_progress"],
    ],
    [
      "expired while submitted",
      { ...base, status: "submitted", validityPassed: true },
      [2, "failed", "Expired without a decision", "stopped"],
    ],
    [
      "rejected by manager",
      { ...base, status: "rejected" },
      [2, "failed", "Rejected by manager", "stopped"],
    ],
    ["approved", approved, [3, "current", "Awaiting customer response", "in_progress"]],
    [
      "approved but lapsed",
      { ...approved, validityPassed: true },
      [3, "failed", "Validity expired", "stopped"],
    ],
    [
      "declined",
      { ...approved, customerResponse: "rejected" },
      [3, "failed", "Declined by customer", "stopped"],
    ],
    [
      "order pending",
      {
        ...accepted,
        validityPassed: true,
        order: { status: "pending_approval", createdDate: "2026-12-02", decidedDate: null },
      },
      [4, "current", "Awaiting manager approval", "in_progress"],
    ],
    [
      "order rejected",
      { ...accepted, order: { ...approvedOrder, status: "rejected" } },
      [4, "failed", "Rejected by manager", "stopped"],
    ],
    [
      "awaiting payment",
      { ...accepted, order: approvedOrder },
      [5, "current", "Awaiting customer payment", "in_progress"],
    ],
    [
      "payment under verification",
      {
        ...accepted,
        order: approvedOrder,
        payment: {
          status: "pending_verification",
          submittedDate: "2026-12-03",
          verifiedDate: null,
        },
      },
      [5, "current", "Payment under verification", "in_progress"],
    ],
    [
      "payment rejected",
      {
        ...accepted,
        order: approvedOrder,
        payment: { status: "rejected", submittedDate: "2026-12-03", verifiedDate: null },
      },
      [5, "attention", "Payment rejected", "action_needed"],
    ],
    [
      "paid",
      {
        ...accepted,
        order: { ...approvedOrder, status: "paid" },
        payment: { status: "verified", submittedDate: "2026-12-03", verifiedDate: "2026-12-03" },
      },
      [5, "done", "Payment received", "completed"],
    ],
  ])("places a quotation: %s", (_name, input, expected) => {
    expect(summary(input)).toEqual(expected);
  });

  it("completes earlier stages with their dates and leaves later ones pending", () => {
    const { stages } = buildQuotationProgress(approved);
    expect(stages.map((stage) => stage.state)).toEqual([
      "done",
      "done",
      "current",
      "upcoming",
      "upcoming",
    ]);
    expect(stages[1]?.date).toBe("2026-12-02");
    expect(stages[3]?.statusText).toBe("Pending");
  });

  it("marks later stages as not reached once stopped", () => {
    const { stages } = buildQuotationProgress({ ...base, status: "rejected" });
    expect(stages.slice(2).map((stage) => stage.statusText)).toEqual([
      "Not reached",
      "Not reached",
      "Not reached",
    ]);
  });
});
