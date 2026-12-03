import { cleanup, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it } from "vitest";

import { Pagination } from "@/components/ui/pagination";
import { pageInfo } from "@/lib/pagination";

describe("Pagination", () => {
  afterEach(cleanup);

  it("shows the range and links to other pages, keeping other parameters", () => {
    render(
      <Pagination
        info={pageInfo(25, 2)}
        pathname="/manager/quotations"
        searchParams={{ pending: "2", decided: "2" }}
        param="decided"
        label="Decided quotations"
      />,
    );
    expect(screen.getByText("Showing 11–20 of 25")).toBeInTheDocument();
    expect(screen.getByRole("link", { name: "Page 2" })).toHaveAttribute("aria-current", "page");
    expect(screen.getByRole("link", { name: "Next" })).toHaveAttribute(
      "href",
      "/manager/quotations?pending=2&decided=3",
    );
  });

  it("disables Previous on the first page", () => {
    render(<Pagination info={pageInfo(25, 1)} pathname="/a" searchParams={{}} label="Rows" />);
    expect(screen.queryByRole("link", { name: "Previous" })).not.toBeInTheDocument();
  });

  it("can stay hidden when there is only one page", () => {
    const { container } = render(
      <Pagination
        info={pageInfo(3, 1)}
        pathname="/a"
        searchParams={{}}
        label="Rows"
        hideWhenSingle
      />,
    );
    expect(container).toBeEmptyDOMElement();
  });
});
