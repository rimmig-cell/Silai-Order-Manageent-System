import "server-only";

import { query } from "@/server/db/client";

export type DbStatus =
  { connected: true; serverTime: string; version: string } | { connected: false; reason: string };

// Map low-level errors to a safe, human-readable hint (never includes credentials or host).
function describeError(error: unknown): string {
  if (error instanceof Error && error.message.startsWith("DATABASE_URL is not set")) {
    return "DATABASE_URL is missing. Create .env.local and restart the dev server.";
  }
  const code =
    typeof error === "object" && error !== null && "code" in error ? String(error.code) : "";
  switch (code) {
    case "28P01":
    case "28000":
      return "Authentication failed. Check the username and password in DATABASE_URL.";
    case "3D000":
      return "The database in DATABASE_URL does not exist. Check the database name.";
    case "ECONNREFUSED":
    case "ETIMEDOUT":
      return "Cannot reach the PostgreSQL server. Check that it is running and the host/port are correct.";
    case "ENOTFOUND":
      return "The database host in DATABASE_URL could not be found.";
    default:
      return code
        ? `Connection failed (error code ${code}).`
        : "Connection failed. Check DATABASE_URL.";
  }
}

export async function checkDbConnection(): Promise<DbStatus> {
  try {
    const result = await query<{ now: Date; version: string }>(
      "SELECT NOW() AS now, version() AS version",
    );
    const row = result.rows[0];
    return {
      connected: true,
      serverTime: new Date(row.now).toLocaleString("en-IN", { timeZone: "Asia/Kolkata" }),
      version: row.version.split(",")[0],
    };
  } catch (error) {
    return { connected: false, reason: describeError(error) };
  }
}
