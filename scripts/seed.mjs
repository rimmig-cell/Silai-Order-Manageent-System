// Seeds fictional demo users (safe to re-run: existing emails are left untouched).
// Usage: npm run db:seed
import pg from "pg";

import { hashPassword } from "../src/server/auth/password.ts";
import { calculateTotals, unitPriceFils } from "../src/lib/pricing.ts";

try {
  process.loadEnvFile(".env.local");
} catch {
  // Fall back to variables already set in the environment.
}

if (!process.env.DATABASE_URL) {
  console.error("DATABASE_URL is not set. Add it to .env.local.");
  process.exit(1);
}

// Fictional demo accounts. All share one demo password - never use this outside a prototype.
const DEMO_PASSWORD = "Demo@12345";
const users = [
  { email: "admin@demo.silal.example", fullName: "Omar Al Mazrouei", role: "admin" },
  { email: "user@demo.silal.example", fullName: "Fatima Al Nuaimi", role: "user" },
  { email: "manager@demo.silal.example", fullName: "Khalid Al Dhaheri", role: "manager" },
];

// Fictional customers. Phone numbers use a non-working range.
const customers = [
  {
    code: "CUS-0001",
    type: "contracted_farmer",
    name: "Al Wathba Greenhouse Farms",
    contact: "Hamad Al Shamsi",
    phone: "+971 50 555 0101",
    email: "hamad@alwathba-farms.example",
    farm: "Al Wathba Greenhouses",
    emirate: "Abu Dhabi",
    location: "Al Wathba, Abu Dhabi",
    size: "18.50",
    crops: "Tomato, cucumber",
  },
  {
    code: "CUS-0002",
    type: "contracted_farmer",
    name: "Liwa Date & Vegetable Farm",
    contact: "Salem Al Mansoori",
    phone: "+971 50 555 0102",
    email: "salem@liwa-farm.example",
    farm: "Liwa Oasis Farm",
    emirate: "Abu Dhabi",
    location: "Liwa Oasis, Al Dhafra",
    size: "42.00",
    crops: "Date palm, leafy greens",
  },
  {
    code: "CUS-0003",
    type: "contracted_farmer",
    name: "Al Ain Organic Growers",
    contact: "Noura Al Ameri",
    phone: "+971 50 555 0103",
    email: "noura@alainorganic.example",
    farm: "Al Ain Organic Farm",
    emirate: "Abu Dhabi",
    location: "Al Khazna, Al Ain",
    size: "9.75",
    crops: "Lettuce, herbs, strawberry",
  },
  {
    code: "CUS-0004",
    type: "contracted_farmer",
    name: "Ras Al Khaimah Pepper Farm",
    contact: "Rashid Al Nuaimi",
    phone: "+971 50 555 0104",
    email: "rashid@rakpepper.example",
    farm: "RAK Pepper Farm",
    emirate: "Ras Al Khaimah",
    location: "Digdaga, RAK",
    size: "6.20",
    crops: "Sweet pepper, eggplant",
  },
  {
    code: "CUS-0005",
    type: "contracted_farmer",
    name: "Fujairah Valley Farms",
    contact: "Mohammed Al Zaabi",
    phone: "+971 50 555 0105",
    email: null,
    farm: "Wadi Al Hayl Farm",
    emirate: "Fujairah",
    location: "Wadi Al Hayl",
    size: "4.00",
    crops: "Zucchini, okra",
  },
  {
    code: "CUS-0006",
    type: "cash",
    name: "Walk-in Customer",
    contact: null,
    phone: "+971 50 555 0106",
    email: null,
    farm: null,
    emirate: "Abu Dhabi",
    location: null,
    size: null,
    crops: null,
  },
  {
    code: "CUS-0007",
    type: "cash",
    name: "Sharjah Home Gardens",
    contact: "Aisha Al Qasimi",
    phone: "+971 50 555 0107",
    email: "aisha@sharjahgardens.example",
    farm: null,
    emirate: "Sharjah",
    location: "Al Khan, Sharjah",
    size: null,
    crops: "Herbs, vegetables",
  },
  {
    code: "CUS-0008",
    type: "contracted_farmer",
    name: "Dubai Hydroponics Co.",
    contact: "Rania Haddad",
    phone: "+971 50 555 0108",
    email: "rania@dubaihydro.example",
    farm: "Al Lisaili Hydroponic Unit",
    emirate: "Dubai",
    location: "Al Lisaili, Dubai",
    size: "2.80",
    crops: "Lettuce, basil, strawberry",
  },
];

