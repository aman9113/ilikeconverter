"use client";

import { useCallback, useRef, useState, type ReactNode } from "react";
import { Download, FileUp, LoaderCircle, RotateCcw, X } from "lucide-react";
import { formatBytes, FriendlyError, MAX_FILE_MB } from "@/lib/pdf-utils";
import { zipFiles, type OutputFile } from "@/lib/zip";

/* ---------- File drop zone ---------- */

export function FileDrop({
  accept,
  multiple = false,
  label,
  hint,
  onFiles,
  capture,
}: {
  accept: string;
  multiple?: boolean;
  label: string;
  hint?: string;
  onFiles: (files: File[]) => void;
  capture?: "environment";
}) {
  const inputRef = useRef<HTMLInputElement | null>(null);
  const [dragging, setDragging] = useState(false);
  const [rejected, setRejected] = useState<string | null>(null);

  const accepts = (file: File) =>
    accept.split(",").some((rule) => {
      const r = rule.trim().toLowerCase();
      if (r.startsWith(".")) return file.name.toLowerCase().endsWith(r);
      if (r.endsWith("/*")) return file.type.toLowerCase().startsWith(r.slice(0, -1));
      return file.type.toLowerCase() === r;
    });

  const handle = (list: FileList | null) => {
    const files = Array.from(list ?? []);
    const tooBig = files.filter((file) => file.size > MAX_FILE_MB * 1024 * 1024);
    const wrongType = files.filter((file) => !accepts(file));
    const ok = files.filter((file) => accepts(file) && file.size <= MAX_FILE_MB * 1024 * 1024);
    const problems = [
      wrongType.length ? `${wrongType.length} file${wrongType.length > 1 ? "s were" : " was"} skipped because of the file type` : "",
      tooBig.length ? `${tooBig.length} file${tooBig.length > 1 ? "s are" : " is"} larger than ${MAX_FILE_MB} MB` : "",
    ].filter(Boolean);
    setRejected(problems.length ? `${problems.join("; ")}.` : null);
    if (ok.length) onFiles(multiple ? ok : ok.slice(0, 1));
  };

  return (
    <div>
      <div
        role="button"
        tabIndex={0}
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
        onDrop={(event) => {
          event.preventDefault();
          setDragging(false);
          handle(event.dataTransfer.files);
        }}
        className={`flex cursor-pointer flex-col items-center justify-center rounded-[28px] border-2 border-dashed px-6 py-12 text-center transition ${
          dragging ? "border-sky-500 bg-sky-50" : "border-slate-300 bg-slate-50 hover:border-slate-400 hover:bg-slate-100"
        }`}
      >
        <div className="mb-4 flex h-16 w-16 items-center justify-center rounded-full bg-sky-100 text-sky-700">
          <FileUp className="h-8 w-8" />
        </div>
        <h3 className="text-xl font-bold text-slate-900">{label}</h3>
        <p className="mt-2 max-w-md text-sm text-slate-500">{hint ?? "or click to choose a file from your device."}</p>
        <input
          ref={inputRef}
          type="file"
          accept={accept}
          multiple={multiple}
          capture={capture}
          className="hidden"
          onChange={(event) => {
            handle(event.target.files);
            event.target.value = "";
          }}
        />
      </div>
      {rejected ? <p className="mt-3 text-sm text-rose-600">{rejected}</p> : null}
    </div>
  );
}

/* ---------- Chosen-file chip ---------- */

export function FileChip({ file, onRemove, extra }: { file: File; onRemove?: () => void; extra?: ReactNode }) {
  return (
    <div className="flex items-center gap-3 rounded-2xl border border-slate-200 bg-slate-50 px-4 py-3 text-sm text-slate-700">
      <div className="min-w-0 flex-1">
        <div className="truncate font-medium">{file.name}</div>
        <div className="text-xs text-slate-500">
          {formatBytes(file.size)}
          {extra ? <> · {extra}</> : null}
        </div>
      </div>
      {onRemove ? (
        <button type="button" onClick={onRemove} aria-label={`Remove ${file.name}`} className="rounded-lg p-1.5 text-slate-500 hover:bg-white hover:text-rose-600">
          <X className="h-4 w-4" />
        </button>
      ) : null}
    </div>
  );
}

