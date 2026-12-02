// A tiny dependency-free PDF writer: one A4 page with text and filled rectangles. Enough for a
// receipt. Text is limited to Latin-1 (other characters become "?").

export type PdfFont = "regular" | "bold" | "mono";
export type PdfColor = [number, number, number]; // 0-1 each

const FONT_NAME: Record<PdfFont, string> = { regular: "F1", bold: "F2", mono: "F3" };

export const PAGE_WIDTH = 595;
export const PAGE_HEIGHT = 842;
/** Courier is monospaced: every character is 0.6 of the font size wide (used to right-align). */
export const MONO_WIDTH = 0.6;

/** Escapes text for a PDF string literal, replacing anything outside Latin-1. */
export function pdfString(text: string): string {
  const latin1 = Array.from(text.replace(/ /g, " "))
    .map((char) => (char.charCodeAt(0) <= 255 && char.charCodeAt(0) >= 32 ? char : "?"))
    .join("");
  return `(${latin1.replace(/\\/g, "\\\\").replace(/\(/g, "\\(").replace(/\)/g, "\\)")})`;
}

const num = (value: number) => Number(value.toFixed(2)).toString();
const color = ([r, g, b]: PdfColor) => `${num(r)} ${num(g)} ${num(b)}`;

export class PdfPage {
  private readonly ops: string[] = [];

  /** Draws a line of text with its baseline-left corner at (x, y). Origin is bottom-left. */
  text(
    x: number,
    y: number,
    text: string,
    options: { font?: PdfFont; size?: number; color?: PdfColor } = {},
  ): this {
    const { font = "regular", size = 10, color: rgb = [0, 0, 0] } = options;
    this.ops.push(
      `BT /${FONT_NAME[font]} ${num(size)} Tf ${color(rgb)} rg ${num(x)} ${num(y)} Td ${pdfString(text)} Tj ET`,
    );
    return this;
  }

  /** Draws monospaced text whose RIGHT edge is at `right` (for aligned numbers). */
  textRight(right: number, y: number, text: string, size = 10, rgb: PdfColor = [0, 0, 0]): this {
    return this.text(right - text.length * size * MONO_WIDTH, y, text, {
      font: "mono",
      size,
      color: rgb,
    });
  }

  rect(x: number, y: number, width: number, height: number, rgb: PdfColor): this {
    this.ops.push(`${color(rgb)} rg ${num(x)} ${num(y)} ${num(width)} ${num(height)} re f`);
    return this;
  }

  line(x1: number, y1: number, x2: number, y2: number, rgb: PdfColor = [0.8, 0.8, 0.8]): this {
    this.ops.push(`${color(rgb)} RG 0.6 w ${num(x1)} ${num(y1)} m ${num(x2)} ${num(y2)} l S`);
    return this;
  }

  content(): string {
    return this.ops.join("\n");
  }
}

/** Serialises a page into a complete PDF file (bytes). */
export function buildPdf(page: PdfPage): Uint8Array {
  const content = page.content();
  const bodies: string[] = [
    "<< /Type /Catalog /Pages 2 0 R >>",
    "<< /Type /Pages /Kids [3 0 R] /Count 1 >>",
    `<< /Type /Page /Parent 2 0 R /MediaBox [0 0 ${PAGE_WIDTH} ${PAGE_HEIGHT}] ` +
      "/Resources << /Font << /F1 5 0 R /F2 6 0 R /F3 7 0 R >> >> /Contents 4 0 R >>",
    `<< /Length ${content.length} >>\nstream\n${content}\nendstream`,
    "<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica /Encoding /WinAnsiEncoding >>",
    "<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica-Bold /Encoding /WinAnsiEncoding >>",
    "<< /Type /Font /Subtype /Type1 /BaseFont /Courier /Encoding /WinAnsiEncoding >>",
  ];

  // Every character is one byte (Latin-1), so string lengths are byte offsets.
  let file = "%PDF-1.4\n";
  const offsets: number[] = [];
  bodies.forEach((body, index) => {
    offsets.push(file.length);
    file += `${index + 1} 0 obj\n${body}\nendobj\n`;
  });

  const xrefOffset = file.length;
  file += `xref\n0 ${bodies.length + 1}\n0000000000 65535 f \n`;
  for (const offset of offsets) file += `${String(offset).padStart(10, "0")} 00000 n \n`;
  file += `trailer\n<< /Size ${bodies.length + 1} /Root 1 0 R >>\nstartxref\n${xrefOffset}\n%%EOF\n`;

  return Uint8Array.from(file, (char) => char.charCodeAt(0) & 0xff);
}
