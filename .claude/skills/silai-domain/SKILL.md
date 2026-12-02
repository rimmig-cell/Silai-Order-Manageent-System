---
name: silai-domain
description: Domain knowledge for a tailoring (silai) shop — order lifecycle and allowed status transitions, garment types, measurement fields, trial/alteration flow, advance and balance payments, Indian conventions (INR/paise, 10-digit mobiles, IST dates). Use when modelling data, naming things, or writing business rules for orders, customers, measurements or payments.
---

# Silai (tailoring) domain

## Glossary

| Term        | Meaning                                                                |
| ----------- | ---------------------------------------------------------------------- |
| Silai       | Stitching/tailoring                                                    |
| Karigar     | Tailor/craftsman who stitches the garment (future "staff" feature)     |
| Naap        | Measurements                                                           |
| Trial       | Customer fitting before final delivery                                 |
| Alteration  | Re-work after trial, or a standalone alteration job                    |
| Advance     | Amount paid at booking; **balance** = total − advance − later payments |
| Fall & Pico | Saree edge finishing service                                           |

## Order lifecycle (`src/features/orders/constants.ts`)

`PENDING → CUTTING → STITCHING → TRIAL → (ALTERATION → TRIAL)* → READY → DELIVERED`
`CANCELLED` is reachable from any state before `DELIVERED`. `DELIVERED` is terminal.
When adding transition validation, encode allowed transitions in one map and unit-test it.

## Data rules

- Order number: `SL-0001` sequential, shown on the customer slip. Internal `id` is opaque.
- Money in **integer paise**; display with `formatINR`. Advance ≤ total (enforced in schema).
- Dates are ISO `YYYY-MM-DD`; business timezone **Asia/Kolkata**. Trial date ≤ delivery date.
- Phone: Indian 10-digit mobile `^[6-9]\d{9}$`, stored without `+91`; unique per customer.
- Measurements are in **inches**, per customer **per garment type**, versioned by `takenOn`
  (keep history; latest wins). Fields: chest, waist, hip, shoulder, sleeveLength, armhole,
  neckFront, neckBack, length, inseam.
- An order can reference the measurement snapshot used, so later re-measurements don't change
  old orders.

## Likely upcoming features

Payments ledger (multiple part-payments, receipts), karigar assignment and piece-rate wages,
WhatsApp/SMS "order ready" notifications, printable order slip, delivery calendar,
auth with roles (owner, staff).
