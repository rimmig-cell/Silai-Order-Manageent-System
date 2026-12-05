import { loadEvidence } from "@/features/payments/files";
import { paymentIdSchema } from "@/features/payments/schemas";
import { getSession } from "@/server/auth/session";

const NOT_FOUND = () => new Response("Not found", { status: 404 });

/**
 * Downloads an uploaded evidence file.
 * Allowed: the customer who uploaded it and the Manager of the deal's sales user. Everyone else
 * gets 404.
 */
export async function GET(
  _request: Request,
  context: { params: Promise<{ paymentId: string; evidenceId: string }> },
) {
  const user = await getSession();
  if (!user) return new Response("Unauthorized", { status: 401 });

  const { paymentId, evidenceId } = await context.params;
  if (
    !paymentIdSchema.safeParse(paymentId).success ||
    !paymentIdSchema.safeParse(evidenceId).success
  ) {
    return NOT_FOUND();
  }

  const file = await loadEvidence(paymentId, evidenceId);
  if (!file) return NOT_FOUND();

  const allowed =
    (user.role === "manager" && user.id === file.managerId) ||
    (user.role === "customer" && user.customerId === file.customerId);
  if (!allowed) return NOT_FOUND();

  return new Response(new Uint8Array(file.data), {
    headers: {
      "Content-Type": file.contentType,
      // Stored name is already sanitised (letters, digits, spaces, dashes, brackets).
      "Content-Disposition": `inline; filename="${file.filename}"`,
      "Cache-Control": "private, no-store",
      "X-Content-Type-Options": "nosniff",
    },
  });
}
