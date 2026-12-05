"use server";

import type { Route } from "next";
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import type { PoolClient } from "pg";
import { z } from "zod";

import {
  editUserSchema,
  newUserSchema,
  passwordSchema,
  supervisorRole,
  userIdSchema,
  type StaffRole,
} from "@/features/users/schemas";
import { hashPassword } from "@/server/auth/password";
import { requireRole } from "@/server/auth/session";
import { withTransaction } from "@/server/db/client";
import { formValues, type ActionState } from "@/types/action-state";

const DUPLICATE_EMAIL = "A user with this email already exists.";
const GENERIC_ERROR = "The user could not be saved. Please try again.";
const NOT_FOUND = "User not found.";

type Problem = { field?: "email" | "role" | "managerId" | "isActive"; text: string };

/** What was typed, to refill the form after an error. Passwords are never sent back. */
function safeValues(formData: FormData) {
  const values = formValues(formData);
  delete values.password;
  delete values.confirmPassword;
  return values;
}

function asState(problem: Problem, values: Record<string, string>): ActionState {
  return problem.field
    ? { status: "error", fieldErrors: { [problem.field]: [problem.text] }, values }
    : { status: "error", message: problem.text, values };
}

function isUniqueViolation(error: unknown): boolean {
  return typeof error === "object" && error !== null && "code" in error && error.code === "23505";
}

async function count(client: PoolClient, sql: string, id: string): Promise<number> {
  const result = await client.query<{ n: string }>(sql, [id]);
  return Number(result.rows[0]?.n ?? 0);
}

async function checkSupervisor(
  client: PoolClient,
  role: StaffRole,
  managerId: string,
): Promise<Problem | null> {
  const needed = supervisorRole(role);
  const found = await client.query(
    "SELECT 1 FROM users WHERE id = $1 AND role = $2 AND is_active",
    [managerId, needed],
  );
  return found.rowCount === 0
    ? { field: "managerId", text: `Choose an active ${needed === "admin" ? "Admin" : "manager"}.` }
    : null;
}

/** Admin: creates a sales user (under a manager) or a manager (under the Admin). */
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

  let id: string;
  try {
    const outcome = await withTransaction<Problem | { id: string }>(async (client) => {
      const problem = await checkSupervisor(client, user.role, user.managerId);
      if (problem) return problem;

      const inserted = await client.query<{ id: string }>(
        `INSERT INTO users (email, full_name, role, password_hash, is_active)
         VALUES ($1, $2, $3, $4, $5)
         ON CONFLICT (email) DO NOTHING
         RETURNING id`,
        [user.email, user.fullName, user.role, passwordHash, user.isActive],
      );
      const created = inserted.rows[0]?.id;
      if (!created) return { field: "email", text: DUPLICATE_EMAIL };

      await client.query(
        `INSERT INTO staff_profiles (user_id, manager_id, phone, job_title, created_by)
         VALUES ($1, $2, $3, $4, $5)`,
        [created, user.managerId, user.phone, user.jobTitle, admin.id],
      );
      return { id: created };
    });
    if (!("id" in outcome)) return asState(outcome, values);
    id = outcome.id;
  } catch (error) {
    console.error("createUser failed:", error instanceof Error ? error.message : error);
    return { status: "error", message: GENERIC_ERROR, values };
  }

  revalidatePath("/admin/users");
  redirect(`/admin/users/${id}` as Route);
}

/** Why a role or status change would leave work or people stranded, if it would. */
async function stranded(
  client: PoolClient,
  id: string,
  before: { role: string; is_active: boolean },
  after: { role: StaffRole; isActive: boolean },
): Promise<Problem | null> {
  const roleChanges = before.role !== after.role;
  if (before.role === "user" && roleChanges) {
    const work = await count(
      client,
      `SELECT (SELECT count(*) FROM customer_owners WHERE user_id = $1)
            + (SELECT count(*) FROM quotations WHERE created_by = $1)
            + (SELECT count(*) FROM leads WHERE created_by = $1) AS n`,
      id,
    );
    if (work > 0) {
      return {
        field: "role",
        text: "This sales user has customers, leads or deals, so the role cannot change.",
      };
    }
  }
  if (before.role !== "manager") return null;

  if (roleChanges) {
    const team = await count(
      client,
      "SELECT count(*) AS n FROM staff_profiles WHERE manager_id = $1",
      id,
    );
    if (team > 0) {
      return {
        field: "role",
        text: "People report to this manager. Move them to another manager first.",
      };
    }
  }
  if (before.is_active && (roleChanges || !after.isActive)) {
    const others = await count(
      client,
      "SELECT count(*) AS n FROM users WHERE role = 'manager' AND is_active AND id <> $1",
      id,
    );
    if (others === 0) {
      return {
        field: roleChanges ? "role" : "isActive",
        text: "This is the only active manager. Add or activate another one first.",
      };
    }
  }
  return null;
}

