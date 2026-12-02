import { describe, expect, it } from "vitest";

import {
  MAX_EVIDENCE_BYTES,
  checkEvidence,
  detectEvidenceType,
  safeEvidenceName,
} from "@/lib/uploads";

const bytes = (...values: number[]) => Uint8Array.from(values);
const PDF = [0x25, 0x50, 0x44, 0x46, 0x2d, 0x31, 0x2e, 0x34];
const PNG = [0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a, 0x00];
const JPG = [0xff, 0xd8, 0xff, 0xe0, 0x00];

describe("detectEvidenceType", () => {
  it("recognises PDF, PNG and JPEG by their signatures", () => {
    expect(detectEvidenceType(bytes(...PDF))).toBe("application/pdf");
    expect(detectEvidenceType(bytes(...PNG))).toBe("image/png");
    expect(detectEvidenceType(bytes(...JPG))).toBe("image/jpeg");
  });

  it("rejects everything else, whatever the filename claims", () => {
    expect(detectEvidenceType(new TextEncoder().encode("<script>alert(1)</script>"))).toBeNull();
    expect(detectEvidenceType(bytes(0x4d, 0x5a, 0x90, 0x00))).toBeNull(); // Windows .exe
    expect(detectEvidenceType(new TextEncoder().encode("GIF89a"))).toBeNull();
    expect(detectEvidenceType(bytes())).toBeNull();
  });
});

describe("checkEvidence", () => {
  it("accepts a valid file and reports its type", () => {
    expect(checkEvidence(bytes(...PDF))).toEqual({ ok: true, type: "application/pdf" });
  });

  it("rejects empty, oversized and unsupported files with a clear message", () => {
    expect(checkEvidence(bytes())).toMatchObject({ ok: false, message: "The file is empty." });
    const big = new Uint8Array(MAX_EVIDENCE_BYTES + 1);
    big.set(PDF);
    expect(checkEvidence(big)).toMatchObject({
      ok: false,
      message: "The file is larger than 5 MB.",
    });
    expect(checkEvidence(new TextEncoder().encode("hello"))).toMatchObject({
      ok: false,
      message: "Upload a PDF, PNG or JPEG file.",
    });
  });

  it("allows a file of exactly 5 MB", () => {
    const exact = new Uint8Array(MAX_EVIDENCE_BYTES);
    exact.set(PNG);
    expect(checkEvidence(exact).ok).toBe(true);
  });
});

describe("safeEvidenceName", () => {
  it("strips paths and unsafe characters and forces an extension that matches the content", () => {
    expect(safeEvidenceName("C:\\Users\\me\\Transfer slip.pdf", "application/pdf")).toBe(
      "Transfer slip.pdf",
    );
    expect(safeEvidenceName("../../etc/passwd", "image/png")).toBe("passwd.png");
    expect(safeEvidenceName("invoice.exe", "application/pdf")).toBe("invoice.pdf");
    expect(safeEvidenceName('<img src=x onerror="a">.jpg', "image/jpeg")).toBe(
      "img srcx onerrora.jpg",
    );
  });

  it("falls back to a default name and limits the length", () => {
    expect(safeEvidenceName("", "image/jpeg")).toBe("evidence.jpg");
    expect(safeEvidenceName("###.png", "image/png")).toBe("evidence.png");
    expect(
      safeEvidenceName(`${"a".repeat(200)}.pdf`, "application/pdf").length,
    ).toBeLessThanOrEqual(64);
  });
});
