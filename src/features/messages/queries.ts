import "server-only";

import { connection } from "next/server";

import { ownsCustomer } from "@/features/customers/ownership";
import { customerIdSchema } from "@/features/messages/schemas";
import type { ChatMessage } from "@/features/messages/types";
import { loadStaffThread } from "@/features/quotations/staff-thread";
import { requireRole } from "@/server/auth/session";

/** User: the thread with one customer, including what the assistant sent (empty for bad ids). */
export async function getThreadForUser(customerId: string): Promise<ChatMessage[]> {
  const user = await requireRole("user");
  await connection();
  if (!customerIdSchema.safeParse(customerId).success) return [];
  if (!(await ownsCustomer(user.id, customerId))) return [];
  return loadStaffThread(user.id, customerId);
}
