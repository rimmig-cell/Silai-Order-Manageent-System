"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { z } from "zod";

import { isActiveSalesUser } from "@/features/customers/ownership";
import { customerSchema, idSchema, setActiveSchema } from "@/features/customers/schemas";
import { requireRole } from "@/server/auth/session";
import { query } from "@/server/db/client";
import { formValues, type ActionState } from "@/types/action-state";

const GENERIC_ERROR = "Something went wrong saving the customer. Please try again.";

/** The sales user the customer is assigned to, or null if the choice is missing or invalid. */
async function chosenOwner(formData: FormData): Promise<string | null> {
  const parsed = idSchema.safeParse(formData.get("ownerId"));
  return parsed.success && (await isActiveSalesUser(parsed.data)) ? parsed.data : null;
}

const OWNER_ERROR = { ownerId: ["Choose the sales user this customer belongs to."] };

const ASSIGN_OWNER = `INSERT INTO customer_owners (customer_id, user_id) VALUES ($1, $2)
  ON CONFLICT (customer_id) DO UPDATE SET user_id = EXCLUDED.user_id, assigned_at = now()`;

export async function createCustomerAction(
  _prev: ActionState,
  formData: FormData,
): Promise<ActionState> {
  await requireRole("admin");

  const parsed = customerSchema.safeParse(Object.fromEntries(formData));
  if (!parsed.success) {
    return {
      status: "error",
      fieldErrors: z.flattenError(parsed.error).fieldErrors,
      values: formValues(formData),
    };
  }
  const c = parsed.data;

  try {
    const ownerId = await chosenOwner(formData);
    if (!ownerId)
      return { status: "error", fieldErrors: OWNER_ERROR, values: formValues(formData) };
    const created = await query<{ id: string }>(
      `INSERT INTO customers
         (customer_type, name, contact_person, phone, email, farm_name, emirate, location, farm_size_ha, crops)
       VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10) RETURNING id`,
      [
        c.customerType,
        c.name,
        c.contactPerson,
        c.phone,
        c.email,
        c.farmName,
        c.emirate,
        c.location,
        c.farmSizeHa,
        c.crops,
      ],
    );
    await query(ASSIGN_OWNER, [created.rows[0]?.id, ownerId]);
  } catch (error) {
    console.error("createCustomer failed:", error instanceof Error ? error.message : error);
    return { status: "error", message: GENERIC_ERROR, values: formValues(formData) };
  }

  revalidatePath("/admin/customers");
  redirect("/admin/customers");
}

export async function updateCustomerAction(
  id: string,
  _prev: ActionState,
  formData: FormData,
): Promise<ActionState> {
  await requireRole("admin");

  if (!idSchema.safeParse(id).success) return { status: "error", message: "Customer not found." };
  const parsed = customerSchema.safeParse(Object.fromEntries(formData));
  if (!parsed.success) {
    return {
      status: "error",
      fieldErrors: z.flattenError(parsed.error).fieldErrors,
      values: formValues(formData),
    };
  }
  const c = parsed.data;

  try {
    const ownerId = await chosenOwner(formData);
    if (!ownerId)
      return { status: "error", fieldErrors: OWNER_ERROR, values: formValues(formData) };
    const result = await query(
      `UPDATE customers SET
         customer_type = $2, name = $3, contact_person = $4, phone = $5, email = $6,
         farm_name = $7, emirate = $8, location = $9, farm_size_ha = $10, crops = $11,
         updated_at = now()
       WHERE id = $1`,
      [
        id,
        c.customerType,
        c.name,
        c.contactPerson,
        c.phone,
        c.email,
        c.farmName,
        c.emirate,
        c.location,
        c.farmSizeHa,
        c.crops,
      ],
    );
    if (result.rowCount === 0) return { status: "error", message: "Customer not found." };
    await query(ASSIGN_OWNER, [id, ownerId]);
  } catch (error) {
    console.error("updateCustomer failed:", error instanceof Error ? error.message : error);
    return { status: "error", message: GENERIC_ERROR, values: formValues(formData) };
  }

  revalidatePath("/admin/customers");
  redirect("/admin/customers");
}

/** Activate / deactivate (customers are never deleted so past quotations stay intact). */
export async function setCustomerActiveAction(formData: FormData): Promise<void> {
  await requireRole("admin");

  const parsed = setActiveSchema.safeParse(Object.fromEntries(formData));
  if (!parsed.success) return;

  try {
    await query("UPDATE customers SET is_active = $2, updated_at = now() WHERE id = $1", [
      parsed.data.id,
      parsed.data.active,
    ]);
  } catch (error) {
    console.error("setCustomerActive failed:", error instanceof Error ? error.message : error);
    return;
  }
  revalidatePath("/admin/customers");
}
