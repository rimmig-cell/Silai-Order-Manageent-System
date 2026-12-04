import { markChatRead } from "@/features/messages/reads";
import { loadCustomerChat } from "@/features/quotations/queries";
import { getSession } from "@/server/auth/session";

const NO_STORE = { "Cache-Control": "no-store" } as const;

/**
 * Live-update endpoint for the Customer Portal chat. The chat polls it every few seconds.
 * Returns ONLY the signed-in customer's own approved quotations; anyone else gets 401.
 */
export async function GET() {
  const user = await getSession();
  if (!user || user.role !== "customer" || !user.customerId) {
    return Response.json({ error: "Unauthorized" }, { status: 401, headers: NO_STORE });
  }

  try {
    // The chat only asks while it is on screen, so asking means the customer has seen it.
    await markChatRead(user.customerId, "customer");
    const { quotations, orders, messages } = await loadCustomerChat(user);
    return Response.json({ quotations, orders, messages }, { headers: NO_STORE });
  } catch (error) {
    console.error("customer chat refresh failed:", error instanceof Error ? error.message : error);
    return Response.json({ error: "Unavailable" }, { status: 500, headers: NO_STORE });
  }
}
