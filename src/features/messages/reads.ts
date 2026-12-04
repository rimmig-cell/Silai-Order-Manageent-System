import "server-only";

import { query } from "@/server/db/client";

/**
 * Records that one side has the chat open now, so the other side's ticks turn blue.
 * Callers MUST have checked the session, exactly as for reading the thread.
 */
export async function markChatRead(customerId: string, side: "staff" | "customer"): Promise<void> {
  await query(
    `INSERT INTO chat_reads (customer_id, side) VALUES ($1, $2)
     ON CONFLICT (customer_id, side) DO UPDATE SET read_at = now()`,
    [customerId, side],
  );
}
