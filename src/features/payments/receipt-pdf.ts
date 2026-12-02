// Lays out a payment receipt as a one-page PDF. Pure: takes plain data, returns bytes.

import { PAYMENT_METHOD_LABELS, type PaymentMethod } from "@/features/payments/constants";
import { formatDateTime } from "@/lib/date";
import { formatAED } from "@/lib/money";
import { PAGE_WIDTH, PdfPage, buildPdf, type PdfColor } from "@/lib/pdf";
import { VAT_PERCENT } from "@/lib/pricing";

export type ReceiptData = {
  receiptNumber: string;
  paymentNumber: string;
  orderNumber: string;
  customerName: string;
  customerCode: string;
  method: PaymentMethod;
  reference: string | null;
  /** "YYYY-MM-DD HH:MM" (UAE time). */
  paidAt: string;
  /** Who confirmed the payment, e.g. "Khalid Al Dhaheri (Manager)". */
  confirmedBy: string;
  simulated: boolean;
  items: { name: string; quantity: number; unitPriceFils: number; lineTotalFils: number }[];
  subtotalFils: number;
  deliveryChargeFils: number;
  vatFils: number;
  totalFils: number;
};

const GREEN: PdfColor = [0.12, 0.42, 0.27];
const GREY: PdfColor = [0.4, 0.4, 0.4];
const LEFT = 40;
const RIGHT = PAGE_WIDTH - 40;

const aed = (fils: number) => formatAED(fils).replace(/ /g, " ");
const clip = (text: string, max: number) =>
  text.length > max ? `${text.slice(0, max - 1)}.` : text;

export function buildReceiptPdf(data: ReceiptData): Uint8Array {
  const page = new PdfPage();

  // Header band
  page.rect(0, 782, PAGE_WIDTH, 60, GREEN);
  page.text(LEFT, 805, "Silal Sales-to-Cash", { font: "bold", size: 18, color: [1, 1, 1] });
  page.text(LEFT, 790, "Payment receipt", { size: 10, color: [0.85, 0.95, 0.88] });
  page.textRight(RIGHT, 805, data.receiptNumber, 14, [1, 1, 1]);

  // Details
  let y = 745;
  const detail = (label: string, value: string) => {
    page.text(LEFT, y, label, { size: 9, color: GREY });
    page.text(LEFT + 110, y, value, { font: "bold", size: 10 });
    y -= 17;
  };
  detail("Received from", `${data.customerName} (${data.customerCode})`);
  detail("Sales order", data.orderNumber);
  detail("Payment", data.paymentNumber);
  detail("Method", PAYMENT_METHOD_LABELS[data.method]);
  if (data.reference) detail("Reference", data.reference);
  detail("Date (UAE time)", formatDateTime(data.paidAt));
  detail("Confirmed by", data.confirmedBy);

  // Items table
  y -= 10;
  page.rect(LEFT, y - 6, RIGHT - LEFT, 20, [0.94, 0.96, 0.94]);
  page.text(LEFT + 6, y, "Item", { font: "bold", size: 9 });
  page.text(310, y, "Qty", { font: "bold", size: 9 });
  page.text(355, y, "Unit price", { font: "bold", size: 9 });
  page.text(470, y, "Amount", { font: "bold", size: 9 });
  y -= 22;
  for (const item of data.items) {
    page.text(LEFT + 6, y, clip(item.name, 44), { size: 9 });
    page.textRight(335, y, String(item.quantity), 9);
    page.textRight(440, y, aed(item.unitPriceFils), 9);
    page.textRight(RIGHT - 4, y, aed(item.lineTotalFils), 9);
    y -= 14;
  }
  page.line(LEFT, y + 6, RIGHT, y + 6);

  // Totals
  y -= 12;
  const total = (label: string, value: string, bold = false) => {
    page.text(330, y, label, { font: bold ? "bold" : "regular", size: bold ? 11 : 10 });
    page.textRight(RIGHT - 4, y, value, bold ? 11 : 10);
    y -= bold ? 20 : 15;
  };
  total("Subtotal", aed(data.subtotalFils));
  total("Delivery charge", aed(data.deliveryChargeFils));
  total(`VAT (${VAT_PERCENT}%)`, aed(data.vatFils));
  page.line(330, y + 10, RIGHT, y + 10, [0.5, 0.5, 0.5]);
  total("Amount paid", aed(data.totalFils), true);

  // Footer
  page.text(LEFT, 70, "This receipt is computer generated and valid without a signature.", {
    size: 8,
    color: GREY,
  });
  if (data.simulated) {
    page.rect(LEFT, 36, RIGHT - LEFT, 24, [1, 0.95, 0.8]);
    page.text(
      LEFT + 8,
      44,
      "SIMULATED DEMO PAYMENT - no real card was charged and no money was moved.",
      {
        font: "bold",
        size: 9,
        color: [0.55, 0.3, 0],
      },
    );
  }

  return buildPdf(page);
}