// Fictional catalogue. Prices in fils (1 AED = 100 fils). Seedlings have a with-transport price.
const products = [
  {
    sku: "SD-TOM-001",
    name: "Tomato F1 Hybrid Seeds",
    category: "seed",
    unit: "packet (1,000 seeds)",
    description: "High-yield greenhouse tomato hybrid.",
    cost: 18000,
    sell: 24500,
  },
  {
    sku: "SD-CUC-001",
    name: "Cucumber F1 Seeds",
    category: "seed",
    unit: "packet (1,000 seeds)",
    description: "Seedless cucumber for protected cultivation.",
    cost: 15000,
    sell: 21000,
  },
  {
    sku: "SD-PEP-001",
    name: "Sweet Pepper Seeds",
    category: "seed",
    unit: "packet (500 seeds)",
    description: "Blocky sweet pepper, mixed colours.",
    cost: 22000,
    sell: 29500,
  },
  {
    sku: "SD-LET-001",
    name: "Romaine Lettuce Seeds",
    category: "seed",
    unit: "packet (5,000 seeds)",
    description: "Heat-tolerant romaine variety.",
    cost: 9000,
    sell: 13500,
  },
  {
    sku: "SD-EGG-001",
    name: "Eggplant Seeds",
    category: "seed",
    unit: "packet (500 seeds)",
    description: "Long purple eggplant.",
    cost: 12000,
    sell: 17500,
  },
  {
    sku: "SD-ZUC-001",
    name: "Zucchini Seeds",
    category: "seed",
    unit: "packet (500 seeds)",
    description: "Early-maturing zucchini.",
    cost: 8500,
    sell: 12500,
  },
  {
    sku: "SL-TOM-001",
    name: "Tomato Seedlings",
    category: "seedling",
    unit: "tray (104 plants)",
    description: "Grafted tomato seedlings, ready to transplant.",
    cost: 9500,
    sell: 13000,
    sellTransport: 14500,
  },
  {
    sku: "SL-CUC-001",
    name: "Cucumber Seedlings",
    category: "seedling",
    unit: "tray (104 plants)",
    description: "Cucumber seedlings, 3 weeks old.",
    cost: 8000,
    sell: 11500,
    sellTransport: 13000,
  },
  {
    sku: "SL-PEP-001",
    name: "Sweet Pepper Seedlings",
    category: "seedling",
    unit: "tray (104 plants)",
    description: "Sweet pepper seedlings, mixed colours.",
    cost: 10500,
    sell: 14500,
    sellTransport: 16000,
  },
  {
    sku: "SL-STR-001",
    name: "Strawberry Seedlings",
    category: "seedling",
    unit: "tray (50 plants)",
    description: "Cold-stored strawberry transplants.",
    cost: 14000,
    sell: 19500,
    sellTransport: 21500,
  },
  {
    sku: "SL-BAS-001",
    name: "Basil Seedlings",
    category: "seedling",
    unit: "tray (104 plants)",
    description: "Sweet basil seedlings.",
    cost: 6000,
    sell: 9000,
    sellTransport: 10500,
  },
];

// Fictional sample quotations (issued on the day the seed runs, so they are valid for 5 days).
const quotations = [
  {
    number: "DL-2026-0001",
    customer: "CUS-0001",
    delivery: "delivery",
    status: "submitted",
    notes: "Spring planting for greenhouse 4.",
    items: [
      { sku: "SL-TOM-001", qty: 30 },
      { sku: "SD-CUC-001", qty: 10 },
    ],
  },
  {
    number: "DL-2026-0002",
    customer: "CUS-0003",
    delivery: "collection",
    status: "submitted",
    notes: null,
    items: [
      { sku: "SL-STR-001", qty: 20 },
      { sku: "SL-BAS-001", qty: 15 },
    ],
  },
  {
    number: "DL-2026-0003",
    customer: "CUS-0008",
    delivery: "delivery",
    status: "draft",
    notes: "Waiting for customer to confirm quantities.",
    items: [{ sku: "SD-LET-001", qty: 25 }],
  },
  {
    number: "DL-2026-0004",
    customer: "CUS-0002",
    delivery: "delivery",
    status: "approved",
    notes: "Autumn leafy greens programme.",
    comment: "Approved. Standard terms apply.",
    items: [
      { sku: "SD-LET-001", qty: 40 },
      { sku: "SL-BAS-001", qty: 12 },
    ],
  },
  {
    number: "DL-2026-0005",
    customer: "CUS-0007",
    delivery: "collection",
    status: "rejected",
    notes: null,
    comment:
      "Quantity is below the minimum for a seedling order. Please combine with another order.",
    items: [{ sku: "SL-TOM-001", qty: 1 }],
  },
  {
    // Already accepted by the demo customer: shows the "eligible for sales order" state.
    number: "DL-2026-0006",
    customer: "CUS-0002",
    delivery: "collection",
    status: "approved",
    notes: "Seedling top-up for the new greenhouse.",
    comment: "Approved.",
    response: "accepted",
    responseComment: "Please prepare for collection next week.",
    items: [
      { sku: "SL-PEP-001", qty: 20 },
      { sku: "SL-CUC-001", qty: 10 },
    ],
  },
  {
    // Belongs to a different customer: proves customers only see their own quotations.
    number: "DL-2026-0007",
    customer: "CUS-0001",
    delivery: "delivery",
    status: "approved",
    notes: null,
    comment: "Approved. Standard terms apply.",
    items: [{ sku: "SD-TOM-001", qty: 15 }],
  },
];

