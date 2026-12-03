import { describe, expect, it } from "vitest";

import { normalizePhone } from "@/lib/phone";

describe("normalizePhone", () => {
  it.each([
    "+971 50 123 4567",
    "00971 50 123 4567",
    "050 123 4567",
    "050-123-4567",
    "+971 (0)50 123 4567",
    "971501234567",
  ])("treats %s as the same UAE mobile", (input) => {
    expect(normalizePhone(input)).toBe("971501234567");
  });

  it("keeps other countries' numbers apart", () => {
    expect(normalizePhone("+91 98765 43210")).toBe("919876543210");
  });
});
