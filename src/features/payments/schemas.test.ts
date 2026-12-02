import { describe, expect, it } from "vitest";

import {
  cardPaymentSchema,
  methodParamSchema,
  offlinePaymentSchema,
  paymentDecisionSchema,
} from "@/features/payments/schemas";

const TODAY = "2026-12-02";
const schema = offlinePaymentSchema(TODAY);

describe("cardPaymentSchema", () => {
  it("accepts only the three test scenarios", () => {
    for (const outcome of ["succeeded", "declined", "insufficient_funds"]) {
      expect(cardPaymentSchema.safeParse({ outcome }).success).toBe(true);
    }
    expect(cardPaymentSchema.safeParse({ outcome: "approved" }).success).toBe(false);
    expect(cardPaymentSchema.safeParse({}).success).toBe(false);
  });

  it("ignores any extra fields, so card data can never be read from the form", () => {
    const parsed = cardPaymentSchema.safeParse({
      outcome: "succeeded",
      cardNumber: "4242 4242 4242 4242",
      cvc: "123",
    });
    expect(parsed.success && Object.keys(parsed.data)).toEqual(["outcome"]);
  });
});

describe("offlinePaymentSchema", () => {
  it("accepts a bank transfer with a reference and drops any cheque date", () => {
    const result = schema.safeParse({
      method: "bank_transfer",
      reference: " TRX-001 ",
      chequeDate: "2026-12-25",
    });
    expect(result.success && result.data).toMatchObject({
      method: "bank_transfer",
      reference: "TRX-001",
      chequeDate: null,
    });
  });

  it("requires a reference of 3 to 60 characters", () => {
    expect(schema.safeParse({ method: "bank_transfer", reference: "ab" }).success).toBe(false);
    expect(schema.safeParse({ method: "bank_transfer", reference: "x".repeat(61) }).success).toBe(
      false,
    );
  });

  it("accepts a cheque dated today or in the past, not in the future", () => {
    expect(
      schema.safeParse({ method: "cheque", reference: "000123", chequeDate: TODAY }).success,
    ).toBe(true);
    expect(
      schema.safeParse({ method: "cheque", reference: "000123", chequeDate: "2026-11-20" }).success,
    ).toBe(true);
    const future = schema.safeParse({
      method: "cheque",
      reference: "000123",
      chequeDate: "2026-12-03",
    });
    expect(future.success).toBe(false);
  });

  it("rejects a cheque more than six months old", () => {
    expect(
      schema.safeParse({ method: "cheque", reference: "000123", chequeDate: "2026-05-01" }).success,
    ).toBe(false);
  });

  it("requires a post-dated cheque to be dated after today and within a year", () => {
    expect(
      schema.safeParse({ method: "pdc", reference: "000456", chequeDate: "2026-12-30" }).success,
    ).toBe(true);
    expect(
      schema.safeParse({ method: "pdc", reference: "000456", chequeDate: TODAY }).success,
    ).toBe(false);
    expect(
      schema.safeParse({ method: "pdc", reference: "000456", chequeDate: "2026-11-01" }).success,
    ).toBe(false);
    expect(
      schema.safeParse({ method: "pdc", reference: "000456", chequeDate: "2028-01-01" }).success,
    ).toBe(false);
  });

  it("requires a date for cheques and PDCs, and a valid date format", () => {
    expect(schema.safeParse({ method: "cheque", reference: "000123" }).success).toBe(false);
    expect(schema.safeParse({ method: "pdc", reference: "000456", chequeDate: "" }).success).toBe(
      false,
    );
    expect(
      schema.safeParse({ method: "pdc", reference: "000456", chequeDate: "30/12/2026" }).success,
    ).toBe(false);
  });

  it("does not accept the card method (it has its own simulated flow)", () => {
    expect(schema.safeParse({ method: "card", reference: "abc" }).success).toBe(false);
  });
});

describe("paymentDecisionSchema", () => {
  it("accepts verify with or without a comment", () => {
    expect(paymentDecisionSchema.safeParse({ decision: "verify" }).success).toBe(true);
    expect(
      paymentDecisionSchema.safeParse({ decision: "verify", comment: "Matches the slip" }).success,
    ).toBe(true);
  });

  it("requires a reason to reject", () => {
    expect(paymentDecisionSchema.safeParse({ decision: "reject" }).success).toBe(false);
    expect(paymentDecisionSchema.safeParse({ decision: "reject", comment: "  " }).success).toBe(
      false,
    );
    expect(
      paymentDecisionSchema.safeParse({ decision: "reject", comment: "Amount does not match" })
        .success,
    ).toBe(true);
  });

  it("rejects unknown decisions", () => {
    expect(paymentDecisionSchema.safeParse({ decision: "approve" }).success).toBe(false);
  });
});

describe("methodParamSchema", () => {
  it("knows the four payment methods", () => {
    for (const method of ["card", "bank_transfer", "cheque", "pdc"]) {
      expect(methodParamSchema.safeParse(method).success).toBe(true);
    }
    expect(methodParamSchema.safeParse("paypal").success).toBe(false);
  });
});
