import { describe, expect, it } from "vitest";

import { containsCardNumber } from "@/lib/card-guard";

describe("containsCardNumber", () => {
  it("detects card numbers however they are spaced", () => {
    expect(containsCardNumber("4242 4242 4242 4242")).toBe(true);
    expect(containsCardNumber("4242-4242-4242-4242")).toBe(true);
    expect(containsCardNumber("4242424242424242")).toBe(true);
    expect(containsCardNumber("my card is 4000 0000 0000 0002 ok")).toBe(true);
    expect(containsCardNumber("378282246310005")).toBe(true); // 15-digit Amex test number
  });

  it("does not flag ordinary references, dates, amounts or invalid digit runs", () => {
    expect(containsCardNumber("TRX-20261202-00045")).toBe(false);
    expect(containsCardNumber("Cheque 000123")).toBe(false);
    expect(containsCardNumber("AED 5,827.50")).toBe(false);
    expect(containsCardNumber("2026-12-02 14:35")).toBe(false);
    expect(containsCardNumber("1234 5678 9012 3456")).toBe(false); // fails the Luhn check
    expect(containsCardNumber("")).toBe(false);
  });

  it("can be told to ignore shorter numbers (bank references)", () => {
    expect(containsCardNumber("4012888888881881", 15)).toBe(true);
    // 13-digit Luhn-valid number: a card only at the default threshold
    expect(containsCardNumber("4222222222222")).toBe(true);
    expect(containsCardNumber("4222222222222", 15)).toBe(false);
  });
});