/* ---------- Layout ---------- */

export function ToolWorkspace({ children, side }: { children: ReactNode; side?: ReactNode }) {
  return (
    <div className={`grid gap-8 ${side ? "lg:grid-cols-[1.25fr_0.75fr]" : ""}`}>
      <div className="min-w-0 rounded-[32px] border border-slate-200 bg-white p-5 shadow-sm sm:p-7">{children}</div>
      {side ? <aside className="h-fit rounded-[32px] border border-slate-200 bg-white p-6 shadow-sm">{side}</aside> : null}
    </div>
  );
}

export function Field({ label, children, hint }: { label: string; children: ReactNode; hint?: string }) {
  return (
    <label className="block">
      <span className="mb-1.5 block text-sm font-semibold text-slate-700">{label}</span>
      {children}
      {hint ? <span className="mt-1 block text-xs text-slate-500">{hint}</span> : null}
    </label>
  );
}

export const inputClass =
  "w-full rounded-xl border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 outline-none transition focus:border-sky-500 focus:ring-2 focus:ring-sky-100";

export function Segmented<T extends string>({ value, options, onChange }: { value: T; options: { value: T; label: string }[]; onChange: (v: T) => void }) {
  return (
    <div className="inline-flex flex-wrap gap-1 rounded-2xl bg-slate-100 p-1">
      {options.map((option) => (
        <button
          key={option.value}
          type="button"
          onClick={() => onChange(option.value)}
          className={`rounded-xl px-3 py-1.5 text-sm font-semibold transition ${value === option.value ? "bg-white text-slate-900 shadow-sm" : "text-slate-500 hover:text-slate-800"}`}
        >
          {option.label}
        </button>
      ))}
    </div>
  );
}

export function PrimaryButton({ children, onClick, disabled, busy }: { children: ReactNode; onClick: () => void; disabled?: boolean; busy?: boolean }) {
  return (
    <button
      type="button"
      onClick={onClick}
      disabled={disabled || busy}
      className="inline-flex items-center justify-center rounded-full bg-slate-900 px-6 py-3 text-sm font-semibold text-white transition hover:bg-slate-800 disabled:cursor-not-allowed disabled:bg-slate-300"
    >
      {busy ? <LoaderCircle className="mr-2 h-4 w-4 animate-spin" /> : null}
      {children}
    </button>
  );
}

/* ---------- Running a job and offering downloads ---------- */

type Result = { files: OutputFile[]; message?: string };

/** State for a tool's processing step: busy flag, progress text, error, and downloadable results. */
export function useToolJob() {
  const [busy, setBusy] = useState(false);
  const [progress, setProgress] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [result, setResult] = useState<Result | null>(null);

  const run = useCallback(async (job: (report: (text: string) => void) => Promise<Result>) => {
    setBusy(true);
    setError(null);
    setResult(null);
    setProgress(null);
    try {
      setResult(await job((text) => setProgress(text)));
    } catch (err) {
      // Expected problems (wrong password, bad page range) are shown to the user; only log real failures.
      if (!(err instanceof FriendlyError)) console.error(err);
      setError(err instanceof FriendlyError ? err.message : "Something went wrong while processing this file. Please check the file and try again.");
    } finally {
      setBusy(false);
      setProgress(null);
    }
  }, []);

  const reset = useCallback(() => {
    setResult(null);
    setError(null);
  }, []);

  return { busy, progress, error, result, run, reset, setError };
}

