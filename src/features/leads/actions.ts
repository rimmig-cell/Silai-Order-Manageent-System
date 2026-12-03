"use server";

import type { Route } from "next";
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { z } from "zod";

import { loadDuplicateCandidates, lockDuplicateCheck } from "@/features/leads/candidates";
import { LEAD_STATUS_LABELS, canTransition, isLeadStatus } from "@/features/leads/constants";
import { findDuplicateErrors, type DuplicateErrors } from "@/features/leads/duplicates";
import { leadIdSchema, leadSchema, stageChangeSchema } from "@/features/leads/schemas";
import { normalizePhone } from "@/lib/phone";
import { requireRole } from "@/server/auth/session";
import { withTransaction } from "@/server/db/client";
import { formValues, type ActionState } from "@/types/action-state";

const GENERIC_ERROR = "Something went wrong saving the lead. Please try again.";
const DUPLICATE_MESSAGE = "This looks like a duplicate. Check the highlighted fields.";

function isUniqueViolation(error: unknown): boolean {
  return typeof error === "object" && error !== null && "code" in error && error.code === "23505";
}

/** Creates a lead in stage "New" after validation and the duplicate check. */
export async function createLeadAction(
  _prev: ActionState,
  formData: FormData,
): Promise<ActionState> {
  const user = await requireRole("user");
  const values = formValues(formData);

  const parsed = leadSchema.safeParse(Object.fromEntries(formData));
  if (!parsed.success) {
    return { status: "error", fieldErrors: z.flattenError(parsed.error).fieldErrors, values };
  }
  const lead = parsed.data;

  let outcome: { id: string } | { duplicates: DuplicateErrors };
  try {
    outcome = await withTransaction(async (client) => {
      await lockDuplicateCheck(client);
      const duplicates = findDuplicateErrors(
        lead,
        await loadDuplicateCandidates(client, user.id, { includeLeads: true }),
      );
      if (Object.keys(duplicates).length > 0) return { duplicates };

      const inserted = await client.query<{ id: string }>(
        `INSERT INTO leads
           (source, customer_type, name, contact_person, phone, phone_normalized, email,
            farm_name, emirate, location, farm_size_ha, crops, notes, created_by)
         VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12, $13, $14)
         RETURNING id`,
        [
          lead.source,
          lead.customerType,
          lead.name,
          "", // contact person is no longer collected; the column does not allow NULL
          lead.phone,
          normalizePhone(lead.phone),
          lead.email,
          lead.farmName,
          lead.emirate,
          lead.location,
          lead.farmSizeHa,
          lead.crops,
          lead.notes,
          user.id,
        ],
      );
      const id = inserted.rows[0]?.id;
      if (!id) throw new Error("Lead insert returned no row.");

      await client.query(
        `INSERT INTO lead_events (lead_id, from_status, to_status, actor_user_id, actor_name)
         VALUES ($1, NULL, 'new', $2, $3)`,
        [id, user.id, user.fullName],
      );
      return { id };
    });
  } catch (error) {
    if (isUniqueViolation(error)) {
      return { status: "error", message: DUPLICATE_MESSAGE, values };
    }
    console.error("createLead failed:", error instanceof Error ? error.message : error);
    return { status: "error", message: GENERIC_ERROR, values };
  }

  if ("duplicates" in outcome) {
    return { status: "error", message: DUPLICATE_MESSAGE, fieldErrors: outcome.duplicates, values };
  }

  revalidatePath("/user/leads");
  redirect(`/user/leads/${outcome.id}` as Route);
}

/**
 * Moves one of the user's own leads along the path. Qualifying also creates the customer record,
 * in the same transaction, after checking again that no matching customer has appeared meanwhile.
 */
export async function changeLeadStageAction(
  leadId: string,
  _prev: ActionState,
  formData: FormData,
): Promise<ActionState> {
  const user = await requireRole("user");
  const values = formValues(formData);

  if (!leadIdSchema.safeParse(leadId).success) {
    return { status: "error", message: "Lead not found." };
  }
  const parsed = stageChangeSchema.safeParse(Object.fromEntries(formData));
  if (!parsed.success) {
    return { status: "error", fieldErrors: z.flattenError(parsed.error).fieldErrors, values };
  }
  const { to, note } = parsed.data;

  let problem: string | null;
  try {
    problem = await withTransaction(async (client) => {
      const found = await client.query<{
        status: string;
        customer_type: string;
        name: string;
        contact_person: string;
        phone: string;
        email: string | null;
        farm_name: string | null;
        emirate: string;
        location: string | null;
        farm_size_ha: string | null;
        crops: string | null;
      }>(
        `SELECT status, customer_type, name, contact_person, phone, email, farm_name, emirate,
                location, farm_size_ha, crops
           FROM leads WHERE id = $1 AND created_by = $2 FOR UPDATE`,
        [leadId, user.id],
      );
      const lead = found.rows[0];
      if (!lead || !isLeadStatus(lead.status)) return "Lead not found.";
      if (!canTransition(lead.status, to)) {
        return `A lead that is ${LEAD_STATUS_LABELS[lead.status]} cannot move to ${LEAD_STATUS_LABELS[to]}.`;
      }

      let customerId: string | null = null;
      if (to === "qualified") {
        await lockDuplicateCheck(client);
        const duplicates = findDuplicateErrors(
          lead,
          await loadDuplicateCandidates(client, user.id, { includeLeads: false }),
        );
        const first = Object.values(duplicates)[0]?.[0];
        if (first) return `Cannot qualify this lead. ${first}`;

        const customer = await client.query<{ id: string }>(
          `INSERT INTO customers
             (customer_type, name, contact_person, phone, email, farm_name, emirate, location,
              farm_size_ha, crops)
           VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10)
           RETURNING id`,
          [
            lead.customer_type,
            lead.name,
            lead.contact_person || null,
            lead.phone,
            lead.email,
            lead.farm_name,
            lead.emirate,
            lead.location,
            lead.farm_size_ha,
            lead.crops,
          ],
        );
        customerId = customer.rows[0]?.id ?? null;
        if (!customerId) throw new Error("Customer insert returned no row.");
      }

      await client.query(
        `UPDATE leads
            SET status = $2, customer_id = $3, disqualify_reason = $4, updated_at = now()
          WHERE id = $1`,
        [leadId, to, customerId, to === "disqualified" ? note : null],
      );
      await client.query(
        `INSERT INTO lead_events (lead_id, from_status, to_status, actor_user_id, actor_name, note)
         VALUES ($1, $2, $3, $4, $5, $6)`,
        [leadId, lead.status, to, user.id, user.fullName, note],
      );
      return null;
    });
  } catch (error) {
    console.error("changeLeadStage failed:", error instanceof Error ? error.message : error);
    return { status: "error", message: GENERIC_ERROR, values };
  }

  if (problem) return { status: "error", message: problem, values };

  revalidatePath("/user/leads");
  revalidatePath(`/user/leads/${leadId}`);
  revalidatePath("/user/customers");
  return { status: "saved" };
}
