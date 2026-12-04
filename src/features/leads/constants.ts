export const LEAD_STATUSES = ["new", "in_progress", "qualified", "disqualified"] as const;
export type LeadStatus = (typeof LEAD_STATUSES)[number];

export const LEAD_STATUS_LABELS: Record<LeadStatus, string> = {
  new: "New",
  in_progress: "In progress",
  qualified: "Qualified",
  disqualified: "Disqualified",
};

/** The only allowed moves. Qualified and Disqualified are final. */
export const LEAD_TRANSITIONS: Record<LeadStatus, readonly LeadStatus[]> = {
  new: ["in_progress"],
  in_progress: ["qualified", "disqualified"],
  qualified: [],
  disqualified: [],
};

export function canTransition(from: LeadStatus, to: LeadStatus): boolean {
  return LEAD_TRANSITIONS[from].includes(to);
}

export function isLeadStatus(value: string): value is LeadStatus {
  return (LEAD_STATUSES as readonly string[]).includes(value);
}

export const LEAD_SOURCES = [
  "referral",
  "walk_in",
  "phone_enquiry",
  "website",
  "event",
  "field_visit",
  "other",
] as const;
export type LeadSource = (typeof LEAD_SOURCES)[number];

export const LEAD_SOURCE_LABELS: Record<LeadSource, string> = {
  referral: "Referral",
  walk_in: "Walk-in",
  phone_enquiry: "Phone enquiry",
  website: "Website",
  event: "Exhibition or event",
  field_visit: "Field visit",
  other: "Other",
};

export function isLeadSource(value: string): value is LeadSource {
  return (LEAD_SOURCES as readonly string[]).includes(value);
}

/** Details can be corrected until the lead has been decided. */
export function isEditableLead(status: LeadStatus): boolean {
  return status === "new" || status === "in_progress";
}

export const MAX_STAGE_NOTE = 500;
export const MIN_DISQUALIFY_REASON = 5;
