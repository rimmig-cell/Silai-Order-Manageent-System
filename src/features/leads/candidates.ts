import "server-only";

import type { PoolClient } from "pg";

import type { DuplicateCandidate } from "@/features/leads/duplicates";

/**
 * Serialises "check for duplicates, then insert" so two submissions at the same moment cannot
 * both pass the check. Held until the surrounding transaction ends.
 */
export async function lockDuplicateCheck(client: PoolClient): Promise<void> {
  await client.query("SELECT pg_advisory_xact_lock(hashtext('silal:lead-dedupe'))");
}

/** Every customer, plus (unless converting a lead) every open lead other than the one edited. */
export async function loadDuplicateCandidates(
  client: PoolClient,
  userId: string,
  { includeLeads, excludeLeadId = null }: { includeLeads: boolean; excludeLeadId?: string | null },
): Promise<DuplicateCandidate[]> {
  const customers = await client.query<{
    code: string;
    name: string;
    phone: string;
    email: string | null;
    emirate: string;
    is_active: boolean;
  }>("SELECT code, name, phone, email, emirate, is_active FROM customers");

  const candidates: DuplicateCandidate[] = customers.rows.map((row) => ({
    kind: "customer",
    reference: row.code,
    name: row.name,
    phone: row.phone,
    email: row.email,
    emirate: row.emirate,
    inactive: !row.is_active,
  }));

  if (!includeLeads) return candidates;

  const leads = await client.query<{
    number: string;
    name: string;
    phone: string;
    email: string | null;
    emirate: string;
    created_by: string;
  }>(
    `SELECT number, name, phone, email, emirate, created_by FROM leads
      WHERE status IN ('new', 'in_progress') AND id IS DISTINCT FROM $1`,
    [excludeLeadId],
  );

  return candidates.concat(
    leads.rows.map((row) => ({
      kind: "lead",
      reference: row.number,
      name: row.name,
      phone: row.phone,
      email: row.email,
      emirate: row.emirate,
      mine: row.created_by === userId,
    })),
  );
}
