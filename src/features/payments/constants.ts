export const PAYMENT_METHODS = ["card", "bank_transfer", "cheque", "pdc"] as const;
export type PaymentMethod = (typeof PAYMENT_METHODS)[number];

export const OFFLINE_METHODS = ["bank_transfer", "cheque", "pdc"] as const;
export type OfflineMethod = (typeof OFFLINE_METHODS)[number];

export const PAYMENT_METHOD_LABELS: Record<PaymentMethod, string> = {
  card: "Card (simulated demo)",
  bank_transfer: "Bank transfer",
  cheque: "Cheque",
  pdc: "Post-dated cheque (PDC)",
};

export const PAYMENT_STATUSES = ["pending_verification", "verified", "rejected", "failed"] as const;
export type PaymentStatus = (typeof PAYMENT_STATUSES)[number];

export const PAYMENT_STATUS_LABELS: Record<PaymentStatus, string> = {
  pending_verification: "Awaiting verification",
  verified: "Verified",
  rejected: "Rejected",
  failed: "Failed",
};

export const CARD_OUTCOMES = ["succeeded", "declined", "insufficient_funds"] as const;
export type CardOutcome = (typeof CARD_OUTCOMES)[number];

/**
 * The simulated checkout's test scenarios. The numbers are the publicly documented Stripe TEST
 * numbers and are shown as read-only demo text; they are never submitted, processed or stored.
 */
export const CARD_SCENARIOS: Record<
  CardOutcome,
  { label: string; description: string; demoNumber: string; failureReason: string | null }
> = {
  succeeded: {
    label: "Payment succeeds",
    description: "The simulated payment is approved.",
    demoNumber: "4242 4242 4242 4242",
    failureReason: null,
  },
  declined: {
    label: "Card declined",
    description: "The simulated bank declines the payment.",
    demoNumber: "4000 0000 0000 0002",
    failureReason: "Your card was declined (simulated).",
  },
  insufficient_funds: {
    label: "Insufficient funds",
    description: "The simulated card has too little balance.",
    demoNumber: "4000 0000 0000 9995",
    failureReason: "Your card has insufficient funds (simulated).",
  },
};

export const PAYMENT_METHOD_HELP: Record<PaymentMethod, string> = {
  card: "Pay instantly with the simulated Stripe-style checkout. No real card is used.",
  bank_transfer: "Transfer the amount to Silal, then upload your transfer slip to be verified.",
  cheque: "Pay by cheque and upload a photo or scan of it to be verified.",
  pdc: "Pay with a post-dated cheque and upload a copy of it to be verified.",
};
