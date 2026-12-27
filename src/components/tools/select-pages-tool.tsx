"use client";

import { useState } from "react";
import { PageGrid, usePageThumbnails } from "@/components/page-thumbnails";
import { BROWSER_PRIVACY, Field, FileChip, FileDrop, inputClass, JobStatus, PrimaryButton, SideInfo, ToolWorkspace, useToolJob } from "@/components/tool-ui";
import { baseName, copyPagesToNewPdf, FriendlyError, loadPdf, parsePageRanges, toPdfBlob } from "@/lib/pdf-utils";

/** Shared UI for Remove pages and Extract pages: pick pages by clicking previews or typing ranges. */
export function SelectPagesTool({ mode }: { mode: "remove" | "extract" }) {
  const [file, setFile] = useState<File | null>(null);
  const [selected, setSelected] = useState<Set<number>>(new Set());
  const [separate, setSeparate] = useState(false);
  const { thumbs, pageCount, loading, error } = usePageThumbnails(file);
  const job = useToolJob();

  const toggle = (index: number) => {
    job.reset();
    setSelected((current) => {
      const next = new Set(current);
      if (next.has(index)) next.delete(index);
      else next.add(index);
      return next;
    });
  };

  const rangeText = [...selected].sort((a, b) => a - b).map((i) => i + 1).join(", ");

  const applyRange = (text: string) => {
    job.reset();
    if (!text.trim()) return setSelected(new Set());
    try {
      setSelected(new Set(parsePageRanges(text, pageCount)));
    } catch {
      /* keep the previous selection while the user is still typing */
    }
  };

  const process = () =>
    job.run(async () => {
      if (!file) throw new FriendlyError("Choose a PDF first.");
      if (selected.size === 0) throw new FriendlyError(`Select at least one page to ${mode}.`);
      const source = await loadPdf(file);
      const total = source.getPageCount();
      const chosen = [...selected].sort((a, b) => a - b);
      const name = baseName(file.name);

      if (mode === "remove") {
        const keep = Array.from({ length: total }, (_, i) => i).filter((i) => !selected.has(i));
        if (keep.length === 0) throw new FriendlyError("You can't remove every page. Leave at least one page.");
        const out = await copyPagesToNewPdf(source, keep);
        return { files: [{ name: `${name}-edited.pdf`, blob: toPdfBlob(await out.save()) }], message: `Removed ${chosen.length} page${chosen.length === 1 ? "" : "s"}. ${keep.length} remain.` };
      }

      if (separate) {
        const files = [];
        for (const index of chosen) {
          const out = await copyPagesToNewPdf(source, [index]);
          files.push({ name: `${name}-page-${index + 1}.pdf`, blob: toPdfBlob(await out.save()) });
        }
        return { files, message: `Extracted ${files.length} pages as separate files.` };
      }
      const out = await copyPagesToNewPdf(source, chosen);
      return { files: [{ name: `${name}-extracted.pdf`, blob: toPdfBlob(await out.save()) }], message: `Extracted ${chosen.length} page${chosen.length === 1 ? "" : "s"} into a new PDF.` };
    });

  const verb = mode === "remove" ? "Remove" : "Extract";

  return (
    <ToolWorkspace
      side={
        <SideInfo
          title={`How to ${mode} pages`}
          points={[BROWSER_PRIVACY, `Click pages to select them, or type ranges like 2-4, 7.`, mode === "remove" ? "Selected pages are deleted; everything else is kept in order." : "Selected pages are copied into a new PDF in page order."]}
        />
      }
    >
      {!file ? (
        <FileDrop accept="application/pdf,.pdf" label={`Drop a PDF to ${mode} pages`} onFiles={([f]) => { setFile(f); setSelected(new Set()); job.reset(); }} />
      ) : (
        <div>
          <FileChip file={file} extra={pageCount ? `${pageCount} pages · ${selected.size} selected` : "Reading…"} onRemove={() => { setFile(null); job.reset(); }} />
          {error ? <p className="mt-4 text-sm text-rose-600">{error}</p> : null}
          <div className="mt-5 grid gap-4 sm:grid-cols-[1fr_auto] sm:items-end">
            <Field label={`Pages to ${mode}`} hint="Click previews below or type page numbers.">
              <input key={rangeText} className={inputClass} defaultValue={rangeText} placeholder="e.g. 2-4, 7" onBlur={(e) => applyRange(e.target.value)} onKeyDown={(e) => e.key === "Enter" && applyRange(e.currentTarget.value)} />
            </Field>
            {mode === "extract" ? (
              <label className="flex items-center gap-2 pb-2 text-sm text-slate-700">
                <input type="checkbox" checked={separate} onChange={(e) => setSeparate(e.target.checked)} /> Each page as a separate PDF
              </label>
            ) : null}
          </div>
          <PageGrid thumbs={thumbs} pageCount={pageCount} loading={loading} selected={selected} onToggle={toggle} badge={(i) => (selected.has(i) ? (mode === "remove" ? "Remove" : "✓") : null)} />
          <div className="mt-6">
            <PrimaryButton onClick={process} busy={job.busy} disabled={selected.size === 0}>{verb} {selected.size || ""} page{selected.size === 1 ? "" : "s"}</PrimaryButton>
          </div>
          <JobStatus job={job} onStartOver={() => { setFile(null); job.reset(); }} />
        </div>
      )}
    </ToolWorkspace>
  );
}
