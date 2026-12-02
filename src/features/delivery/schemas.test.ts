import { describe, expect, it } from "vitest";

import { deliveryMethodSchema } from "@/features/delivery/schemas";

describe("deliveryMethodSchema", () => {
  it("converts the AED charge to fils", () => {
    const result = deliveryMethodSchema.safeParse({ code: "delivery", charge: "150" });
    expect(result.success && result.data.charge).toBe(15000);
  });

  it("allows a free charge", () => {
    const result = deliveryMethodSchema.safeParse({ code: "collection", charge: "0" });
    expect(result.success && result.data.charge).toBe(0);
  });

  it("rejects unknown methods and bad amounts", () => {
    expect(deliveryMethodSchema.safeParse({ code: "drone", charge: "10" }).success).toBe(false);
    expect(deliveryMethodSchema.safeParse({ code: "delivery", charge: "-5" }).success).toBe(false);
    expect(deliveryMethodSchema.safeParse({ code: "delivery", charge: "" }).success).toBe(false);
  });
});
