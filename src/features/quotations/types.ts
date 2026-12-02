import type { CustomerResponse, QuotationStatus } from "@/features/quotations/constants";
import type { DeliveryCode } from "@/lib/pricing";

export type QuotationListItem = {
  id: string;
  number: string;
  customerName: string;
  createdByName: string;
  status: QuotationStatus;
  totalFils: number;
  issueDate: string;
  validUntil: string;
  /** Valid-until date has passed while the quotation is still draft/submitted. */
  isExpired: boolean;
  /** The customer's answer once a manager has approved the quotation. */
  customerResponse: CustomerResponse | null;
};

export type QuotationItem = {
  id: string;
  sku: string;
  name: string;
  unit: string;
  quantity: number;
  unitPriceFils: number;
  lineTotalFils: number;
};

export type QuotationDetail = QuotationListItem & {
  customerCode: string;
  customerPhone: string;
  customerEmirate: string;
  deliveryMethod: DeliveryCode;
  deliveryMethodName: string;
  notes: string | null;
  subtotalFils: number;
  deliveryChargeFils: number;
  vatFils: number;
  items: QuotationItem[];
  /** Set once a manager has approved or rejected it. */
  decidedByName: string | null;
  decidedDate: string | null;
  decisionComment: string | null;
  /** Who responded for the customer, when ("YYYY-MM-DD HH:MM", UAE time) and any comment. */
  customerRespondedName: string | null;
  customerRespondedAt: string | null;
  customerComment: string | null;
  /** Approved by a manager and accepted by the customer: ready for sales order creation. */
  salesOrderEligible: boolean;
  /** The sales order created when the customer accepted (null until then). */
  salesOrder: { id: string; number: string; status: string } | null;
};
