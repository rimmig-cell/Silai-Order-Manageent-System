// Dates are ISO "YYYY-MM-DD" strings. The business runs on UAE time (Asia/Dubai).

const DUBAI = "Asia/Dubai";

/** Today's date in the UAE as YYYY-MM-DD. */
export function todayInDubai(now: Date = new Date()): string {
  // The en-CA locale formats dates as YYYY-MM-DD.
  return new Intl.DateTimeFormat("en-CA", { timeZone: DUBAI }).format(now);
}

/** Adds whole days to a YYYY-MM-DD date (calendar arithmetic, no timezone drift). */
export function addDays(isoDate: string, days: number): string {
  const date = new Date(`${isoDate}T00:00:00Z`);
  date.setUTCDate(date.getUTCDate() + days);
  return date.toISOString().slice(0, 10);
}

/** "2026-12-05 14:35" (UAE time, as stored text) -> "5 Dec 2026, 14:35". */
export function formatDateTime(value: string): string {
  const [date, time = ""] = value.split(" ");
  return time ? `${formatDate(date)}, ${time}` : formatDate(date);
}

const SHORT_MONTHS = [
  "Jan",
  "Feb",
  "Mar",
  "Apr",
  "May",
  "Jun",
  "Jul",
  "Aug",
  "Sep",
  "Oct",
  "Nov",
  "Dec",
];

/** "2026-12-03 09:12" -> "03 Dec 09:12". */
export function shortTime(value: string): string {
  const [date = "", time = ""] = value.split(" ");
  const [, month = "", day = ""] = date.split("-");
  return `${day} ${SHORT_MONTHS[Number(month) - 1] ?? ""} ${time}`.trim();
}

/** "2026-12-05" -> "5 Dec 2026". */
export function formatDate(isoDate: string): string {
  return new Intl.DateTimeFormat("en-GB", {
    day: "numeric",
    month: "short",
    year: "numeric",
    timeZone: "UTC",
  }).format(new Date(`${isoDate}T00:00:00Z`));
}
