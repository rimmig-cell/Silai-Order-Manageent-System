// Defence in depth for "never process or store real card details".
// The simulated checkout never submits card numbers, but if anything that looks like a real card
// number (13-19 digits that pass the Luhn check) ever reaches a server action, it is refused.

function passesLuhn(digits: string): boolean {
  let sum = 0;
  let double = false;
  for (let index = digits.length - 1; index >= 0; index--) {
    let value = Number(digits[index]);
    if (double) {
      value *= 2;
      if (value > 9) value -= 9;
    }
    sum += value;
    double = !double;
  }
  return sum % 10 === 0;
}

/** True if the text contains a plausible payment card number (spaces and dashes allowed). */
export function containsCardNumber(text: string, minDigits = 13): boolean {
  const runs = text.match(/\d(?:[ -]?\d){12,18}/g) ?? [];
  return runs.some((run) => {
    const digits = run.replace(/\D/g, "");
    return digits.length >= minDigits && digits.length <= 19 && passesLuhn(digits);
  });
}
