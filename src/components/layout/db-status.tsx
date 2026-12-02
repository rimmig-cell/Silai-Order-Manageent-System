import { connection } from "next/server";

import { Pill } from "@/components/ui/pill";
import { checkDbConnection } from "@/server/db/health";

/** Small system-status strip for the Admin dashboard (live database check). */
export async function DbStatus() {
  await connection(); // live check on every request
  const status = await checkDbConnection();

  return (
    <section
      role="status"
      aria-label="System status"
      className="bg-card flex flex-wrap items-center justify-between gap-3 rounded-2xl border px-5 py-4 text-sm"
    >
      <div className="flex items-center gap-3">
        <Pill tone={status.connected ? "green" : "red"}>
          {status.connected ? "Database connected" : "Database not connected"}
        </Pill>
        <span className="text-muted-foreground">
          {status.connected ? status.version : status.reason}
        </span>
      </div>
      {status.connected ? (
        <span className="text-muted-foreground text-xs">
          Server time (IST): {status.serverTime}
        </span>
      ) : null}
    </section>
  );
}
