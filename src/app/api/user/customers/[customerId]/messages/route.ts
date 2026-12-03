import { loadMessages } from "@/features/messages/load";
import { customerIdSchema } from "@/features/messages/schemas";
import { getSession } from "@/server/auth/session";
import { query } from "@/server/db/client";

const NO_STORE = { "Cache-Control": "no-store" } as const;

/**
 * Live-update endpoint for the sales user's customer chat. Sales users only; customers and
 * signed-out visitors get 401, unknown or inactive customers get 404.
 */
export async function GET(_request: Request, context: { params: Promise<{ customerId: string }> }) {
  const user = await getSession();
  if (!user || user.role !== "user") {
    return Response.json({ error: "Unauthorized" }, { status: 401, headers: NO_STORE });
  }

  const { customerId } = await context.params;
  if (!customerIdSchema.safeParse(customerId).success) {
    return Response.json({ error: "Not found" }, { status: 404, headers: NO_STORE });
  }

  try {
    const customer = await query("SELECT 1 FROM customers WHERE id = $1 AND is_active", [
      customerId,
    ]);
    if (customer.rowCount === 0) {
      return Response.json({ error: "Not found" }, { status: 404, headers: NO_STORE });
    }
    return Response.json({ messages: await loadMessages(customerId) }, { headers: NO_STORE });
  } catch (error) {
    console.error("user chat refresh failed:", error instanceof Error ? error.message : error);
    return Response.json({ error: "Unavailable" }, { status: 500, headers: NO_STORE });
  }
}
