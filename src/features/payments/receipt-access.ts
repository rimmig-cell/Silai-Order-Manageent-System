import type { Role } from "@/features/auth/constants";

/**
 * Who may download a verified payment's receipt: the Admin, the customer who paid, the sales user
 * who created the deal behind the order, and that user's manager. Nobody else.
 */
export function canDownloadReceipt(
  user: { id: string; role: Role; customerId?: string | null },
  receipt: { customerId: string; quotationOwnerId: string; managerId: string | null },
): boolean {
  if (user.role === "admin") return true;
  if (user.role === "manager") return user.id === receipt.managerId;
  if (user.role === "customer") return user.customerId === receipt.customerId;
  return user.role === "user" && user.id === receipt.quotationOwnerId;
}
