import { act, cleanup, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";

const create = vi.hoisted(() => vi.fn());

vi.mock("@/features/leads/actions", () => ({ createLeadAction: create }));
vi.mock("next/link", () => ({
  default: ({ href, children, ...rest }: { href: string; children: React.ReactNode }) => (
    <a href={href} {...rest}>
      {children}
    </a>
  ),
}));

import { LeadForm } from "@/features/leads/components/lead-form";

afterEach(cleanup);

describe("LeadForm", () => {
  it("shows duplicate errors on the field and keeps what was typed and selected", async () => {
    const consoleError = vi.spyOn(console, "error");
    create.mockResolvedValue({
      status: "error",
      message: "This looks like a duplicate. Check the highlighted fields.",
      fieldErrors: { phone: ["This phone number already belongs to customer CUS-0001."] },
      values: { name: "My New Farm", phone: "050 555 0101", emirate: "Dubai", source: "website" },
    });
    render(<LeadForm />);
    expect(screen.queryByRole("textbox", { name: /Contact person/ })).not.toBeInTheDocument();

    await act(async () => {
      fireEvent.click(screen.getByRole("button", { name: "Create lead" }));
    });

    expect(screen.getByRole("alert")).toHaveTextContent("duplicate");
    const phone = screen.getByRole("textbox", { name: /^Phone/ });
    expect(phone).toHaveAttribute("aria-invalid", "true");
    expect(phone).toHaveAccessibleDescription(/already belongs to customer CUS-0001/);
    expect(phone).toHaveValue("050 555 0101");
    expect(screen.getByRole("textbox", { name: /Farm, company or farmer name/ })).toHaveValue(
      "My New Farm",
    );
    expect(screen.getByRole("combobox", { name: /Emirate/ })).toHaveValue("Dubai");
    expect(screen.getByRole("combobox", { name: /Lead source/ })).toHaveValue("website");
    // React reports misuse such as a spread "key" prop through console.error.
    expect(consoleError).not.toHaveBeenCalled();
    consoleError.mockRestore();
  });
});
