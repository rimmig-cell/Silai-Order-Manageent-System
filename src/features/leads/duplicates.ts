// Pure duplicate rules for leads and customers (no database here, so it can be unit tested).
import { normalizePhone } from "@/lib/phone";

export type DuplicateCandidate = {
  kind: "customer" | "lead";
  /** Customer code or lead number. */
  reference: string;
  name: string;
  phone: string;
  email: string | null;
  emirate: string;
  /** Customers only. */
  inactive?: boolean;
  /** Leads only: false hides the name of another sales user's lead. */
  mine?: boolean;
};

export type DuplicateInput = {
  name: string;
  phone: string;
  email: string | null;
  emirate: string;
};

export type DuplicateErrors = Partial<Record<"name" | "phone" | "email", string[]>>;

/** Case, punctuation and spacing do not make a name different. */
export function normalizeName(name: string): string {
  return name
    .toLowerCase()
    .replace(/[^\p{L}\p{N}]+/gu, " ")
    .trim();
}

function describe(candidate: DuplicateCandidate): string {
  if (candidate.kind === "customer") {
    return `customer ${candidate.reference} (${candidate.name}${candidate.inactive ? ", inactive" : ""})`;
  }
  return candidate.mine
    ? `your open lead ${candidate.reference} (${candidate.name})`
    : `open lead ${candidate.reference}, owned by another sales user`;
}

/**
 * A lead is a duplicate when its phone number or email is already in use, or when the same name
 * already exists in the same emirate. Returns one message per offending field.
 */
export function findDuplicateErrors(
  input: DuplicateInput,
  candidates: readonly DuplicateCandidate[],
): DuplicateErrors {
  const phone = normalizePhone(input.phone);
  const email = input.email?.trim().toLowerCase() || null;
  const name = normalizeName(input.name);
  const errors: DuplicateErrors = {};

  for (const candidate of candidates) {
    if (!errors.phone && normalizePhone(candidate.phone) === phone) {
      errors.phone = [`This phone number already belongs to ${describe(candidate)}.`];
    }
    if (!errors.email && email && candidate.email?.trim().toLowerCase() === email) {
      errors.email = [`This email already belongs to ${describe(candidate)}.`];
    }
    if (
      !errors.name &&
      candidate.emirate === input.emirate &&
      normalizeName(candidate.name) === name
    ) {
      errors.name = [`This name already exists in ${input.emirate}: ${describe(candidate)}.`];
    }
  }
  return errors;
}
