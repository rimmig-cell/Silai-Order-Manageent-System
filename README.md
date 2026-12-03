# Silal Sales-to-Cash (prototype)

A simple, Silal-inspired sales-to-cash prototype: customers, products and pricing, and
quotations with manager approval. Fictional demo data only; not an official Silal product.

Built with Next.js 16 (App Router, Cache Components), React 19, TypeScript, Tailwind CSS v4,
shadcn/ui, Zod and PostgreSQL (`pg`, direct SQL, no ORM).

## Portals and permissions

| Portal   | Can                                                     | Cannot                    |
| -------- | ------------------------------------------------------- | ------------------------- |
| Admin    | Manage products, pricing and customers                  | -                         |
| User     | View products/customers, create quotations, submit them | Manage products/customers |
| Manager  | View submitted quotations, approve or reject            | -                         |
| Customer | View their own approved quotations; accept or reject    | See anyone else's data    |

Roles are enforced on the server (`requireRole()` in `src/server/auth/session.ts`) in each
portal layout, page and (from step 2) Server Action. The proxy only does a quick cookie check.

## Build progress

1. Homepage, authentication, role-based access - done
2. Admin portal: products, pricing, customers, delivery charges - done
   (User portal has read-only product/customer lists; cost prices are Admin-only)
3. User portal: quotations (delivery charges, 5-day validity, 5% VAT) - done
   (draft or submit for approval; prices recalculated server-side; users see only their own)
4. Manager portal: quotation review, approve/reject - done
   (rejection needs a reason; each quotation is decided once; approval needs a valid quotation)
5. Customer portal: approved quotations, accept/reject - done
   (own quotations only; response, name and time recorded; accepted = eligible for sales order)

## Demo walkthrough

1. **Admin** (demo login): add a product or customer, change a delivery charge.
2. **User**: New quotation -> pick a customer, delivery method and products -> Submit for approval.
3. **Manager**: Quotations -> open the submitted quotation -> Approve, or Reject with a reason.
4. **User**: open the quotation to see the decision and the manager's comment.
5. **Customer** (demo login): open an approved quotation -> **Accept Quotation** or **Reject Quotation**.
6. **User / Manager**: the quotation now shows who answered and when. Accepted quotations are
   marked **Eligible for sales order creation**.

Rules: seedlings use the with-transport price for delivery and the base price for collection;
VAT is 5% on goods plus the delivery charge; a quotation is valid for 5 days from its issue date
(sample quotations are issued when you run `npm run db:seed`, so they expire 5 days later).

## Getting started

Requires Node.js 20.9+ (22 recommended) and a local PostgreSQL.

```powershell
npm install
Copy-Item .env.example .env.local   # then edit DATABASE_URL
npm run db:migrate                  # create tables
npm run db:seed                     # add fictional demo users
npm run dev
```

Open http://localhost:3000 and choose a portal. Each portal has a one-click **Demo login**, or
sign in manually (password `Demo@12345`):

| Portal   | Email                       |
| -------- | --------------------------- |
| Admin    | admin@demo.silal.example    |
| User     | user@demo.silal.example     |
| Manager  | manager@demo.silal.example  |
| Customer | customer@demo.silal.example |

## Customer portal

**Sign in.** On the Customer login page, pick your company from the **dropdown of customers** and
press **Open my quotations**. A login is created automatically the first time a customer is
picked (a new customer added by an Admin works straight away). This is passwordless, so it is
**demo mode** and is controlled by `DEMO_LOGIN_ENABLED`; set it to `false` and the portal asks for
email and password instead. "Use email and password instead" is always available under the dropdown.

**Chat.** After signing in the customer lands in a WhatsApp-style chat with the "Silal Sales
Assistant", personalised to whoever signed in: a time-of-day greeting by name, their company and
only their own quotations. The assistant presents **one quotation at a time**: a details card
(items, delivery, 5% VAT, total, validity) and then the question with **Accept Quotation** /
**Reject Quotation** reply buttons. **It then waits for the customer to click**; it never answers
for them and only moves to the next quotation after an answer. A rejection asks for an optional
reason, and the assistant confirms what was recorded. Earlier answers appear as history.
"All quotations" is a plain list view and each card links to a full details page.

**Live updates.** The chat checks `GET /api/customer/chat` every 4 seconds while the tab is
visible, so it follows what happens elsewhere without a refresh:

- a quotation a manager approves while the chat is open appears straight away (or is queued
  behind the one being decided);
- a quotation answered in another window or device closes its question;
- a quotation that expires while open disables Accept (Reject stays available);
- the header shows "online · live updates" or "reconnecting…", and a signed-out session is
  announced in the chat.

The endpoint returns only the signed-in customer's own approved quotations (no internal notes),
answers 401 to everyone else and is never cached.

**Leads (User portal only).** A sales user records a prospective customer with **New lead** (on
Leads, Customers or the overview). A lead follows a fixed path: **New → In progress → Qualified or
Disqualified**. Stages cannot be skipped or reopened, disqualifying needs a reason, and every move
is kept in the stage history. Qualifying creates the customer record. Duplicates are blocked on
phone (any format), email, and name within the same emirate, against all customers and open leads;
disqualified leads do not block a new enquiry. Each user sees only their own leads (migration 013).

**Product price history.** Prices are child records of a product (`product_prices`, migration
014): each change stores the old price, the new price, who made it and when. Users open a product
from **Products** to see current, old and new selling prices (read-only, never cost). Admins see
the same, including cost, below the product edit form. History starts when migration 014 runs:
existing products get their then-current prices as the opening entry.

**Quotation progress (User portal only).** Opening a quotation shows a five-stage tracker at the
top: **Quotation preparation → Manager approval → Customer acceptance → Sales order approval →
Payment**, with the current stage, completion dates and the next step. Rejected, declined and
expired quotations show where they stopped; a rejected or failed payment shows "Action needed".

