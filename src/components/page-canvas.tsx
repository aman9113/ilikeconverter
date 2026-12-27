"use client";

import { useEffect, useRef, useState, type ReactNode } from "react";
import type { PDFDocumentProxy } from "pdfjs-dist";
import { ChevronLeft, ChevronRight, LoaderCircle } from "lucide-react";
import { openPdf, renderPage } from "@/lib/pdfjs";

/** Rectangle or point in page-relative units (0..1), origin at the top-left of the page. */
export type RelRect = { x: number; y: number; w: number; h: number };

/** Opens a PDF once with PDF.js for interactive tools. */
export function usePdfjsDoc(file: File | null) {
  // State is tagged with the file it belongs to, so a new file never shows the previous document.
  const [state, setState] = useState<{ file: File | null; pdf: PDFDocumentProxy | null; error: string | null }>({ file: null, pdf: null, error: null });
  useEffect(() => {
    if (!file) return;
    let cancelled = false;
    let opened: PDFDocumentProxy | null = null;
    file.arrayBuffer().then(openPdf).then(
      (doc) => {
        opened = doc;
        if (cancelled) void doc.loadingTask.destroy();
        else setState({ file, pdf: doc, error: null });
      },
      (err) => {
        if (cancelled) return;
        const error = err instanceof Error && /password/i.test(err.message) ? "This PDF is password-protected. Use the Unlock PDF tool first." : "Could not read this PDF.";
        setState({ file, pdf: null, error });
      },
    );
    return () => {
      cancelled = true;
      if (opened) void (opened as PDFDocumentProxy).loadingTask.destroy();
    };
  }, [file]);
  return state.file === file ? { pdf: state.pdf, error: state.error } : { pdf: null, error: null };
}

/**
 * Shows one page of a PDF with page navigation. Reports clicks as points and drags as rectangles,
 * both relative to the page. Children are rendered in an overlay sized to the page.
 */
export function PageCanvas({
  pdf,
  page,
  onPageChange,
  onClick,
  onRect,
  children,
  cursor = "crosshair",
}: {
  pdf: PDFDocumentProxy;
  page: number;
  onPageChange: (page: number) => void;
  onClick?: (point: { x: number; y: number }) => void;
  onRect?: (rect: RelRect) => void;
  /** Overlay content; receives the page width in PDF points so overlays can scale text with cqw units. */
  children?: ReactNode | ((pageWidthPts: number) => ReactNode);
  cursor?: string;
}) {
  const [rendered, setRendered] = useState<{ pdf: PDFDocumentProxy; page: number; image: string; widthPts: number } | null>(null);
  const current = rendered && rendered.pdf === pdf && rendered.page === page ? rendered : null;
  const image = current?.image ?? null;
  const widthPts = current?.widthPts ?? 612;
  const [drag, setDrag] = useState<{ x0: number; y0: number; x1: number; y1: number } | null>(null);
  const boxRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    let cancelled = false;
    (async () => {
      const p = await pdf.getPage(page + 1);
      const base = p.getViewport({ scale: 1 }).width;
      const canvas = await renderPage(pdf, page + 1, 900 / base);
      if (!cancelled) setRendered({ pdf, page, image: canvas.toDataURL("image/jpeg", 0.85), widthPts: base });
    })().catch(() => {
      // The document was closed (new file or page left) while this page was rendering.
    });
    return () => {
      cancelled = true;
    };
  }, [pdf, page]);

  const rel = (event: React.PointerEvent) => {
    const box = boxRef.current?.getBoundingClientRect();
    if (!box) return { x: 0, y: 0 };
    return { x: Math.min(1, Math.max(0, (event.clientX - box.left) / box.width)), y: Math.min(1, Math.max(0, (event.clientY - box.top) / box.height)) };
  };

  const finish = (event: React.PointerEvent) => {
    if (!drag) return;
    const { x, y } = rel(event);
    const rect = { x: Math.min(drag.x0, x), y: Math.min(drag.y0, y), w: Math.abs(x - drag.x0), h: Math.abs(y - drag.y0) };
    setDrag(null);
    if (onRect && rect.w > 0.01 && rect.h > 0.005) onRect(rect);
    else onClick?.({ x: drag.x0, y: drag.y0 });
  };

  return (
    <div>
      <div className="mb-3 flex items-center justify-between">
        <button type="button" onClick={() => onPageChange(page - 1)} disabled={page === 0} className="inline-flex items-center gap-1 rounded-full border border-slate-300 px-3 py-1.5 text-sm font-semibold text-slate-700 disabled:opacity-30">
          <ChevronLeft className="h-4 w-4" /> Prev
        </button>
        <span className="text-sm font-semibold text-slate-600">Page {page + 1} of {pdf.numPages}</span>
        <button type="button" onClick={() => onPageChange(page + 1)} disabled={page >= pdf.numPages - 1} className="inline-flex items-center gap-1 rounded-full border border-slate-300 px-3 py-1.5 text-sm font-semibold text-slate-700 disabled:opacity-30">
          Next <ChevronRight className="h-4 w-4" />
        </button>
      </div>
      <div className="flex justify-center rounded-2xl bg-slate-100 p-3">
        {image ? (
          <div
            ref={boxRef}
            className="relative inline-block touch-none select-none shadow-lg"
            style={{ cursor }}
            onPointerDown={(e) => {
              if (!onClick && !onRect) return;
              (e.target as Element).setPointerCapture?.(e.pointerId);
              const { x, y } = rel(e);
              setDrag({ x0: x, y0: y, x1: x, y1: y });
            }}
            onPointerMove={(e) => drag && setDrag({ ...drag, ...(() => { const p = rel(e); return { x1: p.x, y1: p.y }; })() })}
            onPointerUp={finish}
          >
            {/* eslint-disable-next-line @next/next/no-img-element -- rendered page preview */}
            <img src={image} alt={`Page ${page + 1}`} className="block max-h-[75vh] w-auto max-w-full" draggable={false} />
            <div className="pointer-events-none absolute inset-0 overflow-hidden" style={{ containerType: "inline-size" }}>{typeof children === "function" ? children(widthPts) : children}</div>
            {drag && onRect ? (
              <div
                className="pointer-events-none absolute border-2 border-dashed border-sky-500 bg-sky-400/20"
                style={{ left: `${Math.min(drag.x0, drag.x1) * 100}%`, top: `${Math.min(drag.y0, drag.y1) * 100}%`, width: `${Math.abs(drag.x1 - drag.x0) * 100}%`, height: `${Math.abs(drag.y1 - drag.y0) * 100}%` }}
              />
            ) : null}
          </div>
        ) : (
          <div className="flex h-96 items-center gap-2 text-sm text-slate-500"><LoaderCircle className="h-4 w-4 animate-spin" /> Loading page…</div>
        )}
      </div>
    </div>
  );
}
