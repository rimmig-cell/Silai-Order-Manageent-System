import type { PaymentMethod, PaymentStatus } from "@/features/payments/constants";

export type PaymentListItem = {
  id: string;
  number: string;
  orderId: string;
  orderNumber: string;
  customerName: string;
  amountFils: number;
  method: PaymentMethod;
  status: PaymentStatus;
  /** "YYYY-MM-DD HH:MM" in UAE time. */
  submittedAt: string;
  receiptNumber: string | null;
  /** Why a card payment failed, or why the Manager rejected the payment. */
  note: string | null;
};

export type EvidenceFile = {
  id: string;
  filename: string;
  contentType: string;
  sizeBytes: number;
};

export type PaymentDetail = PaymentListItem & {
  reference: string | null;
  chequeDate: string | null;
  simulated: boolean;
  submittedByName: string;
  verifiedByName: string | null;
  verifiedAt: string | null;
  reviewComment: string | null;
  evidence: EvidenceFile[];
};
