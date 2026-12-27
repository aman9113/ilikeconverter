"use client";

import type { PDFDocumentProxy, PDFPageProxy } from "pdfjs-dist";

type PdfjsModule = typeof import("pdfjs-dist");

let pdfjsPromise: Promise<PdfjsModule> | null = null;

/** Loads PDF.js only in the browser, on first use. The worker file is copied to /public on install. */
export function loadPdfjs(): Promise<PdfjsModule> {
  if (!pdfjsPromise) {
    pdfjsPromise = import("pdfjs-dist").then((pdfjs) => {
      pdfjs.GlobalWorkerOptions.workerSrc = "/pdf.worker.min.mjs";
      return pdfjs;
    });
  }
  return pdfjsPromise;
}

export async function openPdf(data: ArrayBuffer | Uint8Array, password?: string): Promise<PDFDocumentProxy> {
  const pdfjs = await loadPdfjs();
  // PDF.js takes ownership of the buffer, so always hand it a copy.
  const bytes = data instanceof Uint8Array ? data.slice() : new Uint8Array(data.slice(0));
  return pdfjs.getDocument({ data: bytes, password }).promise;
}

/** Renders one page (1-based) to a new canvas. `scale` 1 = 72 DPI. */
export async function renderPage(pdf: PDFDocumentProxy, pageNumber: number, scale: number): Promise<HTMLCanvasElement> {
  const page = await pdf.getPage(pageNumber);
  return renderPdfPage(page, scale);
}

export async function renderPdfPage(page: PDFPageProxy, scale: number): Promise<HTMLCanvasElement> {
  const viewport = page.getViewport({ scale });
  const canvas = document.createElement("canvas");
  canvas.width = Math.max(1, Math.floor(viewport.width));
  canvas.height = Math.max(1, Math.floor(viewport.height));
  const context = canvas.getContext("2d");
  if (context) {
    // White background so transparent pages don't turn black in JPEG output.
    context.fillStyle = "#ffffff";
    context.fillRect(0, 0, canvas.width, canvas.height);
  }
  await page.render({ canvas, viewport }).promise;
  return canvas;
}

export type TextItem = { str: string; x: number; y: number; width: number; height: number; fontSize: number };

/** Returns positioned text items for a page, in PDF points with y measured from the top. */
export async function getPageTextItems(pdf: PDFDocumentProxy, pageNumber: number): Promise<{ items: TextItem[]; width: number; height: number }> {
  const page = await pdf.getPage(pageNumber);
  const viewport = page.getViewport({ scale: 1 });
  const content = await page.getTextContent();
  const items: TextItem[] = [];
  for (const raw of content.items) {
    if (!("str" in raw) || raw.str.trim() === "") continue;
    const [a, b, , , e, f] = raw.transform as number[];
    const fontSize = Math.hypot(a, b) || raw.height || 10;
    items.push({
      str: raw.str,
      x: e,
      y: viewport.height - f,
      width: raw.width,
      height: raw.height || fontSize,
      fontSize,
    });
  }
  return { items, width: viewport.width, height: viewport.height };
}

/** Plain text of a page, with line breaks where the text moves to a new line. */
export async function getPageText(pdf: PDFDocumentProxy, pageNumber: number): Promise<string> {
  const { items } = await getPageTextItems(pdf, pageNumber);
  return groupIntoLines(items)
    .map((line) => line.map((item) => item.str).join(" ").replace(/\s+/g, " ").trim())
    .filter(Boolean)
    .join("\n");
}

/** Groups text items into lines (top to bottom), each line sorted left to right. */
export function groupIntoLines(items: TextItem[]): TextItem[][] {
  const sorted = [...items].sort((p, q) => p.y - q.y || p.x - q.x);
  const lines: TextItem[][] = [];
  for (const item of sorted) {
    const line = lines[lines.length - 1];
    const tolerance = Math.max(2, item.fontSize * 0.4);
    if (line && Math.abs(line[0].y - item.y) <= tolerance) {
      line.push(item);
    } else {
      lines.push([item]);
    }
  }
  return lines.map((line) => line.sort((p, q) => p.x - q.x));
}

export function canvasToBlob(canvas: HTMLCanvasElement, type: "image/jpeg" | "image/png", quality?: number): Promise<Blob> {
  return new Promise((resolve, reject) => {
    canvas.toBlob((blob) => (blob ? resolve(blob) : reject(new Error("Could not encode image."))), type, quality);
  });
}
