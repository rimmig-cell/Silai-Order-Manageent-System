export const QUOTATION_STATUSES = ["draft", "submitted", "approved", "rejected"] as const;
export type QuotationStatus = (typeof QUOTATION_STATUSES)[number];

export const QUOTATION_STATUS_LABELS: Record<QuotationStatus, string> = {
  draft: "Draft",
  submitted: "Submitted",
  approved: "Approved",
  rejected: "Rejected",
};

export const CUSTOMER_RESPONSES = ["accepted", "rejected"] as const;
export type CustomerResponse = (typeof CUSTOMER_RESPONSES)[number];

export const CUSTOMER_RESPONSE_LABELS: Record<CustomerResponse, string> = {
  accepted: "Accepted",
  rejected: "Rejected",
};

export const MAX_LINES = 30;
export const MAX_QUANTITY = 100_000;
/** Stay well inside PostgreSQL's integer (2,147,483,647 fils). */
export const MAX_TOTAL_FILS = 2_000_000_000;