**Customer history and chat (User portal).** In **Customers**, a sales user opens a customer to see
their profile, the quotations the user prepared for them and the customer's order history
(read-only, never cost or margin). **Chat with customer** opens the same WhatsApp-style screen the
customer uses. Messages are stored in the `customer_messages` table (migration 012), one thread per
customer. The customer sees the sales team's messages in their own chat as soon as they sign in
(or within 4 seconds if already open) and can reply from the message box at the bottom; the user
sees replies live through `GET /api/user/customers/[customerId]/messages`, which is only served to
sales users. A customer can only ever read and write their own thread.

**Rules and data**

- A customer login is linked to exactly **one** customer record (`users.customer_id`, enforced by
  the database). A customer only ever sees that customer's quotations, and only once a manager has
  **approved** them. Sales notes and the manager's comment are hidden from customers.
- Accepting or rejecting is final. PostgreSQL stores the response, the responder's name, the date
  and time (shown in UAE time) and an optional comment.
- Accepting is only possible while the quotation is still valid (5 days from issue). Rejecting is
  always possible.
- `quotations.sales_order_eligible` is a database-generated flag: true only when the quotation is
  approved by a manager **and** accepted by the customer. Sales order creation itself is not built.

## Sales orders and payments

**Sales order (Manager).** When a customer accepts a quotation, a sales order is created in the
same database transaction (so an accepted quotation always has one) and sent to the Manager. It
carries the products, quantities, prices, delivery charge and VAT, and snapshots each product's
cost to calculate **gross margin** (goods subtotal minus cost; delivery and VAT excluded; orders
under 15% are flagged). Only the Manager sees cost and margin. The Manager approves or rejects
(a reason is required to reject), and every change is written to an append-only history.

**Payment link in the chat.** There is no separate Finance portal. As soon as the Manager approves
the order, the customer's WhatsApp-style chat (live, no refresh) shows:
_"Sales order SO-... has been approved ... tap the payment link below"_ with a **Pay now** link.
The chat then follows the payment: _waiting for verification_, _payment rejected (with the
reason) + a fresh link_, and finally _payment confirmed + receipt download_.

**Paying.** The link opens a payment page with four methods:

- **Card (simulated Stripe-style demo).** Clearly labelled as a demo. It is not connected to
  Stripe or any bank, and card details are never collected, sent or stored: the card fields are
  read-only demo values with no form name, and only the chosen test scenario (succeeds / declined
  / insufficient funds) is submitted. Any request containing something that looks like a real
  card number is refused. A success is confirmed instantly by the demo gateway; a failure can be
  retried.
- **Bank transfer, cheque, PDC.** Need a reference and proof of payment (PDF, PNG or JPEG, up to
  5 MB, checked by the file's real content and stored in PostgreSQL). A cheque must be dated today
  or earlier; a PDC must be post-dated. The **Manager** reviews these under _Payments_: open the
  evidence, then verify or reject (a reason is required to reject).
- Only **one live payment per order** is allowed (enforced by the database). Verified payments
  get a receipt number and a downloadable **PDF receipt**, available to the paying customer, the
  Manager and Admin.

## Environment variables

Set in `.env.local` (git-ignored; template in `.env.example`). Server-only: nothing here is
exposed to the browser.

| Variable             | Purpose                                                                                  |
| -------------------- | ---------------------------------------------------------------------------------------- |
| `DATABASE_URL`       | `postgresql://USER:PASSWORD@HOST:PORT/DATABASE`                                          |
| `DATABASE_SSL`       | `true` if your hosted database requires SSL (most do), else `false`                      |
| `DEMO_LOGIN_ENABLED` | `false` disables one-click demo logins and the customer dropdown (do this in production) |

If the password has special characters (`@ : / # ?`) or the database name has spaces,
URL-encode them (`@` -> `%40`, space -> `%20`).

## Database

- Pooled `pg` client: `src/server/db/client.ts` (server-only, reused across hot reloads).
- SQL migrations: `db/migrations/*.sql`, applied in filename order, once each, via
  `npm run db:migrate`. `npm run db:seed` is safe to re-run.
- Sessions are stored in the database; the cookie holds a random token (only its SHA-256 hash
  is stored), httpOnly and sameSite=lax.

### Deploying with a hosted PostgreSQL

`localhost` will not work in production. Create a hosted database (Neon, Supabase, Railway,
Render, AWS RDS, ...), set `DATABASE_URL` (and `DATABASE_SSL=true` if required) in your host's
environment-variable settings, run `npm run db:migrate` against it, and set
`DEMO_LOGIN_ENABLED=false`. Replace the demo accounts and password before real use. Never
commit real credentials.

## Scripts

| Script                        | What it does                            |
| ----------------------------- | --------------------------------------- |
| `npm run dev`                 | Dev server (Turbopack)                  |
| `npm run build` / `npm start` | Production build / serve                |
| `npm run db:migrate`          | Apply SQL migrations                    |
| `npm run db:seed`             | Add fictional demo users                |
| `npm run typecheck`           | `next typegen` + `tsc --noEmit`         |
| `npm run lint`                | ESLint                                  |
| `npm run check`               | Typecheck + lint + format check + tests |

## Project structure

```
db/migrations/         SQL migrations
scripts/               migrate.mjs, seed.mjs
src/
  app/                 Routes: / (home), login/[portal], admin, user, manager, api/health
  features/<feature>/  Domain modules (auth now; customers, products, quotations later)
  components/ui/       shadcn/ui primitives
  components/layout/   Portal shell, nav, brand mark
  config/              Navigation per portal
  server/              Server-only code: db client, auth (password, session)
```
