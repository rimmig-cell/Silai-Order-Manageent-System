import { cleanup, render, screen, within } from "@testing-library/react";
import { afterEach, describe, expect, it } from "vitest";

import { DealPath } from "@/features/quotations/components/deal-path";
import type { PathStep } from "@/features/quotations/path";

const steps: PathStep[] = [
  { key: "quoting", title: "Deal setup", state: "done", detail: "03 Dec 10:05" },
  { key: "review", title: "Customer review", state: "current", detail: "Awaiting customer" },
  { key: "won", title: "Won", state: "upcoming", detail: "Pending" },
];

describe("DealPath", () => {
  afterEach(cleanup);

  it("marks the current step", () => {
    render(<DealPath steps={steps} />);
    const items = within(screen.getByRole("list", { name: "Deal path" })).getAllByRole("listitem");
    expect(items[1]).toHaveAttribute("aria-current", "step");
    expect(items[0]).not.toHaveAttribute("aria-current");
    expect(items[1]).toHaveTextContent("current stage");
  });

  it("ends at Won, with no fulfilment steps after it", () => {
    render(<DealPath steps={steps} />);
    const items = screen.getAllByRole("listitem");
    expect(items).toHaveLength(steps.length);
    expect(items.at(-1)).toHaveTextContent("Won");
    expect(screen.queryByText("Fulfilment")).not.toBeInTheDocument();
  });
});
