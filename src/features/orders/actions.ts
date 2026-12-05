"use server";

import { orderInTeam } from "@/server/auth/team";
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";

import { orderDecisionSchema, orderIdSchema } from "@/features/orders/schemas";
import { fieldErrorsFromIssues } from "@/lib/zod";
import { requireRole } from "@/server/auth/session";
import { query, withTransaction } from "@/server/db/client";
import { addOrderEvent } from "@/server/orders/create-sales-order";
import type { ActionState } from "@/types/action-state";

const GENERIC_ERROR = "Something went wrong saving your decision. Please try again.";

/**
 * Manager: approve or reject a sales order. The UPDATE only succeeds while the order is still
 * 'pending_approval', so an order is decided exactly once even if two managers act together.
 * The decision and its history entry are written in one transaction.
 */
export async function decideOrderAction(
  id: string,
  _prev: ActionState,
  formData: FormData,
): Promise<ActionState> {
  const manager = await requireRole("manager");

  if (!orderIdSchema.safeParse(id).success) return { status: "error", message: "Order not found." };
  const parsed = orderDecisionSchema.safeParse(Object.fromEntries(formData));
  if (!parsed.success) {
    return { status: "error", fieldErrors: fieldErrorsFromIssues(parsed.error) };
  }
  const { decision, comment } = parsed.data;
  const approving = decision === "approve";

  try {
    const done = await withTransaction(async (client) => {
      const result = await client.query<{ id: string }>(
        `UPDATE sales_orders
            SET status = $2, decided_by = $3, decided_at = now(), decision_comment = $4,
                updated_at = now()
          WHERE id = $1 AND status = 'pending_approval'
            AND ${orderInTeam("sales_orders.id", 3)}
          RETURNING id`,
        [id, approving ? "approved" : "rejected", manager.id, comment],
      );
      if (!result.rows[0]) return false;
      await addOrderEvent(
        client,
        id,
        approving ? "approved" : "rejected",
        { id: manager.id, name: manager.fullName, role: "manager" },
        comment,
      );
      return true;
    });

    if (!done) {
      const current = await query<{ status: string }>(
        `SELECT status FROM sales_orders
          WHERE id = $1 AND status <> 'draft' AND ${orderInTeam("sales_orders.id", 2)}`,
        [id, manager.id],
      );
      return {
        status: "error",
        message: current.rows[0] ? "This order has already been decided." : "Order not found.",
      };
    }
  } catch (error) {
    console.error("decideOrder failed:", error instanceof Error ? error.message : error);
    return { status: "error", message: GENERIC_ERROR };
  }

  revalidatePath("/manager/orders");
  revalidatePath(`/manager/orders/${id}`);
  redirect(`/manager/orders/${id}`);
}
