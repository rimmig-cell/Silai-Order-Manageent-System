import { act, cleanup, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";

const add = vi.hoisted(() => vi.fn());
vi.mock("@/features/customers/contact-actions", () => ({ addContactAction: add }));

import { AddContactForm } from "@/features/customers/components/profile/add-contact-form";

afterEach(cleanup);

describe("AddContactForm", () => {
  it("keeps what was typed and shows the error on its field", async () => {
    add.mockResolvedValue({
      status: "error",
      fieldErrors: { phone: ["This is already the main contact's number."] },
      values: { name: "Aisha", phone: "050 555 0101", language: "Arabic" },
    });
    render(<AddContactForm customerId="c1" />);
    fireEvent.click(screen.getByText("Add contact"));
    await act(async () => {
      fireEvent.click(screen.getByRole("button", { name: "Save contact", hidden: true }));
    });

    expect(add.mock.calls[0]?.[0]).toBe("c1");
    const phone = screen.getByRole("textbox", { name: /^Phone/, hidden: true });
    expect(phone).toHaveAccessibleDescription(/main contact/);
    expect(phone).toHaveValue("050 555 0101");
    expect(screen.getByRole("combobox", { name: /Language/, hidden: true })).toHaveValue("Arabic");
  });
});
