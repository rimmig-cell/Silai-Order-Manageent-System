// Validation for uploaded payment evidence. The file type is decided from the file's own bytes
// (its "magic number"), never from the filename or the browser-reported type.

export const MAX_EVIDENCE_BYTES = 5 * 1024 * 1024; // 5 MB

export type EvidenceType = "application/pdf" | "image/png" | "image/jpeg";

const EXTENSION: Record<EvidenceType, string> = {
  "application/pdf": "pdf",
  "image/png": "png",
  "image/jpeg": "jpg",
};

const startsWith = (bytes: Uint8Array, signature: number[]) =>
  bytes.length >= signature.length && signature.every((byte, index) => bytes[index] === byte);

/** PDF, PNG or JPEG by signature, or null for anything else. */
export function detectEvidenceType(bytes: Uint8Array): EvidenceType | null {
  if (startsWith(bytes, [0x25, 0x50, 0x44, 0x46, 0x2d])) return "application/pdf"; // %PDF-
  if (startsWith(bytes, [0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a])) return "image/png";
  if (startsWith(bytes, [0xff, 0xd8, 0xff])) return "image/jpeg";
  return null;
}

/**
 * A safe stored filename: no path, no control characters, limited length, and an extension that
 * matches the detected type (so "invoice.exe" holding a PDF is stored as a .pdf).
 */
export function safeEvidenceName(original: string, type: EvidenceType): string {
  const base = original.split(/[\\/]/).pop() ?? "";
  const stem = base
    .replace(/\.[^.]*$/, "")
    .replace(/[^A-Za-z0-9 _()-]/g, "")
    .trim()
    .slice(0, 60);
  return `${stem || "evidence"}.${EXTENSION[type]}`;
}

export type EvidenceCheck = { ok: true; type: EvidenceType } | { ok: false; message: string };

export function checkEvidence(bytes: Uint8Array): EvidenceCheck {
  if (bytes.length === 0) return { ok: false, message: "The file is empty." };
  if (bytes.length > MAX_EVIDENCE_BYTES) {
    return { ok: false, message: "The file is larger than 5 MB." };
  }
  const type = detectEvidenceType(bytes);
  if (!type) return { ok: false, message: "Upload a PDF, PNG or JPEG file." };
  return { ok: true, type };
}
