"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";

import { contactSchema } from "@/features/customers/contacts";
import { idSchema } from "@/features/customers/schemas";
import { normalizePhone } from "@/lib/phone";
import { requireRole } from "@/server/auth/session";
import { query } from "@/server/db/client";
import { formValues, type ActionState } from "@/types/action-state";

const DUPLICATE = "This phone number is already a contact for this customer.";

/** User: adds a contact person to an active customer. */
export async function addContactAction(
  customerId: string,
  _prev: ActionState,
  formData: FormData,
): Promise<ActionState> {
  const user = await requireRole("user");
  const values = formValues(formData);

  if (!idSchema.safeParse(customerId).success) {
    return { status: "error", message: "Customer not found.", values };
  }
  const parsed = contactSchema.safeParse(Object.fromEntries(formData));
  if (!parsed.success) {
    return { status: "error", fieldErrors: z.flattenError(parsed.error).fieldErrors, values };
  }
  const contact = parsed.data;
  const digits = normalizePhone(contact.phone);

  try {
    const customer = await query<{ phone: string }>(
      `SELECT c.phone FROM customers c JOIN customer_owners o ON o.customer_id = c.id
        WHERE c.id = $1 AND c.is_active AND o.user_id = $2`,
      [customerId, user.id],
    );
    const main = customer.rows[0];
    if (!main) return { status: "error", message: "Customer not found.", values };
    if (normalizePhone(main.phone) === digits) {
      return {
        status: "error",
        fieldErrors: { phone: ["This is already the main contact's number."] },
        values,
      };
    }

    const inserted = await query(
      `INSERT INTO customer_contacts
         (customer_id, name, role, phone, phone_normalized, email, language, created_by)
       VALUES ($1, $2, $3, $4, $5, $6, $7, $8)
       ON CONFLICT (customer_id, phone_normalized) DO NOTHING`,
      [
        customerId,
        contact.name,
        contact.role,
        contact.phone,
        digits,
        contact.email,
        contact.language,
        user.id,
      ],
    );
    if (inserted.rowCount === 0) {
      return { status: "error", fieldErrors: { phone: [DUPLICATE] }, values };
    }
  } catch (error) {
    console.error("addContact failed:", error instanceof Error ? error.message : error);
    return {
      status: "error",
      message: "The contact could not be saved. Please try again.",
      values,
    };
  }

  revalidatePath(`/user/customers/${customerId}`);
  return { status: "saved" };
}
