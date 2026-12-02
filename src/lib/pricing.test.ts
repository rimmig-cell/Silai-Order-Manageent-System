import { describe, expect, it } from "vitest";

import {
  LOW_MARGIN_BPS,
  calculateMargin,
  calculateTotals,
  formatMargin,
  unitPriceFils,
  vatFils,
} from "@/lib/pricing";

const seed = { category: "seed", sellingFils: 24500, sellingTransportFils: null } as const;
const seedling = { category: "seedling", sellingFils: 13000, sellingTransportFils: 14500 } as const;

describe("unitPriceFils", () => {
  it("uses the with-transport price for seedlings when delivered", () => {
    expect(unitPriceFils(seedling, "delivery")).toBe(14500);
  });

  it("uses the base price for seedlings on collection", () => {
    expect(unitPriceFils(seedling, "collection")).toBe(13000);
  });

  it("always uses the base price for seeds", () => {
    expect(unitPriceFils(seed, "delivery")).toBe(24500);
    expect(unitPriceFils(seed, "collection")).toBe(24500);
  });
});

describe("calculateMargin", () => {
  it("is selling subtotal minus cost, as basis points of the subtotal", () => {
    expect(calculateMargin(10000, 7000)).toEqual({ marginFils: 3000, bps: 3000 });
    expect(calculateMargin(680000, 521000)).toEqual({ marginFils: 159000, bps: 2338 });
  });

  it("can be zero or negative (selling below cost)", () => {
    expect(calculateMargin(5000, 5000).bps).toBe(0);
    expect(calculateMargin(5000, 6000)).toEqual({ marginFils: -1000, bps: -2000 });
  });

  it("does not divide by zero for an empty order", () => {
    expect(calculateMargin(0, 0)).toEqual({ marginFils: 0, bps: 0 });
  });

  it("formats basis points as a percentage and has a sensible low-margin threshold", () => {
    expect(formatMargin(2338)).toBe("23.4%");
    expect(formatMargin(-2000)).toBe("-20.0%");
    expect(LOW_MARGIN_BPS).toBe(1500);
  });
});

describe("vatFils", () => {
  it("is 5% of the taxable amount", () => {
    expect(vatFils(100000)).toBe(5000);
    expect(vatFils(0)).toBe(0);
  });

  it("rounds half-up to the nearest fils", () => {
    expect(vatFils(1005)).toBe(50); // 50.25 -> 50
    expect(vatFils(1010)).toBe(51); // 50.5  -> 51
    expect(vatFils(1011)).toBe(51); // 50.55 -> 51
  });
});

describe("calculateTotals", () => {
  it("adds delivery to the subtotal before VAT", () => {
    const totals = calculateTotals(
      [
        { unitPriceFils: 14500, quantity: 30 }, // 435000 fils
        { unitPriceFils: 24500, quantity: 10 }, // 245000 fils
      ],
      15000,
    );
    expect(totals.lineTotals).toEqual([435000, 245000]);
    expect(totals.subtotalFils).toBe(680000);
    expect(totals.taxableFils).toBe(695000);
    expect(totals.vatFils).toBe(34750);
    expect(totals.totalFils).toBe(729750);
  });

  it("handles free collection", () => {
    const totals = calculateTotals([{ unitPriceFils: 13000, quantity: 2 }], 0);
    expect(totals.vatFils).toBe(1300);
    expect(totals.totalFils).toBe(27300);
  });

  it("returns integers only", () => {
    const totals = calculateTotals([{ unitPriceFils: 333, quantity: 3 }], 17);
    for (const value of [totals.subtotalFils, totals.vatFils, totals.totalFils]) {
      expect(Number.isInteger(value)).toBe(true);
    }
  });
});
