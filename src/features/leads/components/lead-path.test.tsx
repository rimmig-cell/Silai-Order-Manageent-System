import { cleanup, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it } from "vitest";

import { LeadPath } from "@/features/leads/components/lead-path";

afterEach(cleanup);

const steps = () => screen.getAllByRole("listitem");

describe("LeadPath", () => {
  it("shows three stages with New as the current one", () => {
    render(<LeadPath status="new" />);
    expect(steps()).toHaveLength(3);
    expect(steps()[0]).toHaveAttribute("aria-current", "step");
    expect(steps()[1]).toHaveTextContent("not started");
    expect(steps()[2]).toHaveTextContent("Qualified / Disqualified");
  });

  it("marks New completed once in progress", () => {
    render(<LeadPath status="in_progress" />);
    expect(steps()[0]).toHaveTextContent("completed");
    expect(steps()[1]).toHaveAttribute("aria-current", "step");
  });

  it.each([
    ["qualified", "Qualified"],
    ["disqualified", "Disqualified"],
  ] as const)("ends on %s", (status, label) => {
    render(<LeadPath status={status} />);
    expect(steps()[2]).toHaveAttribute("aria-current", "step");
    expect(steps()[2]).toHaveTextContent(label);
    expect(steps()[2]).not.toHaveTextContent("Qualified / Disqualified");
  });
});
