import "server-only";

import { pageInfo, type PageInfo } from "@/lib/pagination";
import { query } from "@/server/db/client";

/**
 * Runs one page of a list query in the database. `sql` MUST be a fixed statement ending in an
 * ORDER BY with a unique tie-breaker (so rows never repeat across pages); values go in `params`.
 */
export async function queryPage<T extends Record<string, unknown>>(
  sql: string,
  params: unknown[],
  requested: number,
): Promise<{ rows: T[]; info: PageInfo }> {
  const count = await query<{ n: string }>(`SELECT count(*) AS n FROM (${sql}) AS listed`, params);
  const info = pageInfo(Number(count.rows[0]?.n ?? 0), requested);
  const result = await query<T>(`${sql} LIMIT $${params.length + 1} OFFSET $${params.length + 2}`, [
    ...params,
    info.pageSize,
    info.offset,
  ]);
  return { rows: result.rows, info };
}
