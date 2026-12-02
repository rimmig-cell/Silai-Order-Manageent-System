import { describe, expect, it } from "vitest";

import { orderDecisionSchema, orderIdSchema } from "@/features/orders/schemas";

describe("orderDecisionSchema", () => {
  it("accepts an approval with or without a comment", () => {
    expect(orderDecisionSchema.safeParse({ decision: "approve" }).success).toBe(true);
    const ok = orderDecisionSchema.safeParse({ decision: "approve", comment: " Margin is fine " });
    expect(ok.success && ok.data.comment).toBe("Margin is fine");
  });

  it("requires a reason to reject", () => {
    expect(orderDecisionSchema.safeParse({ decision: "reject" }).success).toBe(false);
    expect(orderDecisionSchema.safeParse({ decision: "reject", comment: "  " }).success).toBe(
      false,
    );
    expect(
      orderDecisionSchema.safeParse({ decision: "reject", comment: "Margin too low" }).success,
    ).toBe(true);
  });

  it("rejects unknown decisions and overlong comments", () => {
    expect(orderDecisionSchema.safeParse({ decision: "maybe" }).success).toBe(false);
    expect(
      orderDecisionSchema.safeParse({ decision: "approve", comment: "x".repeat(501) }).success,
    ).toBe(false);
  });
});

describe("orderIdSchema", () => {
  it("only accepts UUIDs", () => {
    expect(orderIdSchema.safeParse("not-an-id").success).toBe(false);
    expect(orderIdSchema.safeParse("11111111-1111-4111-8111-111111111111").success).toBe(true);
  });
});
