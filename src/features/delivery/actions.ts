"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";

import { deliveryMethodSchema } from "@/features/delivery/schemas";
import { requireRole } from "@/server/auth/session";
import { query } from "@/server/db/client";
import { formValues, type ActionState } from "@/types/action-state";

export async function updateDeliveryChargeAction(
  _prev: ActionState,
  formData: FormData,
): Promise<ActionState> {
  await requireRole("admin");

  const parsed = deliveryMethodSchema.safeParse(Object.fromEntries(formData));
  if (!parsed.success) {
    return {
      status: "error",
      fieldErrors: z.flattenError(parsed.error).fieldErrors,
      values: formValues(formData),
    };
  }

  try {
    await query(
      "UPDATE delivery_methods SET charge_fils = $2, updated_at = now() WHERE code = $1",
      [parsed.data.code, parsed.data.charge],
    );
  } catch (error) {
    console.error("updateDeliveryCharge failed:", error instanceof Error ? error.message : error);
    return { status: "error", message: "Could not save the charge. Please try again." };
  }

  revalidatePath("/admin/delivery");
  return { status: "saved" };
}
