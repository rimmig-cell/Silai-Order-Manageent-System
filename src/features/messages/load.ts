import "server-only";

import type { ChatMessage } from "@/features/messages/types";
import { query } from "@/server/db/client";

export type MessageRow = {
  id: string;
  sender_role: string;
  sender_name: string;
  body: string;
  at: string;
};

export const MESSAGE_SELECT = `id, sender_role, sender_name, body,
  to_char(created_at AT TIME ZONE 'Asia/Dubai', 'YYYY-MM-DD HH24:MI') AS at`;

export function toChatMessage(row: MessageRow): ChatMessage {
  return {
    id: row.id,
    from: row.sender_role === "customer" ? "customer" : "staff",
    senderName: row.sender_name,
    body: row.body,
    at: row.at,
  };
}

/**
 * The most recent messages of one customer's thread, oldest first.
 * Callers MUST have checked the session: a customer may only ask for their own customer id,
 * a sales user for any active customer.
 */
export async function loadMessages(customerId: string, limit = 200): Promise<ChatMessage[]> {
  const result = await query<MessageRow>(
    `SELECT * FROM (
       SELECT ${MESSAGE_SELECT}, created_at AS sort_at
         FROM customer_messages
        WHERE customer_id = $1
        ORDER BY created_at DESC, id DESC
        LIMIT $2
     ) latest
     ORDER BY sort_at, id`,
    [customerId, limit],
  );
  return result.rows.map(toChatMessage);
}
