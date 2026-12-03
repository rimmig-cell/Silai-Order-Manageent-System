import { describe, expect, it } from "vitest";

import { percentChange, priceChanges, priceMovement } from "@/features/products/prices";

const seed = { selling: 1200, selling_transport: null, cost: 800 };

describe("priceChanges", () => {
  it("records every price of a new product with no old value", () => {
    expect(priceChanges(null, seed)).toEqual([
      { priceType: "selling", oldFils: null, newFils: 1200 },
      { priceType: "cost", oldFils: null, newFils: 800 },
    ]);
  });

  it("records only the prices that moved, with old and new values", () => {
    expect(priceChanges(seed, { ...seed, selling: 1300 })).toEqual([
      { priceType: "selling", oldFils: 1200, newFils: 1300 },
    ]);
  });

  it("records nothing when prices are unchanged", () => {
    expect(priceChanges(seed, { ...seed })).toEqual([]);
  });

  it("records a transport price that no longer applies", () => {
    expect(priceChanges({ ...seed, selling_transport: 1500 }, seed)).toEqual([
      { priceType: "selling_transport", oldFils: 1500, newFils: null },
    ]);
  });
});

describe("price movement", () => {
  it.each([
    [null, 100, "set", null],
    [1200, 1300, "increased", "+8.3%"],
    [1200, 900, "reduced", "-25.0%"],
    [1200, null, "removed", null],
    [0, 100, "increased", null],
  ] as const)("%s to %s is %s", (oldFils, newFils, movement, percent) => {
    const change = { priceType: "selling" as const, oldFils, newFils };
    expect(priceMovement(change)).toBe(movement);
    expect(percentChange(change)).toBe(percent);
  });
});
