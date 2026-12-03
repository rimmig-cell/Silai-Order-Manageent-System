import { describe, expect, it } from "vitest";
import { z } from "zod";

import { canTransition } from "@/features/leads/constants";
import { leadSchema, stageChangeSchema } from "@/features/leads/schemas";

const valid = {
  source: "referral",
  customerType: "contracted_farmer",
  name: "Madinat Zayed Farms",
  contactPerson: "Khalid Al Mazrouei",
  phone: "+971 50 765 4321",
  email: " Khalid@Example.FARM ",
  farmName: "",
  emirate: "Abu Dhabi",
  location: "",
  farmSizeHa: "12.5",
  crops: "Dates",
  notes: "",
};

function errorsFor(overrides: Record<string, unknown>) {
  const result = leadSchema.safeParse({ ...valid, ...overrides });
  return result.success ? {} : z.flattenError(result.error).fieldErrors;
}

describe("leadSchema", () => {
  it("accepts a complete lead and tidies the values", () => {
    const parsed = leadSchema.parse(valid);
    expect(parsed.email).toBe("khalid@example.farm");
    expect(parsed.farmName).toBeNull();
    expect(parsed.notes).toBeNull();
  });

  it("requires source, type, name, contact person, phone and emirate", () => {
    const errors = errorsFor({
      source: "",
      customerType: "",
      name: "",
      contactPerson: "",
      phone: "",
      emirate: "",
    });
    expect(Object.keys(errors).sort()).toEqual([
      "contactPerson",
      "customerType",
      "emirate",
      "name",
      "phone",
      "source",
    ]);
  });

  it("rejects names without letters", () => {
    expect(errorsFor({ name: "12345" })).toHaveProperty("name");
    expect(errorsFor({ contactPerson: "---" })).toHaveProperty("contactPerson");
  });

  it.each(["abc", "123", "0000000000", "11111111", "+971 50 765 43x1"])(
    "rejects the phone number %s",
    (phone) => {
      expect(errorsFor({ phone })).toHaveProperty("phone");
    },
  );

  it("rejects a bad email, farm size and over-long notes", () => {
    expect(errorsFor({ email: "not-an-email" })).toHaveProperty("email");
    expect(errorsFor({ farmSizeHa: "-3" })).toHaveProperty("farmSizeHa");
    expect(errorsFor({ notes: "x".repeat(1001) })).toHaveProperty("notes");
  });
});

describe("stageChangeSchema", () => {
  it("needs a reason to disqualify", () => {
    expect(stageChangeSchema.safeParse({ to: "disqualified", note: "" }).success).toBe(false);
    expect(stageChangeSchema.safeParse({ to: "disqualified", note: "no" }).success).toBe(false);
    expect(
      stageChangeSchema.safeParse({ to: "disqualified", note: "No budget this season" }).success,
    ).toBe(true);
  });

  it("allows other moves without a note", () => {
    expect(stageChangeSchema.safeParse({ to: "in_progress" }).success).toBe(true);
    expect(stageChangeSchema.safeParse({ to: "qualified", note: "" }).success).toBe(true);
  });

  it("never allows moving back to new", () => {
    expect(stageChangeSchema.safeParse({ to: "new" }).success).toBe(false);
  });
});

describe("canTransition", () => {
  it("follows the path new -> in progress -> qualified or disqualified", () => {
    expect(canTransition("new", "in_progress")).toBe(true);
    expect(canTransition("in_progress", "qualified")).toBe(true);
    expect(canTransition("in_progress", "disqualified")).toBe(true);
  });

  it("does not allow skipping or reopening", () => {
    expect(canTransition("new", "qualified")).toBe(false);
    expect(canTransition("new", "disqualified")).toBe(false);
    expect(canTransition("qualified", "in_progress")).toBe(false);
    expect(canTransition("disqualified", "in_progress")).toBe(false);
  });
});
