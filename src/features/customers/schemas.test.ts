import { describe, expect, it } from "vitest";

import { customerSchema } from "@/features/customers/schemas";

const valid = {
  customerType: "contracted_farmer",
  name: "Al Wathba Farms",
  phone: "+971 50 123 4567",
  emirate: "Abu Dhabi",
};

describe("customerSchema", () => {
  it("accepts a minimal valid customer and nulls empty optionals", () => {
    const result = customerSchema.safeParse({ ...valid, email: "", farmName: "", farmSizeHa: "" });
    expect(result.success).toBe(true);
    if (result.success) {
      expect(result.data.email).toBeNull();
      expect(result.data.farmName).toBeNull();
      expect(result.data.farmSizeHa).toBeNull();
    }
  });

  it("lower-cases and validates email", () => {
    const ok = customerSchema.safeParse({ ...valid, email: " Farm@Example.COM " });
    expect(ok.success && ok.data.email).toBe("farm@example.com");
    expect(customerSchema.safeParse({ ...valid, email: "not-an-email" }).success).toBe(false);
  });

  it("rejects bad phone numbers, unknown emirates and bad farm sizes", () => {
    expect(customerSchema.safeParse({ ...valid, phone: "abc" }).success).toBe(false);
    expect(customerSchema.safeParse({ ...valid, phone: "12" }).success).toBe(false);
    expect(customerSchema.safeParse({ ...valid, emirate: "Atlantis" }).success).toBe(false);
    expect(customerSchema.safeParse({ ...valid, farmSizeHa: "-3" }).success).toBe(false);
  });

  it("requires a name and customer type", () => {
    expect(customerSchema.safeParse({ ...valid, name: "A" }).success).toBe(false);
    expect(customerSchema.safeParse({ ...valid, customerType: "" }).success).toBe(false);
  });
});
