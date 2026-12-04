import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";

vi.mock("@/features/quotations/actions", () => ({ createQuotationAction: vi.fn() }));

import { QuotationForm } from "@/features/quotations/components/quotation-form";

afterEach(cleanup);

const renderForm = () =>
  render(<QuotationForm customers={[]} products={[]} deliveryMethods={[]} />);

describe("QuotationForm product rows", () => {
  it("shows price before quantity, then the total", () => {
    renderForm();
    const price = screen.getByText("Price");
    const quantity = screen.getByText("Quantity");
    const total = screen.getAllByText("Total")[0];
    expect(price.compareDocumentPosition(quantity)).toBe(Node.DOCUMENT_POSITION_FOLLOWING);
    expect(quantity.compareDocumentPosition(total as Node)).toBe(Node.DOCUMENT_POSITION_FOLLOWING);
  });

  it("removes a row with an icon button that still has a name", () => {
    renderForm();
    expect(screen.getByRole("button", { name: "Remove product 1" })).toBeEnabled();
    fireEvent.click(screen.getByRole("button", { name: "Add product" }));
    const second = screen.getByRole("button", { name: "Remove product 2" });
    expect(second).toHaveTextContent("");
    fireEvent.click(second);
    expect(screen.queryByRole("button", { name: "Remove product 2" })).not.toBeInTheDocument();
  });

  it("empties the only row when it is removed", () => {
    renderForm();
    const quantity = () => screen.getByRole("textbox", { name: "Quantity" });
    fireEvent.change(quantity(), { target: { value: "7" } });
    fireEvent.click(screen.getByRole("button", { name: "Remove product 1" }));
    expect(quantity()).toHaveValue("1");
    expect(screen.getAllByRole("button", { name: /Remove product/ })).toHaveLength(1);
  });
});
