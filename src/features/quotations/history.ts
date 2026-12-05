// Every step of the sales process for one deal: which are done, where it is now and what remains.
// Times are "YYYY-MM-DD HH:MM" strings in UAE time.

import type { OrderStatus } from "@/features/orders/constants";
import type { PaymentStatus } from "@/features/payments/constants";
import type { CustomerResponse, QuotationStatus } from "@/features/quotations/constants";

export type DealFacts = {
  leadCreatedAt: string | null;
  leadQualifiedAt: string | null;
  status: QuotationStatus;
  validityPassed: boolean;
  createdAt: string;
  createdBy: string;
  submittedAt: string | null;
  decidedAt: string | null;
  decidedBy: string | null;
  response: CustomerResponse | null;
  respondedAt: string | null;
  respondedBy: string | null;
  order: {
    number: string;
    status: OrderStatus;
    createdAt: string;
    decidedAt: string | null;
    decidedBy: string | null;
  } | null;
  /** The most recent payment attempt. */
  payment: {
    status: PaymentStatus;
    method: string;
    submittedAt: string;
    verifiedAt: string | null;
    verifiedBy: string | null;
    receiptNumber: string | null;
  } | null;
};

export type HistoryState = "done" | "current" | "attention" | "failed" | "remaining";

export type HistoryStep = {
  key: string;
  title: string;
  state: HistoryState;
  /** What happened, what is awaited, or what is still to come. */
  detail: string;
  at: string | null;
};

type Definition = {
  key: string;
  title: string;
  done: boolean;
  at: string | null;
  /** Shown once done. */
  result: string;
  /** Shown while the deal is waiting here. */
  waiting: string;
  /** Set when the deal cannot (yet) get past this step. */
  problem?: { state: "failed" | "attention"; text: string } | null;
};

const failed = (text: string) => ({ state: "failed" as const, text });

function definitions(facts: DealFacts): Definition[] {
  const { order, payment, response, status } = facts;
  const by = (name: string | null) => (name ? ` by ${name}` : "");
  const submitted = status !== "draft";
  const approved = status === "approved";
  const orderApproved = order?.status === "approved" || order?.status === "paid";
  const paid = order?.status === "paid" || payment?.status === "verified";
  const paymentSent =
    paid || payment?.status === "pending_verification" || payment?.status === "verified";

  return [
    {
      key: "enquiry",
      title: "Enquiry received",
      done: true,
      at: facts.leadCreatedAt,
      result: facts.leadCreatedAt ? "Recorded as a new lead" : "Existing customer",
      waiting: "",
    },
    {
      key: "qualified",
      title: "Customer qualified",
      done: true,
      at: facts.leadQualifiedAt,
      result: facts.leadQualifiedAt ? "Lead became a customer" : "Existing customer",
      waiting: "",
    },
    {
      key: "prepared",
      title: "Deal created",
      done: true,
      at: facts.createdAt,
      result: `Created by ${facts.createdBy}`,
      waiting: "",
    },
    {
      key: "submitted",
      title: "Submitted for approval",
      done: submitted,
      at: facts.submittedAt,
      result: "Sent to the manager",
      waiting: "Waiting for the draft to be submitted",
      problem: facts.validityPassed ? failed("Expired before it was submitted") : null,
    },
    {
      key: "approval",
      title: "Manager approval",
      done: approved,
      at: facts.decidedAt,
      result: `Approved${by(facts.decidedBy)} and sent to the customer`,
      waiting: "Waiting for the manager's decision",
      problem:
        status === "rejected"
          ? failed(`Rejected${by(facts.decidedBy)}`)
          : facts.validityPassed
            ? failed("Expired without a decision")
            : null,
    },
    {
      key: "acceptance",
      title: "Customer acceptance",
      done: response === "accepted",
      at: facts.respondedAt,
      result: `Accepted${by(facts.respondedBy)}`,
      waiting: "Waiting for the customer to accept or reject",
      problem:
        response === "rejected"
          ? failed(`Declined${by(facts.respondedBy)}`)
          : facts.validityPassed
            ? failed("Expired without an answer")
            : null,
    },
    {
      key: "order",
      title: "Sales order created",
      done: order !== null && order.status !== "draft",
      at: order?.createdAt ?? null,
      result: order ? `${order.number} raised` : "",
      waiting: "The sales order is being prepared",
    },
    {
      key: "order-approval",
      title: "Sales order approval",
      done: orderApproved,
      at: order?.decidedAt ?? null,
      result: `Approved${by(order?.decidedBy ?? null)}; payment link sent`,
      waiting: "Waiting for the manager to approve the order",
      problem: order?.status === "rejected" ? failed("The sales order was rejected") : null,
    },
    {
      key: "payment",
      title: "Payment submitted",
      done: paymentSent,
      at: paymentSent ? (payment?.submittedAt ?? null) : null,
      result: payment ? `Paid by ${payment.method.toLowerCase()}` : "Paid",
      waiting: "Waiting for the customer to pay",
      problem:
        payment?.status === "rejected" || payment?.status === "failed"
          ? { state: "attention", text: "The last payment did not go through; awaiting a new one" }
          : null,
    },
    {
      key: "won",
      title: "Payment confirmed (Won)",
      done: paid,
      at: payment?.verifiedAt ?? null,
      result: payment?.receiptNumber
        ? `Receipt ${payment.receiptNumber} issued${by(payment.verifiedBy)}`
        : "Payment received",
      waiting: "Waiting for the payment to be verified",
    },
  ];
}

export function buildDealHistory(facts: DealFacts) {
  let blocked: HistoryState | null = null;

  const steps = definitions(facts).map((step): HistoryStep => {
    const base = { key: step.key, title: step.title };
    if (!blocked && step.done) return { ...base, state: "done", detail: step.result, at: step.at };
    if (!blocked) {
      const state = step.problem?.state ?? "current";
      blocked = state;
      return { ...base, state, detail: step.problem?.text ?? step.waiting, at: null };
    }
    return {
      ...base,
      state: "remaining",
      detail: blocked === "failed" ? "Will not happen" : "Still to come",
      at: null,
    };
  });

  const completed = steps.filter((step) => step.state === "done").length;
  return {
    steps,
    completed,
    total: steps.length,
    remaining: steps.length - completed,
    closed: blocked === "failed",
  };
}
