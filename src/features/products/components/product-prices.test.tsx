import { cleanup, render, screen, within } from "@testing-library/react";
import { afterEach, describe, expect, it } from "vitest";

import { ProductPrices } from "@/features/products/components/product-prices";

afterEach(cleanup);

describe("ProductPrices", () => {
  it("shows the current price, the old price and the change history", () => {
    render(
      <ProductPrices
        current={{ selling: 1300, selling_transport: null }}
        history={[
          {
            id: "2",
            priceType: "selling",
            oldFils: 1200,
            newFils: 1300,
            changedAt: "2026-12-03 10:15",
            changedByName: "Demo Admin",
          },
          {
            id: "1",
            priceType: "selling",
            oldFils: null,
            newFils: 1200,
            changedAt: "2026-11-01 09:00",
            changedByName: "Opening price",
          },
        ]}
      />,
    );

    const card = screen.getByRole("listitem");
    expect(card).toHaveTextContent(/13\.00/);
    expect(card).toHaveTextContent(/Old price: .*12\.00 \(\+8\.3%\)/);

    const rows = within(screen.getByRole("table")).getAllByRole("row");
    expect(rows).toHaveLength(3);
    expect(rows[1]).toHaveTextContent("Increased +8.3%");
    expect(rows[1]).toHaveTextContent("Demo Admin");
    expect(rows[2]).toHaveTextContent("First recorded");
    expect(screen.queryByText("Cost price")).not.toBeInTheDocument();
  });
});
