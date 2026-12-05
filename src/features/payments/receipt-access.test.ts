import { describe, expect, it } from "vitest";

import { canDownloadReceipt } from "@/features/payments/receipt-access";

const receipt = { customerId: "c1", quotationOwnerId: "sales-1", managerId: "m" };

describe("canDownloadReceipt", () => {
  it.each([
    [{ id: "m", role: "manager" as const }, true],
    [{ id: "other-manager", role: "manager" as const }, false],
    [{ id: "a", role: "admin" as const }, true],
    [{ id: "p", role: "customer" as const, customerId: "c1" }, true],
    [{ id: "p", role: "customer" as const, customerId: "c2" }, false],
    [{ id: "sales-1", role: "user" as const }, true],
    [{ id: "sales-2", role: "user" as const }, false],
  ])("%j -> %s", (user, allowed) => {
    expect(canDownloadReceipt(user, receipt)).toBe(allowed);
  });
});
