"use client";

import { useEffect, useState } from "react";
import type { PDFDocumentProxy } from "pdfjs-dist";
import { LoaderCircle } from "lucide-react";
import { openPdf, renderPage } from "@/lib/pdfjs";

/** Renders small previews of every page of a PDF. Returns data URLs in page order. */
export function usePageThumbnails(file: File | null, width = 160) {
  // Results are tagged with the file and width they were made for, so a new file starts clean.
  type State = { file: File; width: number; thumbs: string[]; pageCount: number; error: string | null; done: boolean };
  const [state, setState] = useState<State | null>(null);

  useEffect(() => {
    if (!file) return;
    let cancelled = false;
    const holder: { pdf: PDFDocumentProxy | null } = { pdf: null };
    const publish = (patch: Partial<State>) => {
      if (!cancelled) setState((prev) => ({ ...(prev?.file === file && prev.width === width ? prev : { file, width, thumbs: [], pageCount: 0, error: null, done: false }), ...patch }));
    };

    (async () => {
      try {
        const pdf = await openPdf(await file.arrayBuffer());
        holder.pdf = pdf;
        if (cancelled) return;
        publish({ pageCount: pdf.numPages });
        const results: string[] = [];
        for (let n = 1; n <= pdf.numPages; n++) {
          const page = await pdf.getPage(n);
          const scale = width / page.getViewport({ scale: 1 }).width;
          const canvas = await renderPage(pdf, n, scale);
          if (cancelled) return;
          results.push(canvas.toDataURL("image/jpeg", 0.7));
          // Publish in batches so large documents show progress.
          if (n % 4 === 0 || n === pdf.numPages) publish({ thumbs: [...results] });
        }
        publish({ done: true });
      } catch (err) {
        const message = err instanceof Error && /password/i.test(err.message)
          ? "This PDF is password-protected. Use the Unlock PDF tool first."
          : "Could not read this PDF.";
        publish({ error: message, done: true });
      }
    })();

    return () => {
      cancelled = true;
      void holder.pdf?.loadingTask.destroy();
    };
  }, [file, width]);

  const current = file && state?.file === file && state.width === width ? state : null;
  return {
    thumbs: current?.thumbs ?? [],
    pageCount: current?.pageCount ?? 0,
    error: current?.error ?? null,
    loading: Boolean(file) && !current?.done,
  };
}

/** A grid of page previews where pages can be clicked to toggle selection. */
export function PageGrid({
  thumbs,
  pageCount,
  loading,
  selected,
  onToggle,
  rotations,
  badge,
}: {
  thumbs: string[];
  pageCount: number;
  loading: boolean;
  selected?: Set<number>;
  onToggle?: (index: number) => void;
  rotations?: number[];
  badge?: (index: number) => string | null;
}) {
  return (
    <div className="mt-5">
      {loading && thumbs.length < pageCount ? (
        <p className="mb-3 flex items-center gap-2 text-sm text-slate-500">
          <LoaderCircle className="h-4 w-4 animate-spin" /> Loading previews {thumbs.length}/{pageCount || "…"}
        </p>
      ) : null}
      <div className="grid grid-cols-3 gap-3 sm:grid-cols-4 md:grid-cols-5">
        {Array.from({ length: pageCount }, (_, index) => {
          const isSelected = selected?.has(index) ?? false;
          const label = badge?.(index);
          return (
            <button
              key={index}
              type="button"
              onClick={() => onToggle?.(index)}
              disabled={!onToggle}
              aria-pressed={isSelected}
              className={`group relative flex flex-col items-center rounded-2xl border-2 p-2 transition ${
                isSelected ? "border-sky-500 bg-sky-50" : "border-transparent bg-slate-50 hover:border-slate-300"
              }`}
            >
              <div className="flex aspect-[3/4] w-full items-center justify-center overflow-hidden">
                {thumbs[index] ? (
                  // eslint-disable-next-line @next/next/no-img-element -- data URL preview rendered in the browser
                  <img
                    src={thumbs[index]}
                    alt={`Page ${index + 1}`}
                    className="max-h-full max-w-full shadow-sm transition-transform"
                    style={{ transform: `rotate(${rotations?.[index] ?? 0}deg)` }}
                  />
                ) : (
                  <div className="h-full w-full animate-pulse rounded bg-slate-200" />
                )}
              </div>
              <span className="mt-1 text-xs font-semibold text-slate-600">{index + 1}</span>
              {label ? (
                <span className="absolute right-2 top-2 rounded-full bg-slate-900 px-2 py-0.5 text-[10px] font-bold text-white">{label}</span>
              ) : null}
            </button>
          );
        })}
      </div>
    </div>
  );
}
