import { describe, expect, it } from "vitest";

import { aedToFils, filsToAedInput, formatAED } from "@/lib/money";

describe("aedToFils", () => {
  it.each([
    ["12", 1200],
    ["12.5", 1250],
    ["12.50", 1250],
    ["0.05", 5],
    ["0", 0],
    ["  7.99 ", 799],
    ["19.99", 1999],
  ])("converts %s to %i fils", (input, expected) => {
    expect(aedToFils(input)).toBe(expected);
  });

  it.each(["", "abc", "-1", "1.234", "1,000", "1e3", ".5", "12.", "99999999"])(
    "rejects %j",
    (input) => {
      expect(aedToFils(input)).toBeNull();
    },
  );
});

describe("filsToAedInput", () => {
  it("round-trips with aedToFils", () => {
    for (const fils of [0, 5, 99, 100, 1250, 1999, 15000]) {
      expect(aedToFils(filsToAedInput(fils))).toBe(fils);
    }
  });
});

describe("formatAED", () => {
  it("formats fils as AED with two decimals", () => {
    expect(formatAED(1250)).toMatch(/12\.50/);
    expect(formatAED(1250)).toMatch(/AED/);
  });
});
