"use client";

import { useState } from "react";
import { diffWords, type Change } from "diff";
import { BROWSER_PRIVACY, FileChip, FileDrop, JobStatus, PrimaryButton, SideInfo, ToolWorkspace, useToolJob } from "@/components/tool-ui";
import { FriendlyError } from "@/lib/pdf-utils";
import { getPageText, openPdf } from "@/lib/pdfjs";

type PageDiff = { page: number; changes: Change[]; added: number; removed: number };

async function readAllText(file: File): Promise<string[]> {
  const pdf = await openPdf(await file.arrayBuffer()).catch(() => {
    throw new FriendlyError(`"${file.name}" could not be opened. If it is password-protected, unlock it first.`);
  });
  try {
    const pages: string[] = [];
    for (let n = 1; n <= pdf.numPages; n++) pages.push(await getPageText(pdf, n));
    return pages;
  } finally {
    void pdf.loadingTask.destroy();
  }
}

const countWords = (text: string) => text.trim().split(/\s+/).filter(Boolean).length;

export function ComparePdfTool() {
  const [original, setOriginal] = useState<File | null>(null);
  const [revised, setRevised] = useState<File | null>(null);
  const [diffs, setDiffs] = useState<PageDiff[] | null>(null);
  const [onlyChanged, setOnlyChanged] = useState(true);
  const job = useToolJob();

  const compare = () =>
    job.run(async (report) => {
      if (!original || !revised) throw new FriendlyError("Choose both PDFs to compare.");
      report("Reading the original…");
      const a = await readAllText(original);
      report("Reading the revised version…");
      const b = await readAllText(revised);
      if (a.join("").trim() === "" && b.join("").trim() === "") throw new FriendlyError("Neither PDF contains selectable text (they may be scans). Run OCR PDF on both first.");
      const result: PageDiff[] = [];
      for (let i = 0; i < Math.max(a.length, b.length); i++) {
        report(`Comparing page ${i + 1}…`);
        const changes = diffWords(a[i] ?? "", b[i] ?? "");
        result.push({
          page: i + 1,
          changes,
          added: changes.filter((c) => c.added).reduce((s, c) => s + countWords(c.value), 0),
          removed: changes.filter((c) => c.removed).reduce((s, c) => s + countWords(c.value), 0),
        });
      }
      setDiffs(result);
      const changed = result.filter((d) => d.added || d.removed).length;
      return {
        files: [],
        message: changed === 0 ? "No text differences found. The documents' text is identical." : `Found differences on ${changed} of ${result.length} page${result.length === 1 ? "" : "s"}. Added text is green, removed text is red.`,
      };
    });

  const shown = diffs?.filter((d) => !onlyChanged || d.added || d.removed) ?? [];

  return (
    <ToolWorkspace side={<SideInfo title="Compare documents" points={[BROWSER_PRIVACY, "Compares the text of each page, word by word.", "For scanned PDFs, run OCR PDF first so there is text to compare."]} />}>
      <div className="grid gap-4 md:grid-cols-2">
        <div>
          <div className="mb-2 text-sm font-semibold text-slate-700">Original</div>
          {original ? <FileChip file={original} onRemove={() => { setOriginal(null); setDiffs(null); job.reset(); }} /> : <FileDrop accept="application/pdf,.pdf" label="Original PDF" onFiles={([f]) => setOriginal(f)} />}
        </div>
        <div>
          <div className="mb-2 text-sm font-semibold text-slate-700">Revised</div>
          {revised ? <FileChip file={revised} onRemove={() => { setRevised(null); setDiffs(null); job.reset(); }} /> : <FileDrop accept="application/pdf,.pdf" label="Revised PDF" onFiles={([f]) => setRevised(f)} />}
        </div>
      </div>
      <div className="mt-5">
        <PrimaryButton onClick={compare} busy={job.busy} disabled={!original || !revised}>Compare PDFs</PrimaryButton>
      </div>
      <JobStatus job={job} />
      {diffs ? (
        <div className="mt-6">
          <label className="mb-3 flex items-center gap-2 text-sm text-slate-700">
            <input type="checkbox" checked={onlyChanged} onChange={(e) => setOnlyChanged(e.target.checked)} /> Show only pages with changes
          </label>
          <div className="space-y-4">
            {shown.map((d) => (
              <section key={d.page} className="rounded-2xl border border-slate-200">
                <header className="flex items-center justify-between border-b border-slate-200 bg-slate-50 px-4 py-2 text-sm">
                  <span className="font-semibold text-slate-800">Page {d.page}</span>
                  <span className="text-xs text-slate-500"><span className="text-emerald-700">+{d.added}</span> / <span className="text-rose-700">−{d.removed}</span> words</span>
                </header>
                <p className="max-h-96 overflow-auto whitespace-pre-wrap px-4 py-3 text-sm leading-6 text-slate-700">
                  {d.changes.map((c, i) => (
                    <span key={i} className={c.added ? "rounded bg-emerald-100 text-emerald-900" : c.removed ? "rounded bg-rose-100 text-rose-900 line-through" : ""}>{c.value}</span>
                  ))}
                </p>
              </section>
            ))}
          </div>
        </div>
      ) : null}
    </ToolWorkspace>
  );
}
