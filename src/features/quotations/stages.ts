import type { OrderStatus } from "@/features/orders/constants";
import type { PaymentStatus } from "@/features/payments/constants";
import type { CustomerResponse, QuotationStatus } from "@/features/quotations/constants";

/** Everything needed to place a quotation on its journey. Dates are "YYYY-MM-DD" (UAE time). */
export type QuotationProgressInput = {
  status: QuotationStatus;
  customerResponse: CustomerResponse | null;
  /** The 5-day validity period is over. */
  validityPassed: boolean;
  issueDate: string;
  submittedDate: string | null;
  decidedDate: string | null;
  respondedDate: string | null;
  order: { status: OrderStatus; createdDate: string; decidedDate: string | null } | null;
  /** The most recent payment attempt on the sales order. */
  payment: { status: PaymentStatus; submittedDate: string; verifiedDate: string | null } | null;
};

export type StageState = "done" | "current" | "attention" | "failed" | "upcoming";

export type QuotationStage = {
  key: "preparation" | "approval" | "acceptance" | "order" | "payment";
  title: string;
  state: StageState;
  statusText: string;
  /** When the stage was completed, stopped or last moved. */
  date: string | null;
};

export type QuotationProgress = {
  stages: QuotationStage[];
  /** 1-based number of the stage the quotation is at. */
  position: number;
  outcome: "in_progress" | "action_needed" | "stopped" | "completed";
  nextStep: string;
};

type Step = Omit<QuotationStage, "key" | "title">;

const TITLES: Record<QuotationStage["key"], string> = {
  preparation: "Quotation preparation",
  approval: "Manager approval",
  acceptance: "Customer acceptance",
  order: "Sales order approval",
  payment: "Payment",
};

const KEYS = Object.keys(TITLES) as QuotationStage["key"][];

const done = (statusText: string, date: string | null): Step => ({
  state: "done",
  statusText,
  date,
});

const at = (
  state: "current" | "attention" | "failed",
  statusText: string,
  date: string | null = null,
): Step => ({ state, statusText, date });

/** The stages passed so far, ending with the one the quotation is at, and what happens next. */
function walk(input: QuotationProgressInput): { steps: Step[]; nextStep: string } {
  const { status, customerResponse, validityPassed, order, payment } = input;

  if (status === "draft") {
    return validityPassed
      ? {
          steps: [at("failed", "Expired before submission", input.issueDate)],
          nextStep: "This draft can no longer be submitted. Create a new quotation.",
        }
      : {
          steps: [at("current", "Draft in preparation", input.issueDate)],
          nextStep: "Review the quotation and submit it for manager approval.",
        };
  }

  const steps: Step[] = [done("Submitted", input.submittedDate ?? input.issueDate)];

  if (status === "submitted") {
    steps.push(
      validityPassed
        ? at("failed", "Expired without a decision")
        : at("current", "Awaiting manager review", input.submittedDate),
    );
    return {
      steps,
      nextStep: validityPassed
        ? "The validity period has ended. Create a new quotation."
        : "A manager will approve or reject this quotation.",
    };
  }

  if (status === "rejected") {
    steps.push(at("failed", "Rejected by manager", input.decidedDate));
    return { steps, nextStep: "This quotation is closed. Create a revised quotation if needed." };
  }

  steps.push(done("Approved", input.decidedDate));

  if (customerResponse === "rejected") {
    steps.push(at("failed", "Declined by customer", input.respondedDate));
    return { steps, nextStep: "This quotation is closed. Follow up with the customer." };
  }

  if (customerResponse === null) {
    steps.push(
      validityPassed
        ? at("failed", "Validity expired")
        : at("current", "Awaiting customer response", input.decidedDate),
    );
    return {
      steps,
      nextStep: validityPassed
        ? "The customer can no longer accept this quotation. Create a new one."
        : "The customer will accept or reject this quotation in their portal.",
    };
  }

  steps.push(done("Accepted", input.respondedDate));

  if (!order || order.status === "draft") {
    steps.push(at("current", "Sales order being prepared", order?.createdDate ?? null));
    return { steps, nextStep: "The sales order will be sent to the manager for approval." };
  }

  if (order.status === "pending_approval") {
    steps.push(at("current", "Awaiting manager approval", order.createdDate));
    return { steps, nextStep: "A manager will review the sales order." };
  }

  if (order.status === "rejected") {
    steps.push(at("failed", "Rejected by manager", order.decidedDate));
    return { steps, nextStep: "The sales order was rejected. No payment will be requested." };
  }

  steps.push(done("Approved", order.decidedDate));

  if (order.status === "paid" || payment?.status === "verified") {
    steps.push(done("Payment received", payment?.verifiedDate ?? null));
    return { steps, nextStep: "All stages are complete. No further action is required." };
  }

  if (!payment) {
    steps.push(at("current", "Awaiting customer payment", order.decidedDate));
    return { steps, nextStep: "The customer has been sent a payment link in their chat." };
  }

  if (payment.status === "pending_verification") {
    steps.push(at("current", "Payment under verification", payment.submittedDate));
    return { steps, nextStep: "A manager will verify the payment evidence." };
  }

  steps.push(
    at(
      "attention",
      payment.status === "failed" ? "Payment failed" : "Payment rejected",
      payment.submittedDate,
    ),
  );
  return { steps, nextStep: "The customer needs to pay again using the payment link." };
}

/** Quotation journey: preparation, manager approval, acceptance, sales order, payment. */
export function buildQuotationProgress(input: QuotationProgressInput): QuotationProgress {
  const { steps, nextStep } = walk(input);
  const position = steps.length;
  const reached = steps[position - 1]?.state;

  const stages = KEYS.map((key, index): QuotationStage => {
    const step: Step = steps[index] ?? {
      state: "upcoming",
      statusText: reached === "failed" ? "Not reached" : "Pending",
      date: null,
    };
    return { key, title: TITLES[key], ...step };
  });

  const outcome =
    reached === "failed"
      ? "stopped"
      : reached === "attention"
        ? "action_needed"
        : reached === "done"
          ? "completed"
          : "in_progress";

  return { stages, position, outcome, nextStep };
}
