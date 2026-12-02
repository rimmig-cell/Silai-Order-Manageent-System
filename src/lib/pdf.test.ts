import { describe, expect, it } from "vitest";

import { PdfPage, buildPdf, pdfString } from "@/lib/pdf";

const decode = (bytes: Uint8Array) => Array.from(bytes, (b) => String.fromCharCode(b)).join("");

describe("pdfString", () => {
  it("escapes parentheses and backslashes", () => {
    expect(pdfString("a (b) \\ c")).toBe("(a \\(b\\) \\\\ c)");
  });

  it("replaces characters outside Latin-1 and keeps accented Latin-1 letters", () => {
    expect(pdfString("Al Ain – Farm")).toBe("(Al Ain ? Farm)");
    expect(pdfString("Café")).toBe("(Café)");
  });

  it("turns non-breaking spaces (from currency formatting) into plain spaces", () => {
    expect(pdfString("AED 5.00")).toBe("(AED 5.00)");
  });
});

describe("buildPdf", () => {
  const page = new PdfPage()
    .rect(0, 780, 595, 62, [0.1, 0.4, 0.3])
    .text(40, 800, "Silal Sales-to-Cash", { font: "bold", size: 18, color: [1, 1, 1] })
    .text(40, 700, "Receipt RCT-2026-1001 (test)")
    .textRight(555, 680, "AED 1,234.50")
    .line(40, 670, 555, 670);
  const bytes = buildPdf(page);
  const text = decode(bytes);

  it("is a well-formed PDF: header, trailer and end marker", () => {
    expect(text.startsWith("%PDF-1.4\n")).toBe(true);
    expect(text.endsWith("%%EOF\n")).toBe(true);
    expect(text).toContain("/Type /Catalog");
    expect(text).toContain("/MediaBox [0 0 595 842]");
  });

  it("contains the drawn text", () => {
    expect(text).toContain("(Silal Sales-to-Cash) Tj");
    expect(text).toContain("(Receipt RCT-2026-1001 \\(test\\)) Tj");
    expect(text).toContain("(AED 1,234.50) Tj");
  });

  it("has a cross-reference table whose offsets point at every object", () => {
    const startxref = Number(/startxref\n(\d+)\n%%EOF/.exec(text)?.[1]);
    expect(text.slice(startxref, startxref + 4)).toBe("xref");

    const entries = text
      .slice(startxref)
      .split("\n")
      .slice(3, 3 + 7);
    expect(entries).toHaveLength(7);
    entries.forEach((entry, index) => {
      expect(entry).toMatch(/^\d{10} 00000 n $/);
      const offset = Number(entry.slice(0, 10));
      expect(text.slice(offset, offset + `${index + 1} 0 obj`.length)).toBe(`${index + 1} 0 obj`);
    });
  });

  it("declares a /Length equal to the real content stream length", () => {
    const declared = Number(/<< \/Length (\d+) >>\nstream\n/.exec(text)?.[1]);
    const stream = text.slice(text.indexOf("stream\n") + 7, text.indexOf("\nendstream"));
    expect(stream.length).toBe(declared);
  });

  it("right-aligns monospaced text against the given edge", () => {
    // 12 characters at size 10 = 72 points wide, so it starts at 555 - 72 = 483.
    expect(text).toContain("483 680 Td (AED 1,234.50) Tj");
  });

  it("stays valid with non-Latin-1 input", () => {
    const odd = buildPdf(new PdfPage().text(10, 10, "مرحبا Silal"));
    expect(decode(odd)).toContain("(????? Silal) Tj");
    expect(decode(odd).endsWith("%%EOF\n")).toBe(true);
  });
});
