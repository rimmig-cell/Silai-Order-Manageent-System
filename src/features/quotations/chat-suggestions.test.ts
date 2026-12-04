import { describe, expect, it } from "vitest";

import { quotationSuggestions } from "@/features/quotations/chat-suggestions";
import { buildQuotationProgress, type QuotationProgressInput } from "@/features/quotations/stages";

const input: QuotationProgressInput = {
  status: "approved",
  customerResponse: null,
  validityPassed: false,
  issueDate: "2026-12-03",
  submittedDate: "2026-12-03",
  decidedDate: "2026-12-03",
  respondedDate: null,
  order: null,
  payment: null,
};

const first = (overrides: Partial<QuotationProgressInput> = {}) =>
  quotationSuggestions(
    buildQuotationProgress({ ...input, ...overrides }),
    "QT-2026-0001",
    "2026-12-08",
  )[0]?.meaning;

describe("quotationSuggestions", () => {
  it("follows the stage of the deal", () => {
    expect(first({ status: "draft" })).toMatch(/preparing deal QT-2026-0001/);
    expect(first()).toMatch(/is ready/);
    expect(first({ customerResponse: "rejected" })).toMatch(/new deal/);
    expect(
      first({
        customerResponse: "accepted",
        order: { status: "approved", createdDate: "2026-12-03", decidedDate: "2026-12-03" },
      }),
    ).toMatch(/payment link/);
    expect(
      first({
        customerResponse: "accepted",
        order: { status: "paid", createdDate: "2026-12-03", decidedDate: "2026-12-03" },
      }),
    ).toMatch(/is confirmed/);
  });

  it("writes every suggestion in Arabic", () => {
    const all = quotationSuggestions(buildQuotationProgress(input), "QT-1", "2026-12-08");
    expect(all.every((item) => /[؀-ۿ]/.test(item.text))).toBe(true);
  });
});
