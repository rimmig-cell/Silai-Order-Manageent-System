// Money is always integer fils (1 AED = 100 fils). Convert only at the edges (forms / display).

const AED_INPUT = /^\d{1,7}(\.\d{1,2})?$/;

/** "12.5" -> 1250. Returns null for anything that isn't a plain AED amount. No floats involved. */
export function aedToFils(input: string): number | null {
  const value = input.trim();
  if (!AED_INPUT.test(value)) return null;
  const [whole, fraction = ""] = value.split(".");
  return Number(whole) * 100 + Number(fraction.padEnd(2, "0"));
}

/** 1250 -> "12.50" (for editing in a form field). */
export function filsToAedInput(fils: number): string {
  return `${Math.trunc(fils / 100)}.${String(fils % 100).padStart(2, "0")}`;
}

const aedFormatter = new Intl.NumberFormat("en-AE", { style: "currency", currency: "AED" });

/** 1250 -> "AED 12.50" */
export function formatAED(fils: number): string {
  return aedFormatter.format(fils / 100);
}
