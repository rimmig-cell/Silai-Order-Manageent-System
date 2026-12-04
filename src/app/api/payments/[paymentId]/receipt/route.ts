import { loadReceipt } from "@/features/payments/files";
import { canDownloadReceipt } from "@/features/payments/receipt-access";
import { paymentIdSchema } from "@/features/payments/schemas";
import { getSession } from "@/server/auth/session";

const NOT_FOUND = () => new Response("Not found", { status: 404 });

/**
 * Downloads the PDF receipt of a VERIFIED payment.
 * Allowed: see `canDownloadReceipt`. Everyone else gets 404.
 */
export async function GET(_request: Request, context: { params: Promise<{ paymentId: string }> }) {
  const user = await getSession();
  if (!user) return new Response("Unauthorized", { status: 401 });

  const { paymentId } = await context.params;
  if (!paymentIdSchema.safeParse(paymentId).success) return NOT_FOUND();

  const receipt = await loadReceipt(paymentId);
  if (!receipt) return NOT_FOUND();

  if (!canDownloadReceipt(user, receipt)) return NOT_FOUND();

  return new Response(receipt.bytes.slice().buffer, {
    headers: {
      "Content-Type": "application/pdf",
      "Content-Disposition": `attachment; filename="${receipt.filename}"`,
      "Cache-Control": "private, no-store",
      "X-Content-Type-Options": "nosniff",
    },
  });
}
