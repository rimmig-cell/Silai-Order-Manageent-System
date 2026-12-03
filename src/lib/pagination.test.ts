import { describe, expect, it } from "vitest";

import { pageHref, pageInfo, pageNumbers, paginate, parsePage } from "@/lib/pagination";

describe("parsePage", () => {
  it.each([
    ["3", 3],
    [undefined, 1],
    ["0", 1],
    ["-2", 1],
    ["abc", 1],
    ["1.5", 1],
    [["2", "3"], 1],
  ])("reads %j as %i", (value, expected) => {
    expect(parsePage(value)).toBe(expected);
  });
});

describe("pageInfo and paginate", () => {
  const rows = Array.from({ length: 23 }, (_, index) => index + 1);

  it("returns the requested slice", () => {
    const { items, info } = paginate(rows, 2);
    expect(items).toEqual(rows.slice(10, 20));
    expect(info).toMatchObject({ page: 2, pageCount: 3, from: 11, to: 20, total: 23 });
  });

  it("clamps a page past the end to the last page", () => {
    expect(paginate(rows, 99).items).toEqual([21, 22, 23]);
  });

  it("handles no rows", () => {
    expect(pageInfo(0, 4)).toMatchObject({ page: 1, pageCount: 1, from: 0, to: 0, offset: 0 });
  });
});

describe("pageNumbers", () => {
  it("lists every page when there are few", () => {
    expect(pageNumbers(1, 3)).toEqual([1, 2, 3]);
  });

  it("marks gaps in long ranges", () => {
    expect(pageNumbers(6, 12)).toEqual([1, null, 5, 6, 7, null, 12]);
  });
});

describe("pageHref", () => {
  it("keeps other parameters and drops page 1", () => {
    expect(pageHref("/a", { tab: "deals", page: "3" }, "page", 2)).toBe("/a?tab=deals&page=2");
    expect(pageHref("/a", { page: "3" }, "page", 1)).toBe("/a");
    expect(pageHref("/a", { pending: "2" }, "decided", 2)).toBe("/a?pending=2&decided=2");
  });
});
