// Which details an edit actually changed, for the lead's history.

import type { LeadInput } from "@/features/leads/schemas";

const LABELS: Record<keyof LeadInput, string> = {
  source: "Lead source",
  customerType: "Customer type",
  name: "Name",
  phone: "Phone",
  email: "Email",
  farmName: "Farm name",
  emirate: "Emirate",
  location: "Location",
  farmSizeHa: "Farm size",
  crops: "Crops",
  notes: "Notes",
};

/** `before` holds the stored values under the same names as the form. */
export function changedFields(
  before: Partial<Record<string, string | null>>,
  after: LeadInput,
): string[] {
  return (Object.keys(LABELS) as (keyof LeadInput)[])
    .filter((key) => {
      const old = before[key] ?? "";
      const next = after[key] ?? "";
      // The database returns hectares with two decimals: "5.00" and "5" are the same size.
      if (key === "farmSizeHa" && old !== "" && next !== "") return Number(old) !== Number(next);
      return String(old) !== String(next);
    })
    .map((key) => LABELS[key]);
}
