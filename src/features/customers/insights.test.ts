import { describe, expect, it } from "vitest";

import {
  customerActivity,
  customerSummary,
  dealStage,
  dealsByStage,
  productMix,
  spendByQuarter,
  type CustomerOrder,
  type Deal,
} from "@/features/customers/insights";

const TODAY = "2026-12-03";

const deal = (overrides: Partial<Deal> = {}): Deal => ({
  id: "d1",
  number: "QT-1",
  status: "submitted",
  response: null,
  totalFils: 1000,
  validUntil: "2026-12-08",
  createdDate: "2026-12-01",
  submittedDate: "2026-12-01",
  decidedDate: null,
  respondedDate: null,
  orderStatus: null,
  products: ["Tomato"],
  ...overrides,
});

const order = (overrides: Partial<CustomerOrder> = {}): CustomerOrder => ({
  id: "o1",
  number: "SO-1",
  quotationNumber: "QT-1",
  status: "paid",
  totalFils: 5000,
  createdDate: "2026-11-01",
  decidedDate: "2026-11-02",
  paymentStatus: "verified",
  paidDate: "2026-11-05",
  ...overrides,
});

const won = deal({ id: "w", status: "approved", response: "accepted", respondedDate: TODAY });
const lost = deal({ id: "l", status: "rejected", decidedDate: TODAY });

describe("dealStage", () => {
  it.each([
    [deal(), "open", "Deal setup · pending approval"],
    [deal({ status: "draft" }), "open", "Deal setup · draft"],
    [deal({ status: "approved" }), "open", "Awaiting customer"],
    [deal({ status: "approved", validUntil: "2026-12-01" }), "expired", "Expired"],
    [won, "won", "Won"],
    [deal({ status: "approved", response: "rejected" }), "lost", "Lost · declined"],
    [lost, "lost", "Lost · rejected"],
    [{ ...won, orderStatus: "rejected" as const }, "lost", "Lost · order rejected"],
  ])("classifies %#", (value, kind, label) => {
    expect(dealStage(value, TODAY)).toMatchObject({ kind, label });
  });
});

describe("customerSummary", () => {
  it("adds up paid value, pipeline, outstanding amounts and win rate", () => {
    const summary = customerSummary(
      [deal(), won, lost],
      [order(), order({ id: "o2", status: "approved", totalFils: 700, paidDate: null })],
      TODAY,
    );
    expect(summary).toMatchObject({
      lifetimeFils: 5000,
      won: 1,
      lost: 1,
      winRatePercent: 50,
      pipelineFils: 1000,
      openCount: 1,
      outstandingFils: 700,
      avgDaysToPay: 3,
      lastOrderDate: "2026-11-01",
    });
  });

  it("shows no rate or averages when there is nothing to measure", () => {
    expect(customerSummary([], [], TODAY)).toMatchObject({
      winRatePercent: null,
      avgDaysToPay: null,
      lastOrderDate: null,
    });
  });
});

describe("dealsByStage", () => {
  it("counts and totals each outcome", () => {
    expect(dealsByStage([deal(), won, lost], TODAY).map((row) => [row.kind, row.count])).toEqual([
      ["open", 1],
      ["won", 1],
      ["lost", 1],
      ["expired", 0],
    ]);
  });
});

describe("spendByQuarter", () => {
  it("covers the last five quarters, including empty ones", () => {
    const quarters = spendByQuarter([order(), order({ paidDate: "2026-01-15" })], TODAY);
    expect(quarters.map((quarter) => quarter.label)).toEqual([
      "Q4 25",
      "Q1 26",
      "Q2 26",
      "Q3 26",
      "Q4 26",
    ]);
    expect(quarters.map((quarter) => quarter.fils)).toEqual([0, 5000, 0, 0, 5000]);
    expect(quarters[4]?.current).toBe(true);
  });
});

describe("productMix", () => {
  it("gives percentages and groups the tail", () => {
    const mix = productMix(
      [
        { name: "A", netFils: 600 },
        { name: "B", netFils: 300 },
        { name: "C", netFils: 100 },
      ],
      2,
    );
    expect(mix.map((row) => [row.name, row.percent])).toEqual([
      ["A", 60],
      ["B", 30],
      ["Other", 10],
    ]);
    expect(productMix([])).toEqual([]);
  });
});

describe("customerActivity", () => {
  it("lists events newest first", () => {
    const titles = customerActivity([deal()], [order()]).map((entry) => entry.title);
    expect(titles[0]).toBe("QT-1 submitted for approval");
    expect(titles.at(-1)).toBe("Sales order SO-1 created");
  });
});
