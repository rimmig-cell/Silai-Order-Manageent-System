import "server-only";

import { connection } from "next/server";

import { loadMessages } from "@/features/messages/load";
import { customerIdSchema } from "@/features/messages/schemas";
import type { ChatMessage } from "@/features/messages/types";
import { requireRole } from "@/server/auth/session";

/** User: the whole thread with one customer (empty for malformed ids). */
export async function getThreadForUser(customerId: string): Promise<ChatMessage[]> {
  await requireRole("user");
  await connection();
  if (!customerIdSchema.safeParse(customerId).success) return [];
  return loadMessages(customerId);
}
