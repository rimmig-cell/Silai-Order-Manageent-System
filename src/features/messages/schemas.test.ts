import { describe, expect, it } from "vitest";

import { MAX_MESSAGE_LENGTH } from "@/features/messages/constants";
import { customerIdSchema, messageBodySchema } from "@/features/messages/schemas";

describe("messageBodySchema", () => {
  it("trims the message", () => {
    expect(messageBodySchema.parse("  Hello  ")).toBe("Hello");
  });

  it("rejects empty and whitespace-only messages", () => {
    expect(messageBodySchema.safeParse("").success).toBe(false);
    expect(messageBodySchema.safeParse("   \n ").success).toBe(false);
  });

  it("accepts the maximum length and rejects one more", () => {
    expect(messageBodySchema.safeParse("a".repeat(MAX_MESSAGE_LENGTH)).success).toBe(true);
    expect(messageBodySchema.safeParse("a".repeat(MAX_MESSAGE_LENGTH + 1)).success).toBe(false);
  });

  it("rejects non-strings", () => {
    expect(messageBodySchema.safeParse(42).success).toBe(false);
    expect(messageBodySchema.safeParse(null).success).toBe(false);
  });
});

describe("customerIdSchema", () => {
  it("accepts a uuid and rejects anything else", () => {
    expect(customerIdSchema.safeParse("3f2b8a52-6f0e-4d49-9a57-0a3f2b8a5266").success).toBe(true);
    expect(customerIdSchema.safeParse("not-an-id").success).toBe(false);
  });
});
