"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { z } from "zod";

import { newUserSchema } from "@/features/users/schemas";
import { hashPassword } from "@/server/auth/password";
import { requireRole } from "@/server/auth/session";
import { withTransaction } from "@/server/db/client";
import { formValues, type ActionState } from "@/types/action-state";

const DUPLICATE_EMAIL = "A user with this email already exists.";

/** What was typed, to refill the form after an error. Passwords are never sent back. */
function safeValues(formData: FormData) {
  const values = formValues(formData);
  delete values.password;
  delete values.confirmPassword;
  return values;
}

/** Admin: creates a sales user who reports to the chosen manager. */
export async function createUserAction(
  _prev: ActionState,
  formData: FormData,
): Promise<ActionState> {
  const admin = await requireRole("admin");
  const values = safeValues(formData);

  const parsed = newUserSchema.safeParse(Object.fromEntries(formData));
  if (!parsed.success) {
    return { status: "error", fieldErrors: z.flattenError(parsed.error).fieldErrors, values };
  }
  const user = parsed.data;
  const passwordHash = hashPassword(user.password);

  try {
    const problem = await withTransaction(async (client) => {
      const manager = await client.query(
        "SELECT 1 FROM users WHERE id = $1 AND role = 'manager' AND is_active",
        [user.managerId],
      );
      if (manager.rowCount === 0) return "managerId" as const;

      const inserted = await client.query<{ id: string }>(
        `INSERT INTO users (email, full_name, role, password_hash)
         VALUES ($1, $2, 'user', $3)
         ON CONFLICT (email) DO NOTHING
         RETURNING id`,
        [user.email, user.fullName, passwordHash],
      );
      const id = inserted.rows[0]?.id;
      if (!id) return "email" as const;

      await client.query(
        `INSERT INTO staff_profiles (user_id, manager_id, phone, job_title, created_by)
         VALUES ($1, $2, $3, $4, $5)`,
        [id, user.managerId, user.phone, user.jobTitle, admin.id],
      );
      return null;
    });

    if (problem === "email") {
      return { status: "error", fieldErrors: { email: [DUPLICATE_EMAIL] }, values };
    }
    if (problem === "managerId") {
      return { status: "error", fieldErrors: { managerId: ["Choose an active manager."] }, values };
    }
  } catch (error) {
    console.error("createUser failed:", error instanceof Error ? error.message : error);
    return { status: "error", message: "The user could not be saved. Please try again.", values };
  }

  revalidatePath("/admin/users");
  redirect("/admin/users");
}
