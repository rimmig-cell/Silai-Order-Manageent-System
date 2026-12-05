import { describe, expect, it } from "vitest";

import {
  editUserSchema,
  newUserSchema,
  passwordSchema,
  supervisorRole,
} from "@/features/users/schemas";

const valid = {
  fullName: "Aisha Khan",
  email: " Aisha@Example.com ",
  phone: "050 123 4567",
  jobTitle: "",
  role: "user",
  managerId: "3f1c2b4a-1d2e-4f3a-9b8c-7d6e5f4a3b2c",
  isActive: "on",
  password: "Seedling9",
  confirmPassword: "Seedling9",
};

describe("newUserSchema", () => {
  it("accepts a complete user and tidies the email", () => {
    expect(newUserSchema.parse(valid)).toMatchObject({
      email: "aisha@example.com",
      jobTitle: null,
      isActive: true,
    });
  });

  it("treats an unticked Active box as inactive", () => {
    expect(editUserSchema.parse({ ...valid, isActive: undefined }).isActive).toBe(false);
  });

  it.each([
    [{ fullName: "A" }, "fullName"],
    [{ email: "nope" }, "email"],
    [{ phone: "abc" }, "phone"],
    [{ role: "admin" }, "role"],
    [{ role: "customer" }, "role"],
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

describe("passwords and reporting lines", () => {
  it("needs both new passwords to match", () => {
    expect(passwordSchema.safeParse({ password: "Seedling9", confirmPassword: "x" }).success).toBe(
      false,
    );
  });

  it("puts sales users under managers and managers under the Admin", () => {
    expect([supervisorRole("user"), supervisorRole("manager")]).toEqual(["manager", "admin"]);
  });
});