export function JobStatus({ job, onStartOver }: { job: ReturnType<typeof useToolJob>; onStartOver?: () => void }) {
  if (job.busy) {
    return (
      <div className="mt-5 flex items-center gap-3 rounded-2xl border border-sky-200 bg-sky-50 px-4 py-3 text-sm text-sky-800">
        <LoaderCircle className="h-4 w-4 animate-spin" /> {job.progress ?? "Processing…"}
      </div>
    );
  }
  if (job.error) {
    return <p className="mt-5 rounded-2xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-800">{job.error}</p>;
  }
  if (job.result) {
    return <Downloads result={job.result} onStartOver={onStartOver} />;
  }
  return null;
}

/** Saves a blob as a file. The temporary URL is created on click and released right after. */
export function saveBlob(blob: Blob, name: string) {
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  link.download = name;
  document.body.appendChild(link);
  link.click();
  link.remove();
  setTimeout(() => URL.revokeObjectURL(url), 10_000);
}

function Downloads({ result, onStartOver }: { result: Result; onStartOver?: () => void }) {
  const [zipping, setZipping] = useState(false);

  const downloadZip = async () => {
    setZipping(true);
    try {
      saveBlob(await zipFiles(result.files), "ilikeconverter-files.zip");
    } finally {
      setZipping(false);
    }
  };

  const total = result.files.reduce((sum, file) => sum + file.blob.size, 0);

  return (
    <div className="mt-5 rounded-2xl border border-emerald-200 bg-emerald-50 p-4">
      <p className="text-sm font-semibold text-emerald-900">{result.message ?? "Done! Your file is ready."}</p>
      {result.files.length > 0 ? (
        <>
          <ul className="mt-3 max-h-64 space-y-2 overflow-auto">
            {result.files.map((file, index) => (
              <li key={`${file.name}-${index}`} className="flex items-center justify-between gap-3 rounded-xl bg-white px-3 py-2 text-sm">
                <span className="truncate text-slate-700">{file.name}</span>
                <span className="flex shrink-0 items-center gap-3">
                  <span className="text-xs text-slate-500">{formatBytes(file.blob.size)}</span>
                  <button type="button" onClick={() => saveBlob(file.blob, file.name)} className="inline-flex items-center gap-1 font-semibold text-sky-700 hover:text-sky-900">
                    <Download className="h-4 w-4" /> Download
                  </button>
                </span>
              </li>
            ))}
          </ul>
          <div className="mt-3 flex flex-wrap items-center gap-3">
            {result.files.length > 1 ? (
              <button type="button" onClick={downloadZip} disabled={zipping} className="inline-flex items-center gap-2 rounded-full bg-slate-900 px-4 py-2 text-sm font-semibold text-white hover:bg-slate-800 disabled:bg-slate-400">
                {zipping ? <LoaderCircle className="h-4 w-4 animate-spin" /> : <Download className="h-4 w-4" />} Download all {result.files.length} files (.zip)
              </button>
            ) : null}
            <span className="text-xs text-emerald-800">Total {formatBytes(total)}</span>
          </div>
        </>
      ) : null}
      {onStartOver ? (
        <button type="button" onClick={onStartOver} className="mt-3 inline-flex items-center gap-1 text-sm font-semibold text-slate-600 hover:text-slate-900">
          <RotateCcw className="h-4 w-4" /> Start over with another file
        </button>
      ) : null}
    </div>
  );
}

export function SideInfo({ title, points }: { title: string; points: string[] }) {
  return (
    <>
      <h3 className="text-lg font-bold text-slate-900">{title}</h3>
      <ul className="mt-4 space-y-3 text-sm text-slate-600">
        {points.map((point) => (
          <li key={point} className="flex gap-2">
            <span className="mt-1.5 h-1.5 w-1.5 shrink-0 rounded-full bg-emerald-500" />
            {point}
          </li>
        ))}
      </ul>
    </>
  );
}

export const BROWSER_PRIVACY = "Runs entirely in your browser. Your file is never uploaded.";
export const SERVER_PRIVACY = "Your file is sent securely to our server for conversion and deleted as soon as the result is returned.";
