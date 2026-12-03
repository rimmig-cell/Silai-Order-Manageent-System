/**
 * Phone number as digits in international form, for duplicate matching. Local UAE numbers
 * ("050 123 4567") and international ones ("+971 50 123 4567", "00971501234567") normalise to
 * the same value. Not for display.
 */
export function normalizePhone(input: string): string {
  const trimmed = input.trim();
  let digits = trimmed.replace(/\D/g, "");

  if (digits.startsWith("00")) digits = digits.slice(2);
  else if (!trimmed.startsWith("+") && digits.startsWith("0")) digits = `971${digits.slice(1)}`;

  // "+971 (0)50 ..." keeps the national trunk zero; drop it.
  if (digits.startsWith("9710")) digits = `971${digits.slice(4)}`;
  return digits;
}
