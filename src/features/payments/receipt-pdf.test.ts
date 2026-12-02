import { describe, expect, it } from "vitest";

import { buildReceiptPdf, type ReceiptData } from "@/features/payments/receipt-pdf";

const decode = (bytes: Uint8Array) => Array.from(bytes, (b) => String.fromCharCode(b)).join("");

const data: ReceiptData = {
  receiptNumber: "RCT-2026-1001",
  paymentNumber: "PAY-2026-1001",
  orderNumber: "SO-2026-1001",
  customerName: "Liwa Date & Vegetable Farm",
  customerCode: "CUS-0002",
  method: "bank_transfer",
  reference: "TRX-77 (slip)",
  paidAt: "2026-12-02 14:35",
  confirmedBy: "Khalid Al Dhaheri (Manager)",
  simulated: false,
  items: [
    { name: "Pepper Seedlings", quantity: 20, unitPriceFils: 14500, lineTotalFils: 290000 },
    { name: "Cucumber Seedlings", quantity: 10, unitPriceFils: 11500, lineTotalFils: 115000 },
  ],
  subtotalFils: 405000,
  deliveryChargeFils: 0,
  vatFils: 20250,
  totalFils: 425250,
};

describe("buildReceiptPdf", () => {
  const text = decode(buildReceiptPdf(data));

  it("produces a PDF", () => {
    expect(text.startsWith("%PDF-1.4")).toBe(true);
    expect(text.endsWith("%%EOF\n")).toBe(true);
  });

  it("shows the receipt, payment, order and customer details", () => {
    for (const expected of [
      "RCT-2026-1001",
      "PAY-2026-1001",
      "SO-2026-1001",
      "Liwa Date & Vegetable Farm \\(CUS-0002\\)",
      "Bank transfer",
      "TRX-77 \\(slip\\)",
      "2 Dec 2026, 14:35",
      "Khalid Al Dhaheri \\(Manager\\)",
    ]) {
      expect(text).toContain(expected);
    }
  });

  it("lists the items and the totals including VAT", () => {
    expect(text).toContain("Pepper Seedlings");
    expect(text).toContain("Cucumber Seedlings");
    expect(text).toContain("VAT \\(5%\\)");
    expect(text).toContain("AED 4,252.50");
  });

  it("marks simulated card receipts clearly, and only those", () => {
    expect(text).not.toContain("SIMULATED DEMO PAYMENT");
    const simulated = decode(
      buildReceiptPdf({ ...data, method: "card", reference: null, simulated: true }),
    );
    expect(simulated).toContain("SIMULATED DEMO PAYMENT");
    expect(simulated).toContain("Card \\(simulated demo\\)");
  });
});
