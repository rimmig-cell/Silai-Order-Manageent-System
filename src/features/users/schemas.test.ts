import { describe, expect, it } from "vitest";

import { newUserSchema } from "@/features/users/schemas";

const valid = {
  fullName: "Aisha Khan",
  email: " Aisha@Example.com ",
  phone: "050 123 4567",
  jobTitle: "",
  managerId: "3f1c2b4a-1d2e-4f3a-9b8c-7d6e5f4a3b2c",
  password: "Seedling9",
  confirmPassword: "Seedling9",
};

describe("newUserSchema", () => {
  it("accepts a complete user and tidies the email", () => {
    expect(newUserSchema.parse(valid)).toMatchObject({
      email: "aisha@example.com",
      jobTitle: null,
    });
  });

  it.each([
    [{ fullName: "A" }, "fullName"],
    [{ email: "nope" }, "email"],
    [{ phone: "abc" }, "phone"],
    [{ managerId: "" }, "managerId"],
    [{ password: "short1", confirmPassword: "short1" }, "password"],
    [{ password: "lettersonly", confirmPassword: "lettersonly" }, "password"],
    [{ confirmPassword: "Different9" }, "confirmPassword"],
  ])("rejects %j", (change, field) => {
    const result = newUserSchema.safeParse({ ...valid, ...change });
    expect(result.success).toBe(false);
    expect(result.error?.issues[0]?.path).toEqual([field]);
  });
});
