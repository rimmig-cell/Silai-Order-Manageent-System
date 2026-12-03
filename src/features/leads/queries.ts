import type { Paged } from "@/lib/pagination";
import { queryPage } from "@/server/db/paginate";
import "server-only";

import { connection } from "next/server";

import { CUSTOMER_TYPES, type CustomerType } from "@/features/customers/constants";
import {
  isLeadSource,
  isLeadStatus,
  type LeadSource,
  type LeadStatus,
} from "@/features/leads/constants";
import { leadIdSchema } from "@/features/leads/schemas";
import type { LeadDetail, LeadListItem } from "@/features/leads/types";
import { requireRole } from "@/server/auth/session";
import { query } from "@/server/db/client";

type ListRow = {
  id: string;
  number: string;
  name: string;
  contact_person: string;
  phone: string;
  emirate: string;
  source: string;
  status: string;
  created_at: string;
};

type DetailRow = ListRow & {
  customer_type: string;
  email: string | null;
  farm_name: string | null;
  location: string | null;
  farm_size_ha: string | null;
  crops: string | null;
  notes: string | null;
  disqualify_reason: string | null;
  customer_id: string | null;
  customer_code: string | null;
};

type EventRow = {
  id: string;
  from_status: string | null;
  to_status: string;
  actor_name: string;
  note: string | null;
  at: string;
};

const LIST_SELECT = `l.id, l.number, l.name, l.contact_person, l.phone, l.emirate, l.source,
  l.status, to_char(l.created_at AT TIME ZONE 'Asia/Dubai', 'YYYY-MM-DD HH24:MI') AS created_at`;

const toStatus = (value: string): LeadStatus => (isLeadStatus(value) ? value : "new");
const toSource = (value: string): LeadSource => (isLeadSource(value) ? value : "other");
const toCustomerType = (value: string): CustomerType =>
  (CUSTOMER_TYPES as readonly string[]).includes(value) ? (value as CustomerType) : "cash";

function toListItem(row: ListRow): LeadListItem {
  return {
    id: row.id,
    number: row.number,
    name: row.name,
    contactPerson: row.contact_person || null,
    phone: row.phone,
    emirate: row.emirate,
    source: toSource(row.source),
    status: toStatus(row.status),
    createdAt: row.created_at,
  };
}

/** User: one page of the signed-in user's own leads, open ones first, newest first. */
export async function listMyLeads(page: number): Promise<Paged<LeadListItem>> {
  const user = await requireRole("user");
  await connection();
  const { rows, info } = await queryPage<ListRow>(
    `SELECT ${LIST_SELECT} FROM leads l
      WHERE l.created_by = $1
      ORDER BY (l.status IN ('new', 'in_progress')) DESC, l.created_at DESC, l.number DESC`,
    [user.id],
    page,
  );
  return { items: rows.map(toListItem), info };
}

/** User: how many of their own leads are at each stage (across all pages). */
export async function countMyLeadsByStatus(): Promise<Partial<Record<LeadStatus, number>>> {
  const user = await requireRole("user");
  await connection();
  const result = await query<{ status: string; n: string }>(
    "SELECT status, count(*) AS n FROM leads WHERE created_by = $1 GROUP BY status",
    [user.id],
  );
  return Object.fromEntries(result.rows.map((row) => [toStatus(row.status), Number(row.n)]));
}

/** User: one of the signed-in user's own leads with its history (null otherwise). */
export async function getMyLead(id: string): Promise<LeadDetail | null> {
  const user = await requireRole("user");
  await connection();
  if (!leadIdSchema.safeParse(id).success) return null;

  const result = await query<DetailRow>(
    `SELECT ${LIST_SELECT}, l.customer_type, l.email, l.farm_name, l.location, l.farm_size_ha,
            l.crops, l.notes, l.disqualify_reason, l.customer_id, c.code AS customer_code
       FROM leads l
       LEFT JOIN customers c ON c.id = l.customer_id
      WHERE l.id = $1 AND l.created_by = $2`,
    [id, user.id],
  );
  const row = result.rows[0];
  if (!row) return null;

  const events = await query<EventRow>(
    `SELECT id, from_status, to_status, actor_name, note,
            to_char(created_at AT TIME ZONE 'Asia/Dubai', 'YYYY-MM-DD HH24:MI') AS at
       FROM lead_events WHERE lead_id = $1 ORDER BY created_at, id`,
    [id],
  );

  return {
    ...toListItem(row),
    customerType: toCustomerType(row.customer_type),
    email: row.email,
    farmName: row.farm_name,
    location: row.location,
    farmSizeHa: row.farm_size_ha,
    crops: row.crops,
    notes: row.notes,
    disqualifyReason: row.disqualify_reason,
    customer:
      row.customer_id && row.customer_code
        ? { id: row.customer_id, code: row.customer_code }
        : null,
    events: events.rows.map((event) => ({
      id: event.id,
      from: event.from_status === null ? null : toStatus(event.from_status),
      to: toStatus(event.to_status),
      actorName: event.actor_name,
      note: event.note,
      at: event.at,
    })),
  };
}
