import type { Role } from "@/features/auth/constants";

/**
 * Who may download a verified payment's receipt: the Manager, Admin, the customer who paid, and
 * the sales user who prepared the quotation behind the order. Nobody else.
 */
export function canDownloadReceipt(
  user: { id: string; role: Role; customerId?: string | null },
  receipt: { customerId: string; quotationOwnerId: string },
): boolean {
  if (user.role === "manager" || user.role === "admin") return true;
  if (user.role === "customer") return user.customerId === receipt.customerId;
  return user.role === "user" && user.id === receipt.quotationOwnerId;
}
