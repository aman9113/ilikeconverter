import { PDFDocument } from "@cantoo/pdf-lib";

export const MAX_FILE_MB = 100;

export const isPdfFile = (file: File) => file.type === "application/pdf" || file.name.toLowerCase().endsWith(".pdf");

/** File name without extension, safe to reuse for downloads. */
export const baseName = (name: string) => name.replace(/\.[^.]+$/, "") || "document";

export const formatBytes = (bytes: number) => {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / 1024 / 1024).toFixed(2)} MB`;
};

export class FriendlyError extends Error {}

/** Loads a PDF with pdf-lib and turns low-level failures into messages a user can act on. */
export async function loadPdf(file: File | ArrayBuffer | Uint8Array, password?: string): Promise<PDFDocument> {
  const bytes = file instanceof File ? await file.arrayBuffer() : file;
  try {
    return password !== undefined
      ? await PDFDocument.load(bytes, { password })
      : await PDFDocument.load(bytes, { updateMetadata: false });
  } catch (error) {
    const message = error instanceof Error ? error.message : "";
    if (/encrypt|password/i.test(message)) {
      throw new FriendlyError(
        password !== undefined
          ? "That password is not correct for this PDF."
          : "This PDF is password-protected. Use the Unlock PDF tool first.",
      );
    }
    throw new FriendlyError("This file could not be read as a valid PDF. Try the Repair PDF tool.");
  }
}

/**
 * Parses page ranges like "1-3, 5, 8-" into zero-based page indices (in the order typed, without duplicates).
 * Throws a FriendlyError for anything outside 1..totalPages.
 */
export function parsePageRanges(input: string, totalPages: number): number[] {
  const result: number[] = [];
  const seen = new Set<number>();
  const parts = input.split(",").map((part) => part.trim()).filter(Boolean);
  if (parts.length === 0) throw new FriendlyError("Enter at least one page number, for example 1-3, 5.");

  for (const part of parts) {
    const match = /^(\d*)\s*-\s*(\d*)$/.exec(part) ?? /^(\d+)$/.exec(part);
    if (!match) throw new FriendlyError(`"${part}" is not a valid page or range.`);
    const isRange = part.includes("-");
    const start = match[1] ? Number(match[1]) : 1;
    const end = isRange ? (match[2] ? Number(match[2]) : totalPages) : start;
    if (start < 1 || end < 1 || start > totalPages || end > totalPages) {
      throw new FriendlyError(`Page "${part}" is outside this document, which has ${totalPages} page${totalPages === 1 ? "" : "s"}.`);
    }
    const step = start <= end ? 1 : -1;
    for (let page = start; step > 0 ? page <= end : page >= end; page += step) {
      if (!seen.has(page - 1)) {
        seen.add(page - 1);
        result.push(page - 1);
      }
    }
  }
  return result;
}

/** Splits "1-3, 5" into separate groups of zero-based indices, one per comma-separated part. */
export function parseRangeGroups(input: string, totalPages: number): number[][] {
  return input
    .split(",")
    .map((part) => part.trim())
    .filter(Boolean)
    .map((part) => parsePageRanges(part, totalPages));
}

/** Copies the given pages (zero-based) of `source` into a new document. */
export async function copyPagesToNewPdf(source: PDFDocument, indices: number[]): Promise<PDFDocument> {
  const output = await PDFDocument.create();
  const pages = await output.copyPages(source, indices);
  pages.forEach((page) => output.addPage(page));
  return output;
}

export const toPdfBlob = (bytes: Uint8Array) => new Blob([new Uint8Array(bytes)], { type: "application/pdf" });

export function hexToRgb(hex: string): { r: number; g: number; b: number } {
  const value = hex.replace("#", "");
  const full = value.length === 3 ? value.split("").map((c) => c + c).join("") : value;
  const number = Number.parseInt(full, 16);
  return { r: ((number >> 16) & 255) / 255, g: ((number >> 8) & 255) / 255, b: (number & 255) / 255 };
}

/** Image file -> PNG or JPEG bytes that pdf-lib can embed (converts WebP/GIF/BMP via canvas). */
export async function imageFileToEmbeddable(file: File): Promise<{ bytes: Uint8Array; kind: "jpg" | "png" }> {
  const type = file.type.toLowerCase();
  if (type === "image/jpeg" || type === "image/jpg") return { bytes: new Uint8Array(await file.arrayBuffer()), kind: "jpg" };
  if (type === "image/png") return { bytes: new Uint8Array(await file.arrayBuffer()), kind: "png" };

  const bitmap = await createImageBitmap(file).catch(() => {
    throw new FriendlyError(`"${file.name}" is not an image this browser can read.`);
  });
  const canvas = document.createElement("canvas");
  canvas.width = bitmap.width;
  canvas.height = bitmap.height;
  canvas.getContext("2d")?.drawImage(bitmap, 0, 0);
  const blob = await new Promise<Blob | null>((resolve) => canvas.toBlob(resolve, "image/png"));
  if (!blob) throw new FriendlyError(`Could not convert "${file.name}".`);
  return { bytes: new Uint8Array(await blob.arrayBuffer()), kind: "png" };
}

export const PAGE_SIZES = {
  A4: [595.28, 841.89],
  Letter: [612, 792],
  Legal: [612, 1008],
} as const;