const client = new pg.Client({
  connectionString: process.env.DATABASE_URL,
  ssl: process.env.DATABASE_SSL === "true" ? { rejectUnauthorized: false } : undefined,
});

try {
  await client.connect();
  let inserted = 0;
  for (const user of users) {
    const result = await client.query(
      `INSERT INTO users (email, full_name, role, password_hash)
       VALUES ($1, $2, $3, $4)
       ON CONFLICT (email) DO NOTHING`,
      [user.email, user.fullName, user.role, hashPassword(DEMO_PASSWORD)],
    );
    inserted += result.rowCount ?? 0;
  }
  console.log(`Seeded ${inserted} new demo user(s); ${users.length - inserted} already existed.`);

  let customersInserted = 0;
  for (const c of customers) {
    const result = await client.query(
      `INSERT INTO customers
         (code, customer_type, name, contact_person, phone, email, farm_name, emirate, location, farm_size_ha, crops)
       VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11)
       ON CONFLICT (code) DO NOTHING`,
      [
        c.code,
        c.type,
        c.name,
        c.contact,
        c.phone,
        c.email,
        c.farm,
        c.emirate,
        c.location,
        c.size,
        c.crops,
      ],
    );
    customersInserted += result.rowCount ?? 0;
  }
  console.log(`Seeded ${customersInserted} new demo customer(s).`);

  // Role hierarchy: the manager reports to the Admin.
  await client.query(
    `INSERT INTO staff_profiles (user_id, manager_id)
     SELECT m.id, a.id FROM users m, users a
      WHERE m.email = 'manager@demo.silal.example' AND a.email = 'admin@demo.silal.example'
     ON CONFLICT (user_id) DO NOTHING`,
  );
  // The sales user reports to the manager and looks after unassigned customers.
  await client.query(
    `INSERT INTO staff_profiles (user_id, manager_id)
     SELECT u.id, m.id FROM users u, users m
      WHERE u.email = 'user@demo.silal.example' AND m.email = 'manager@demo.silal.example'
     ON CONFLICT (user_id) DO NOTHING`,
  );
  await client.query(
    `INSERT INTO customer_owners (customer_id, user_id)
     SELECT c.id, u.id FROM customers c, users u WHERE u.email = 'user@demo.silal.example'
     ON CONFLICT (customer_id) DO NOTHING`,
  );

  // Demo customer login, linked to one customer record (Liwa Date & Vegetable Farm).
  const linked = (await client.query("SELECT id FROM customers WHERE code = 'CUS-0002'")).rows[0];
  if (linked) {
    const result = await client.query(
      `INSERT INTO users (email, full_name, role, password_hash, customer_id)
       VALUES ($1, $2, 'customer', $3, $4)
       ON CONFLICT (email) DO NOTHING`,
      ["customer@demo.silal.example", "Salem Al Mansoori", hashPassword(DEMO_PASSWORD), linked.id],
    );
    console.log(`Seeded ${result.rowCount ?? 0} new demo customer login(s).`);
  }

  let productsInserted = 0;
  for (const p of products) {
    const result = await client.query(
      `INSERT INTO products
         (sku, name, category, unit, description, cost_price_fils, selling_price_fils, selling_price_transport_fils)
       VALUES ($1, $2, $3, $4, $5, $6, $7, $8)
       ON CONFLICT (sku) DO NOTHING
       RETURNING id`,
      [p.sku, p.name, p.category, p.unit, p.description, p.cost, p.sell, p.sellTransport ?? null],
    );
    productsInserted += result.rowCount ?? 0;
    // Only newly inserted products get opening entries in their price history.
    for (const { id } of result.rows) {
      const prices = [
        ["cost", p.cost],
        ["selling", p.sell],
        ["selling_transport", p.sellTransport ?? null],
      ];
      for (const [type, fils] of prices) {
        if (fils === null) continue;
        await client.query(
          `INSERT INTO product_prices (product_id, price_type, new_price_fils, changed_by_name)
           VALUES ($1, $2, $3, 'Opening price')`,
          [id, type, fils],
        );
      }
    }
  }
  console.log(`Seeded ${productsInserted} new demo product(s).`);

  // Sample quotations for the demo user, priced with the same rules as the app.
  const owner = (await client.query("SELECT id FROM users WHERE email = 'user@demo.silal.example'"))
    .rows[0];
  const charges = Object.fromEntries(
    (await client.query("SELECT code, charge_fils FROM delivery_methods")).rows.map((r) => [
      r.code,
      r.charge_fils,
    ]),
  );
  let quotationsInserted = 0;
  for (const q of quotations) {
    const customer = (await client.query("SELECT id FROM customers WHERE code = $1", [q.customer]))
      .rows[0];
    const decided = q.status === "approved" || q.status === "rejected";
    const reviewer = (
      await client.query("SELECT id FROM users WHERE email = 'manager@demo.silal.example'")
    ).rows[0];
    if (decided && !reviewer) continue;
    const customerUser = (
      await client.query(
        "SELECT id, full_name FROM users WHERE email = 'customer@demo.silal.example'",
      )
    ).rows[0];
    if (q.response && !customerUser) continue;
    const rows = (
      await client.query(
        "SELECT id, sku, name, unit, category, selling_price_fils, selling_price_transport_fils FROM products WHERE sku = ANY($1)",
        [q.items.map((i) => i.sku)],
      )
    ).rows;
    if (!owner || !customer || rows.length !== q.items.length) continue;

    const lines = q.items.map((item) => {
      const product = rows.find((r) => r.sku === item.sku);
      return {
        product,
        quantity: item.qty,
        unitPriceFils: unitPriceFils(
          {
            category: product.category,
            sellingFils: product.selling_price_fils,
            sellingTransportFils: product.selling_price_transport_fils,
          },
          q.delivery,
        ),
      };
    });
    const totals = calculateTotals(lines, charges[q.delivery]);

    const inserted = await client.query(
      `INSERT INTO quotations
         (number, customer_id, created_by, delivery_method, status, notes,
          subtotal_fils, delivery_charge_fils, vat_fils, total_fils, submitted_at,
          decided_by, decided_at, decision_comment,
          customer_response, customer_responded_by, customer_responded_name,
          customer_responded_at, customer_comment)
       VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12, $13, $14, $15, $16, $17, $18, $19)
       ON CONFLICT (number) DO NOTHING
       RETURNING id`,
      [
        q.number,
        customer.id,
        owner.id,
        q.delivery,
        q.status,
        q.notes,
        totals.subtotalFils,
        totals.deliveryChargeFils,
        totals.vatFils,
        totals.totalFils,
        q.status === "draft" ? null : new Date(),
        decided ? reviewer.id : null,
        decided ? new Date() : null,
        decided ? q.comment : null,
        q.response ?? null,
        q.response ? customerUser.id : null,
        q.response ? customerUser.full_name : null,
        q.response ? new Date() : null,
        q.response ? q.responseComment : null,
      ],
    );
    if (inserted.rowCount === 0) continue;
    quotationsInserted += 1;
    for (const [index, line] of lines.entries()) {
      await client.query(
        `INSERT INTO quotation_items
           (quotation_id, product_id, position, sku, name, unit, quantity, unit_price_fils, line_total_fils)
         VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9)`,
        [
          inserted.rows[0].id,
          line.product.id,
          index,
          line.product.sku,
          line.product.name,
          line.product.unit,
          line.quantity,
          line.unitPriceFils,
          totals.lineTotals[index],
        ],
      );
    }
  }
  console.log(`Seeded ${quotationsInserted} new demo quotation(s).`);
} catch (error) {
  console.error(error.message);
  process.exitCode = 1;
} finally {
  await client.end();
}
