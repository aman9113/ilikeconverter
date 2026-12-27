"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { PDFDocument } from "@cantoo/pdf-lib";
import { ArrowDown, ArrowUp, FileUp, LoaderCircle, ShieldCheck, Sparkles, Trash2 } from "lucide-react";

type QueuedFile = {
  id: string;
  file: File;
  pages: number | null;
  error: string | null;
};

const isPdf = (file: File) => file.type === "application/pdf" || file.name.toLowerCase().endsWith(".pdf");

const fileKey = (file: File) => `${file.name}-${file.size}-${file.lastModified}`;

async function countPages(file: File): Promise<{ pages: number | null; error: string | null }> {
  try {
    const pdf = await PDFDocument.load(await file.arrayBuffer());
    return { pages: pdf.getPageCount(), error: null };
  } catch (error) {
    const encrypted = error instanceof Error && /encrypt/i.test(error.message);
    return {
      pages: null,
      error: encrypted ? "This PDF is password-protected and cannot be merged." : "This file could not be read as a valid PDF.",
    };
  }
}

export function PdfMergeTool() {
  const inputRef = useRef<HTMLInputElement | null>(null);
  const nextId = useRef(0);
  const [files, setFiles] = useState<QueuedFile[]>([]);
  const [busy, setBusy] = useState(false);
  const [dragging, setDragging] = useState(false);
  const [message, setMessage] = useState<string | null>(null);
  const [downloadUrl, setDownloadUrl] = useState<string | null>(null);

  // Release the previous download URL whenever it changes or the tool unmounts.
  useEffect(() => {
    return () => {
      if (downloadUrl) URL.revokeObjectURL(downloadUrl);
    };
  }, [downloadUrl]);

  const totalPages = useMemo(() => files.reduce((count, item) => count + (item.pages ?? 0), 0), [files]);
  const hasInvalid = files.some((item) => item.error !== null);
  const stillReading = files.some((item) => item.pages === null && item.error === null);

  const resetResult = () => {
    setMessage(null);
    setDownloadUrl(null);
  };

  const addFiles = async (incoming: File[]) => {
    if (incoming.length === 0) return;
    resetResult();

    const rejected = incoming.filter((file) => !isPdf(file));
    const existing = new Set(files.map((item) => fileKey(item.file)));
    const accepted = incoming.filter((file) => isPdf(file) && !existing.has(fileKey(file)));

    if (rejected.length > 0) {
      setMessage(`Skipped ${rejected.length} non-PDF file${rejected.length === 1 ? "" : "s"}. Only PDF files can be merged.`);
    }
    if (accepted.length === 0) return;

    const queued: QueuedFile[] = accepted.map((file) => ({ id: `file-${nextId.current++}`, file, pages: null, error: null }));
    setFiles((current) => [...current, ...queued]);

    await Promise.all(
      queued.map(async (item) => {
        const result = await countPages(item.file);
        setFiles((current) => current.map((entry) => (entry.id === item.id ? { ...entry, ...result } : entry)));
      }),
    );
  };

  const handleInput = (event: React.ChangeEvent<HTMLInputElement>) => {
    void addFiles(Array.from(event.target.files ?? []));
    // Clear the input so the same file can be chosen again after removing it.
    event.target.value = "";
  };

  const handleDrop = (event: React.DragEvent<HTMLDivElement>) => {
    event.preventDefault();
    setDragging(false);
    void addFiles(Array.from(event.dataTransfer.files));
  };

  const removeFile = (id: string) => {
    resetResult();
    setFiles((current) => current.filter((item) => item.id !== id));
  };

  const moveFile = (index: number, direction: -1 | 1) => {
    const target = index + direction;
    if (target < 0 || target >= files.length) return;
    resetResult();
    setFiles((current) => {
      const next = [...current];
      [next[index], next[target]] = [next[target], next[index]];
      return next;
    });
  };

  const mergeFiles = async () => {
    if (files.length < 2) {
      setMessage("Please add at least two PDF files to merge.");
      return;
    }
    if (hasInvalid) {
      setMessage("Remove the files marked with an error before merging.");
      return;
    }

    setBusy(true);
    resetResult();

    try {
      const mergedPdf = await PDFDocument.create();

      for (const { file } of files) {
        const sourcePdf = await PDFDocument.load(await file.arrayBuffer());
        const copiedPages = await mergedPdf.copyPages(sourcePdf, sourcePdf.getPageIndices());
        copiedPages.forEach((page) => mergedPdf.addPage(page));
      }

      const mergedBytes = await mergedPdf.save();
      const blob = new Blob([new Uint8Array(mergedBytes)], { type: "application/pdf" });
      setDownloadUrl(URL.createObjectURL(blob));
      setMessage(`Success! Merged ${files.length} PDF files (${mergedPdf.getPageCount()} pages) into one file.`);
    } catch (error) {
      console.error(error);
      setMessage("We could not merge these PDFs. Please check that each file is valid and not corrupted.");
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="grid gap-8 lg:grid-cols-[1.2fr_0.8fr]">
      <div className="rounded-[32px] border border-slate-200 bg-white p-5 shadow-sm sm:p-7">
        <div
          role="button"
          tabIndex={0}
          className={`flex cursor-pointer flex-col items-center justify-center rounded-[28px] border-2 border-dashed px-6 py-12 text-center transition ${
            dragging ? "border-sky-500 bg-sky-50" : "border-slate-300 bg-slate-50 hover:border-slate-400 hover:bg-slate-100"
          }`}
          onClick={() => inputRef.current?.click()}
          onKeyDown={(event) => {
            if (event.key === "Enter" || event.key === " ") {
              event.preventDefault();
              inputRef.current?.click();
            }
          }}
          onDragOver={(event) => {
            event.preventDefault();
            setDragging(true);
          }}
          onDragLeave={() => setDragging(false)}
          onDrop={handleDrop}
        >
          <div className="mb-4 flex h-16 w-16 items-center justify-center rounded-full bg-sky-100 text-sky-700">
            <FileUp className="h-8 w-8" />
          </div>
          <h3 className="text-xl font-bold text-slate-900">Drop PDF files here</h3>
          <p className="mt-2 max-w-md text-sm text-slate-500">or click to choose PDFs. You can add more files at any time.</p>
          <input ref={inputRef} type="file" multiple accept="application/pdf,.pdf" className="hidden" onChange={handleInput} />
        </div>

        {files.length > 0 ? (
          <ol className="mt-6 space-y-3">
            {files.map((item, index) => (
              <li
                key={item.id}
                className={`flex items-center gap-3 rounded-2xl border px-4 py-3 text-sm ${
                  item.error ? "border-rose-200 bg-rose-50 text-rose-800" : "border-slate-200 bg-slate-50 text-slate-700"
                }`}
              >
                <span className="w-5 shrink-0 text-xs font-bold text-slate-400">{index + 1}</span>
                <div className="min-w-0 flex-1">
                  <div className="truncate font-medium">{item.file.name}</div>
                  <div className="text-xs text-slate-500">
                    {(item.file.size / 1024 / 1024).toFixed(2)} MB ·{" "}
                    {item.error ?? (item.pages === null ? "Reading…" : `${item.pages} page${item.pages === 1 ? "" : "s"}`)}
                  </div>
                </div>
                <div className="flex shrink-0 items-center gap-1">
                  <button
                    type="button"
                    aria-label={`Move ${item.file.name} up`}
                    disabled={busy || index === 0}
                    onClick={() => moveFile(index, -1)}
                    className="rounded-lg p-1.5 text-slate-500 transition hover:bg-white hover:text-slate-900 disabled:opacity-30"
                  >
                    <ArrowUp className="h-4 w-4" />
                  </button>
                  <button
                    type="button"
                    aria-label={`Move ${item.file.name} down`}
                    disabled={busy || index === files.length - 1}
                    onClick={() => moveFile(index, 1)}
                    className="rounded-lg p-1.5 text-slate-500 transition hover:bg-white hover:text-slate-900 disabled:opacity-30"
                  >
                    <ArrowDown className="h-4 w-4" />
                  </button>
                  <button
                    type="button"
                    aria-label={`Remove ${item.file.name}`}
                    disabled={busy}
                    onClick={() => removeFile(item.id)}
                    className="rounded-lg p-1.5 text-slate-500 transition hover:bg-white hover:text-rose-600 disabled:opacity-30"
                  >
                    <Trash2 className="h-4 w-4" />
                  </button>
                </div>
              </li>
            ))}
          </ol>
        ) : null}

        <div className="mt-6 flex flex-wrap items-center gap-3">
          <button
            type="button"
            onClick={mergeFiles}
            disabled={busy || stillReading || files.length < 2}
            className="inline-flex items-center justify-center rounded-full bg-slate-900 px-6 py-3 text-sm font-semibold text-white transition hover:bg-slate-800 disabled:cursor-not-allowed disabled:bg-slate-300"
          >
            {busy ? <><LoaderCircle className="mr-2 h-4 w-4 animate-spin" /> Processing...</> : "Merge PDF"}
          </button>
          {downloadUrl ? (
            <a href={downloadUrl} download="merged.pdf" className="inline-flex items-center justify-center rounded-full border border-slate-300 bg-white px-6 py-3 text-sm font-semibold text-slate-800 transition hover:bg-slate-50">
              Download result
            </a>
          ) : null}
          {files.length > 0 && !busy ? (
            <button
              type="button"
              onClick={() => {
                resetResult();
                setFiles([]);
              }}
              className="text-sm font-semibold text-slate-500 transition hover:text-slate-900"
            >
              Clear all
            </button>
          ) : null}
        </div>

        {message ? <p className="mt-5 rounded-2xl border border-slate-200 bg-slate-50 px-4 py-3 text-sm text-slate-700">{message}</p> : null}
      </div>

      <aside className="rounded-[32px] border border-slate-200 bg-slate-950 p-6 text-white shadow-lg">
        <div className="inline-flex items-center gap-2 rounded-full bg-white/10 px-3 py-1 text-xs font-semibold uppercase tracking-[0.2em] text-sky-300">
          <Sparkles className="h-3.5 w-3.5" /> Private merge
        </div>
        <h3 className="mt-6 text-2xl font-bold">Everything in one document</h3>
        <ul className="mt-6 space-y-4 text-sm text-slate-300">
          <li className="flex items-start gap-3"><ShieldCheck className="mt-0.5 h-4 w-4 text-emerald-400" /> Runs entirely in your browser. Your files are never uploaded.</li>
          <li className="flex items-start gap-3"><ShieldCheck className="mt-0.5 h-4 w-4 text-emerald-400" /> Reorder files with the arrows to set the final page order.</li>
          <li className="flex items-start gap-3"><ShieldCheck className="mt-0.5 h-4 w-4 text-emerald-400" /> Download the merged PDF as soon as it is ready.</li>
        </ul>

        <div className="mt-8 grid grid-cols-2 gap-3">
          <div className="rounded-2xl border border-white/10 bg-white/5 p-4">
            <div className="text-xs uppercase tracking-[0.18em] text-slate-400">Files</div>
            <div className="mt-3 text-3xl font-black">{files.length}</div>
          </div>
          <div className="rounded-2xl border border-white/10 bg-white/5 p-4">
            <div className="text-xs uppercase tracking-[0.18em] text-slate-400">Pages</div>
            <div className="mt-3 text-3xl font-black">{totalPages}</div>
          </div>
        </div>
      </aside>
    </div>
  );
}
