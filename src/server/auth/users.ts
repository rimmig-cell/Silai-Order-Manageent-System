import "server-only";

import { query } from "@/server/db/client";

type UserAuthRow = { id: string; role: string; password_hash: string; is_active: boolean };

export async function findUserForLogin(email: string) {
  const result = await query<UserAuthRow>(
    "SELECT id, role, password_hash, is_active FROM users WHERE email = $1",
    [email],
  );
  return result.rows[0] ?? null;
}
