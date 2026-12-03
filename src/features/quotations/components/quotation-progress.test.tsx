import { cleanup, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it } from "vitest";

import { QuotationProgressTracker } from "@/features/quotations/components/quotation-progress";
import { buildQuotationProgress } from "@/features/quotations/stages";

afterEach(cleanup);

describe("QuotationProgressTracker", () => {
  it("shows five stages and marks where the quotation is now", () => {
    render(
      <QuotationProgressTracker
        progress={buildQuotationProgress({
          status: "submitted",
          customerResponse: null,
          validityPassed: false,
          issueDate: "2026-12-01",
          submittedDate: "2026-12-02",
          decidedDate: null,
          respondedDate: null,
          order: null,
          payment: null,
        })}
      />,
    );

    const steps = screen.getAllByRole("listitem");
    expect(steps).toHaveLength(5);
    expect(steps[0]).toHaveTextContent("completed");
    expect(steps[1]).toHaveAttribute("aria-current", "step");
    expect(steps[1]).toHaveTextContent("Awaiting manager review");
    expect(steps[2]).toHaveTextContent("not started");
    expect(screen.getByText("Stage 2 of 5: Manager approval")).toBeInTheDocument();
    expect(screen.getByText("In progress")).toBeInTheDocument();
  });
});
