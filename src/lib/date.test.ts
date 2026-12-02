import { describe, expect, it } from "vitest";

import { addDays, formatDate, formatDateTime, todayInDubai } from "@/lib/date";

describe("addDays", () => {
  it("adds days within a month", () => {
    expect(addDays("2026-12-01", 5)).toBe("2026-12-06");
  });

  it("crosses month and year boundaries", () => {
    expect(addDays("2026-12-29", 5)).toBe("2027-01-03");
    expect(addDays("2026-01-30", 5)).toBe("2026-02-04");
  });

  it("handles leap years", () => {
    expect(addDays("2028-02-27", 5)).toBe("2028-03-03");
  });
});

describe("todayInDubai", () => {
  it("uses UAE time (UTC+4), not UTC", () => {
    // 21:00 UTC on the 1st is already 01:00 on the 2nd in the UAE.
    expect(todayInDubai(new Date("2026-12-01T21:00:00Z"))).toBe("2026-12-02");
    expect(todayInDubai(new Date("2026-12-01T10:00:00Z"))).toBe("2026-12-01");
  });
});

describe("formatDateTime", () => {
  it("formats a date and 24-hour time", () => {
    expect(formatDateTime("2026-12-05 14:35")).toBe("5 Dec 2026, 14:35");
  });

  it("falls back to the date alone", () => {
    expect(formatDateTime("2026-12-05")).toBe("5 Dec 2026");
  });
});

describe("formatDate", () => {
  it("formats an ISO date for display", () => {
    expect(formatDate("2026-12-05")).toBe("5 Dec 2026");
  });
});
