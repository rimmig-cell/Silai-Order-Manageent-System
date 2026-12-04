import { describe, expect, it } from "vitest";

import { contactSchema } from "@/features/customers/contacts";

describe("contactSchema", () => {
  it("accepts a name and phone, leaving optional details empty", () => {
    const parsed = contactSchema.parse({
      name: " Aisha ",
      phone: "050 123 4567",
      role: "",
      email: "",
      language: "",
    });
    expect(parsed).toMatchObject({ name: "Aisha", role: null, email: null, language: null });
  });

  it.each([
    [{ name: "A", phone: "050 123 4567" }, "name"],
    [{ name: "Aisha", phone: "abc" }, "phone"],
    [{ name: "Aisha", phone: "050 123 4567", email: "nope" }, "email"],
    [{ name: "Aisha", phone: "050 123 4567", language: "Latin" }, "language"],
  ])("rejects %j", (input, field) => {
    const result = contactSchema.safeParse(input);
    expect(result.success).toBe(false);
    expect(result.error?.issues[0]?.path).toEqual([field]);
  });
});