/** Admin: edits a manager or sales user. Deactivating, or changing role, signs them out. */
export async function updateUserAction(
  id: string,
  _prev: ActionState,
  formData: FormData,
): Promise<ActionState> {
  await requireRole("admin");
  const values = safeValues(formData);

  if (!userIdSchema.safeParse(id).success) return { status: "error", message: NOT_FOUND, values };
  const parsed = editUserSchema.safeParse(Object.fromEntries(formData));
  if (!parsed.success) {
    return { status: "error", fieldErrors: z.flattenError(parsed.error).fieldErrors, values };
  }
  const user = parsed.data;

  try {
    const problem = await withTransaction<Problem | null>(async (client) => {
      const found = await client.query<{ role: string; is_active: boolean }>(
        `SELECT role, is_active FROM users
          WHERE id = $1 AND role IN ('user', 'manager') FOR UPDATE`,
        [id],
      );
      const before = found.rows[0];
      if (!before) return { text: NOT_FOUND };

      const issue =
        (await checkSupervisor(client, user.role, user.managerId)) ??
        (await stranded(client, id, before, user));
      if (issue) return issue;

      await client.query(
        "UPDATE users SET email = $2, full_name = $3, role = $4, is_active = $5 WHERE id = $1",
        [id, user.email, user.fullName, user.role, user.isActive],
      );
      await client.query(
        `INSERT INTO staff_profiles (user_id, manager_id, phone, job_title)
         VALUES ($1, $2, $3, $4)
         ON CONFLICT (user_id) DO UPDATE
           SET manager_id = EXCLUDED.manager_id, phone = EXCLUDED.phone,
               job_title = EXCLUDED.job_title`,
        [id, user.managerId, user.phone, user.jobTitle],
      );
      if (!user.isActive || before.role !== user.role) {
        await client.query("DELETE FROM sessions WHERE user_id = $1", [id]);
      }
      return null;
    });
    if (problem) return asState(problem, values);
  } catch (error) {
    if (isUniqueViolation(error)) return asState({ field: "email", text: DUPLICATE_EMAIL }, values);
    console.error("updateUser failed:", error instanceof Error ? error.message : error);
    return { status: "error", message: GENERIC_ERROR, values };
  }

  revalidatePath("/admin/users");
  revalidatePath(`/admin/users/${id}`);
  redirect(`/admin/users/${id}` as Route);
}

/** Admin: sets a new password and signs the person out everywhere. */
export async function changePasswordAction(
  id: string,
  _prev: ActionState,
  formData: FormData,
): Promise<ActionState> {
  await requireRole("admin");

  if (!userIdSchema.safeParse(id).success) return { status: "error", message: NOT_FOUND };
  const parsed = passwordSchema.safeParse(Object.fromEntries(formData));
  if (!parsed.success) {
    return { status: "error", fieldErrors: z.flattenError(parsed.error).fieldErrors };
  }
  const passwordHash = hashPassword(parsed.data.password);

  try {
    const changed = await withTransaction(async (client) => {
      const result = await client.query(
        "UPDATE users SET password_hash = $2 WHERE id = $1 AND role IN ('user', 'manager')",
        [id, passwordHash],
      );
      if (result.rowCount === 0) return false;
      await client.query("DELETE FROM sessions WHERE user_id = $1", [id]);
      return true;
    });
    if (!changed) return { status: "error", message: NOT_FOUND };
  } catch (error) {
    console.error("changePassword failed:", error instanceof Error ? error.message : error);
    return { status: "error", message: "The password could not be changed. Please try again." };
  }

  return { status: "saved" };
}
