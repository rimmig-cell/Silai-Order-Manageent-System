import type { CustomerType } from "@/features/customers/constants";
import type { LeadSource, LeadStatus } from "@/features/leads/constants";

export type LeadListItem = {
  id: string;
  number: string;
  name: string;
  /** Only on older leads: no longer collected. */
  contactPerson: string | null;
  phone: string;
  emirate: string;
  source: LeadSource;
  status: LeadStatus;
  /** "YYYY-MM-DD HH:MM" in UAE time. */
  createdAt: string;
};

export type LeadEvent = {
  id: string;
  from: LeadStatus | null;
  to: LeadStatus;
  actorName: string;
  note: string | null;
  at: string;
};

export type LeadDetail = LeadListItem & {
  customerType: CustomerType;
  email: string | null;
  farmName: string | null;
  location: string | null;
  farmSizeHa: string | null;
  crops: string | null;
  notes: string | null;
  disqualifyReason: string | null;
  customer: { id: string; code: string } | null;
  events: LeadEvent[];
};
