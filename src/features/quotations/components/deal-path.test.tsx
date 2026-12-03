import { cleanup, render, screen, within } from "@testing-library/react";
import { afterEach, describe, expect, it } from "vitest";

import { DealPath } from "@/features/quotations/components/deal-path";
import type { PathStep } from "@/features/quotations/path";

const steps: PathStep[] = [
  { key: "quoting", title: "Quoting", state: "done", detail: "03 Dec 10:05" },
  { key: "review", title: "Customer review", state: "current", detail: "Awaiting customer" },
  { key: "won", title: "Won", state: "upcoming", detail: "Pending" },
];

describe("DealPath", () => {
  afterEach(cleanup);

  it("marks the current step", () => {
    render(<DealPath steps={steps} paid={false} />);
    const items = within(screen.getByRole("list", { name: "Quotation path" })).getAllByRole(
      "listitem",
    );
    expect(items[1]).toHaveAttribute("aria-current", "step");
    expect(items[0]).not.toHaveAttribute("aria-current");
    expect(items[1]).toHaveTextContent("current stage");
  });

  it("does not claim progress on fulfilment that is not tracked", () => {
    render(<DealPath steps={steps} paid />);
    expect(screen.getByText("Payment confirmed")).toHaveTextContent("completed");
    expect(screen.getAllByText("Not tracked yet")).toHaveLength(4);
  });
});
