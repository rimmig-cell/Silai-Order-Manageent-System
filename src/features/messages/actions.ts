"use server";

import { customerIdSchema, messageBodySchema } from "@/features/messages/schemas";
import { MESSAGE_SELECT, toChatMessage, type MessageRow } from "@/features/messages/load";
import type { SendMessageResult } from "@/features/messages/types";
import { requireRole, type SessionUser } from "@/server/auth/session";
import { query } from "@/server/db/client";

const GENERIC_ERROR = "Your message could not be sent. Please try again.";

async function insertMessage(
  customerId: string,
  sender: SessionUser,
  role: "user" | "customer",
  body: string,
): Promise<SendMessageResult> {
  try {
    const result = await query<MessageRow>(
      `INSERT INTO customer_messages (customer_id, sender_user_id, sender_role, sender_name, body)
       VALUES ($1, $2, $3, $4, $5)
       RETURNING ${MESSAGE_SELECT}`,
      [customerId, sender.id, role, sender.fullName, body],
    );
    const row = result.rows[0];
    if (!row) return { ok: false, error: GENERIC_ERROR };
    return { ok: true, message: toChatMessage(row) };
  } catch (error) {
    console.error("send message failed:", error instanceof Error ? error.message : error);
    return { ok: false, error: GENERIC_ERROR };
  }
}

/** Sales user: send a message to one active customer. */
export async function sendMessageToCustomerAction(
  customerId: string,
  body: string,
): Promise<SendMessageResult> {
  const user = await requireRole("user");

  if (!customerIdSchema.safeParse(customerId).success) {
    return { ok: false, error: "Customer not found." };
  }
  const parsed = messageBodySchema.safeParse(body);
  if (!parsed.success) {
    return { ok: false, error: parsed.error.issues[0]?.message ?? "Type a message first." };
  }

  const customer = await query("SELECT 1 FROM customers WHERE id = $1 AND is_active", [customerId]);
  if (customer.rowCount === 0) return { ok: false, error: "Customer not found." };

  return insertMessage(customerId, user, "user", parsed.data);
}

/** Customer: reply in their own thread. The customer id always comes from the session. */
export async function sendCustomerMessageAction(body: string): Promise<SendMessageResult> {
  const user = await requireRole("customer");
  if (!user.customerId) return { ok: false, error: GENERIC_ERROR };

  const parsed = messageBodySchema.safeParse(body);
  if (!parsed.success) {
    return { ok: false, error: parsed.error.issues[0]?.message ?? "Type a message first." };
  }

  return insertMessage(user.customerId, user, "customer", parsed.data);
}
