import "server-only";

import { connection } from "next/server";

import type { DeliveryMethod } from "@/features/delivery/types";
import { requireRole } from "@/server/auth/session";
import { query } from "@/server/db/client";

type DeliveryRow = { code: string; name: string; description: string; charge_fils: number };

/** Admin and User: delivery options and their flat charges. */
export async function listDeliveryMethods(): Promise<DeliveryMethod[]> {
  await requireRole("admin", "user");
  await connection();
  const result = await query<DeliveryRow>(
    "SELECT code, name, description, charge_fils FROM delivery_methods ORDER BY code",
  );
  return result.rows.flatMap((row) =>
    row.code === "delivery" || row.code === "collection"
      ? [
          {
            code: row.code,
            name: row.name,
            description: row.description,
            chargeFils: row.charge_fils,
          },
        ]
      : [],
  );
}
