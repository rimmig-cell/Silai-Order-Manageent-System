import { describe, expect, it } from "vitest";

import {
  customerResponseSchema,
  decisionSchema,
  quotationFormToRaw,
  quotationSchema,
} from "@/features/quotations/schemas";
import { fieldErrorsFromIssues } from "@/lib/zod";

const CUSTOMER = "11111111-1111-4111-8111-111111111111";
const P1 = "22222222-2222-4222-8222-222222222222";
const P2 = "33333333-3333-4333-8333-333333333333";

const valid = {
  customerId: CUSTOMER,
  deliveryMethod: "delivery",
  notes: "",
  intent: "submit",
  items: [
    { productId: P1, quantity: "30" },
    { productId: P2, quantity: "5" },
  ],
};

describe("quotationSchema", () => {
  it("accepts a valid quotation, converting quantities to numbers and empty notes to null", () => {
    const result = quotationSchema.safeParse(valid);
    expect(result.success).toBe(true);
    if (result.success) {
      expect(result.data.items.map((i) => i.quantity)).toEqual([30, 5]);
      expect(result.data.notes).toBeNull();
    }
  });

  it("requires at least one line", () => {
    const result = quotationSchema.safeParse({ ...valid, items: [] });
    expect(result.success).toBe(false);
    if (!result.success) {
      expect(fieldErrorsFromIssues(result.error).items).toContain("Add at least one product.");
    }
  });

  it("rejects duplicate products", () => {
    const items = [
      { productId: P1, quantity: "1" },
      { productId: P1, quantity: "2" },
    ];
    expect(quotationSchema.safeParse({ ...valid, items }).success).toBe(false);
  });

  it.each(["0", "-1", "1.5", "abc", "", "100001"])("rejects quantity %j", (quantity) => {
    const items = [{ productId: P1, quantity }];
    expect(quotationSchema.safeParse({ ...valid, items }).success).toBe(false);
  });

  it("rejects an unknown delivery method, bad ids and unknown intent", () => {
    expect(quotationSchema.safeParse({ ...valid, deliveryMethod: "drone" }).success).toBe(false);
    expect(quotationSchema.safeParse({ ...valid, customerId: "x" }).success).toBe(false);
    expect(quotationSchema.safeParse({ ...valid, intent: "approve" }).success).toBe(false);
  });

  it("reports per-line errors by path", () => {
    const result = quotationSchema.safeParse({
      ...valid,
      items: [{ productId: P1, quantity: "abc" }],
    });
    expect(result.success).toBe(false);
    if (!result.success) {
      expect(Object.keys(fieldErrorsFromIssues(result.error))).toContain("items.0.quantity");
    }
  });
});

describe("decisionSchema", () => {
  it("accepts an approval with or without a comment", () => {
    expect(decisionSchema.safeParse({ decision: "approve" }).success).toBe(true);
    const withComment = decisionSchema.safeParse({ decision: "approve", comment: " Looks good " });
    expect(withComment.success && withComment.data.comment).toBe("Looks good");
  });

  it("requires a reason to reject", () => {
    expect(decisionSchema.safeParse({ decision: "reject" }).success).toBe(false);
    expect(decisionSchema.safeParse({ decision: "reject", comment: "   " }).success).toBe(false);
    const ok = decisionSchema.safeParse({ decision: "reject", comment: "Price too low" });
    expect(ok.success).toBe(true);
  });

  it("rejects unknown decisions and overlong comments", () => {
    expect(decisionSchema.safeParse({ decision: "maybe" }).success).toBe(false);
    expect(
      decisionSchema.safeParse({ decision: "approve", comment: "x".repeat(501) }).success,
    ).toBe(false);
  });
});

describe("customerResponseSchema", () => {
  it("accepts accept/reject with an optional comment", () => {
    expect(customerResponseSchema.safeParse({ response: "accept" }).success).toBe(true);
    const rejected = customerResponseSchema.safeParse({
      response: "reject",
      comment: " Too late ",
    });
    expect(rejected.success && rejected.data.comment).toBe("Too late");
  });

  it("turns an empty comment into null", () => {
    const result = customerResponseSchema.safeParse({ response: "accept", comment: "  " });
    expect(result.success && result.data.comment).toBeNull();
  });

  it("rejects unknown responses and overlong comments", () => {
    expect(customerResponseSchema.safeParse({ response: "approve" }).success).toBe(false);
    expect(customerResponseSchema.safeParse({}).success).toBe(false);
    expect(
      customerResponseSchema.safeParse({ response: "accept", comment: "x".repeat(501) }).success,
    ).toBe(false);
  });
});

describe("quotationFormToRaw", () => {
  it("pairs repeated productId/quantity fields in order", () => {
    const formData = new FormData();
    formData.append("customerId", CUSTOMER);
    formData.append("deliveryMethod", "collection");
    formData.append("intent", "draft");
    formData.append("productId", P1);
    formData.append("quantity", "3");
    formData.append("productId", P2);
    formData.append("quantity", "9");

    const raw = quotationFormToRaw(formData);
    expect(raw.items).toEqual([
      { productId: P1, quantity: "3" },
      { productId: P2, quantity: "9" },
    ]);
    expect(quotationSchema.safeParse(raw).success).toBe(true);
  });
});
