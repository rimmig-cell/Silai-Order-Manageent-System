import "server-only";

import { createHash, randomBytes } from "node:crypto";

import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { cache } from "react";

import { isRole, PORTAL_HOME, type Role } from "@/features/auth/constants";
import { query } from "@/server/db/client";

export const SESSION_COOKIE = "session";
const SESSION_TTL_HOURS = 8;

export type SessionUser = {
  id: string;
  email: string;
  fullName: string;
  role: Role;
  /** Only customer logins: the one customer record this login belongs to. */
  customerId: string | null;
};

type SessionRow = {
  id: string;
  email: string;
  full_name: string;
  role: string;
  customer_id: string | null;
};

function hashToken(token: string): string {
  return createHash("sha256").update(token).digest("hex");
}

export async function createSession(userId: string): Promise<void> {
  const token = randomBytes(32).toString("base64url");
  const expiresAt = new Date(Date.now() + SESSION_TTL_HOURS * 60 * 60 * 1000);

  // Tidy up this user's expired sessions while we're here.
  await query("DELETE FROM sessions WHERE user_id = $1 AND expires_at < now()", [userId]);
  await query("INSERT INTO sessions (user_id, token_hash, expires_at) VALUES ($1, $2, $3)", [
    userId,
    hashToken(token),
    expiresAt,
  ]);

  (await cookies()).set(SESSION_COOKIE, token, {
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
    path: "/",
    expires: expiresAt,
  });
}

export const getSession = cache(async (): Promise<SessionUser | null> => {
  const token = (await cookies()).get(SESSION_COOKIE)?.value;
  if (!token) return null;

  const result = await query<SessionRow>(
    `SELECT u.id, u.email, u.full_name, u.role, u.customer_id
       FROM sessions s
       JOIN users u ON u.id = s.user_id
      WHERE s.token_hash = $1 AND s.expires_at > now() AND u.is_active`,
    [hashToken(token)],
  );
  const row = result.rows[0];
  if (!row || !isRole(row.role)) return null;
  return {
    id: row.id,
    email: row.email,
    fullName: row.full_name,
    role: row.role,
    customerId: row.customer_id,
  };
});

export async function destroySession(): Promise<void> {
  const cookieStore = await cookies();
  const token = cookieStore.get(SESSION_COOKIE)?.value;
  if (token) {
    await query("DELETE FROM sessions WHERE token_hash = $1", [hashToken(token)]);
  }
  cookieStore.delete(SESSION_COOKIE);
}

/** Use in Server Components / actions that need a signed-in user. */
export async function requireUser(): Promise<SessionUser> {
  const user = await getSession();
  if (!user) redirect("/");
  return user;
}

/**
 * Use in every page, layout and Server Action restricted to certain roles.
 * A signed-in user with the wrong role is sent back to their own portal.
 */
export async function requireRole(...allowed: Role[]): Promise<SessionUser> {
  const user = await requireUser();
  if (!allowed.includes(user.role)) redirect(PORTAL_HOME[user.role]);
  return user;
}
