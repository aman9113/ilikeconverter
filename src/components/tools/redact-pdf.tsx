"use client";

import { useState } from "react";
import { Search, Trash2 } from "lucide-react";
import { PDFDocument } from "@cantoo/pdf-lib";
import { PageCanvas, usePdfjsDoc, type RelRect } from "@/components/page-canvas";
import { BROWSER_PRIVACY, Field, FileChip, FileDrop, inputClass, JobStatus, PrimaryButton, ToolWorkspace, useToolJob } from "@/components/tool-ui";
import { baseName, FriendlyError, loadPdf, toPdfBlob } from "@/lib/pdf-utils";
import { canvasToBlob, getPageTextItems, renderPage } from "@/lib/pdfjs";

type Mark = { id: number; page: number; rect: RelRect };
let nextId = 0;

export function RedactPdfTool() {
  const [file, setFile] = useState<File | null>(null);
  const { pdf, error } = usePdfjsDoc(file);
  const [page, setPage] = useState(0);
  const [marks, setMarks] = useState<Mark[]>([]);
  const [term, setTerm] = useState("");
  const [searchInfo, setSearchInfo] = useState<string | null>(null);
  const job = useToolJob();

  const addMark = (rect: RelRect) => {
    job.reset();
    setMarks((list) => [...list, { id: nextId++, page, rect }]);
  };

  const findText = async () => {
    if (!pdf || !term.trim()) return;
    const needle = term.trim().toLowerCase();
    const found: Mark[] = [];
    for (let n = 1; n <= pdf.numPages; n++) {
      const { items, width, height } = await getPageTextItems(pdf, n);
      for (const item of items) {
        const haystack = item.str.toLowerCase();
        let from = haystack.indexOf(needle);
        while (from !== -1) {
          // Approximate the matched part's position by its share of the text run.
          const charW = item.width / Math.max(1, item.str.length);
          found.push({
            id: nextId++,
            page: n - 1,
            rect: { x: (item.x + charW * from - 1) / width, y: (item.y - item.height - 1) / height, w: (charW * needle.length + 2) / width, h: (item.height * 1.25 + 2) / height },
          });
          from = haystack.indexOf(needle, from + needle.length);
        }
      }
    }
    setMarks((list) => [...list, ...found]);
    setSearchInfo(found.length ? `Marked ${found.length} match${found.length === 1 ? "" : "es"} for "${term.trim()}". Check each page before applying.` : `No text matching "${term.trim()}" was found. Scanned pages contain images, not text; mark those areas by dragging.`);
    job.reset();
  };

  const apply = () =>
    job.run(async (report) => {
      if (!file || !pdf) throw new FriendlyError("Choose a PDF first.");
      if (marks.length === 0) throw new FriendlyError("Drag over the areas you want to black out, or search for text.");
      const source = await loadPdf(file);
      const out = await PDFDocument.create();
      const affected = new Set(marks.map((m) => m.page));
      for (let i = 0; i < source.getPageCount(); i++) {
        if (!affected.has(i)) {
          const [copied] = await out.copyPages(source, [i]);
          out.addPage(copied);
          continue;
        }
        report(`Redacting page ${i + 1}…`);
        // Flatten the page to an image with black boxes: the hidden text is truly gone, not just covered.
        const canvas = await renderPage(pdf, i + 1, 2);
        const ctx = canvas.getContext("2d");
        if (!ctx) throw new Error("Canvas unavailable");
        ctx.fillStyle = "#000000";
        for (const m of marks.filter((mark) => mark.page === i)) {
          ctx.fillRect(m.rect.x * canvas.width, m.rect.y * canvas.height, m.rect.w * canvas.width, m.rect.h * canvas.height);
        }
        const png = await canvasToBlob(canvas, "image/png");
        const image = await out.embedPng(new Uint8Array(await png.arrayBuffer()));
        const original = source.getPage(i);
        const { width, height } = original.getSize();
        out.addPage([width, height]).drawImage(image, { x: 0, y: 0, width, height });
      }
      return {
        files: [{ name: `${baseName(file.name)}-redacted.pdf`, blob: toPdfBlob(await out.save()) }],
        message: `Redacted ${marks.length} area${marks.length === 1 ? "" : "s"} on ${affected.size} page${affected.size === 1 ? "" : "s"}. Redacted pages were flattened so the hidden content can't be recovered.`,
      };
    });

  return (
    <ToolWorkspace>
      {!file ? (
        <FileDrop accept="application/pdf,.pdf" label="Drop a PDF to redact" hint={`or click to choose a file. ${BROWSER_PRIVACY}`} onFiles={([f]) => { setFile(f); setMarks([]); setPage(0); setSearchInfo(null); }} />
      ) : (
        <div className="space-y-5">
          <FileChip file={file} onRemove={() => { setFile(null); job.reset(); }} />
          {error ? <p className="text-sm text-rose-600">{error}</p> : null}
          <div className="grid gap-6 xl:grid-cols-[1fr_300px]">
            <div>
              {pdf ? (
                <PageCanvas pdf={pdf} page={page} onPageChange={setPage} onRect={addMark}>
                  {marks.filter((m) => m.page === page).map((m) => (
                    <div key={m.id} className="absolute bg-black/80 outline outline-1 outline-rose-500" style={{ left: `${m.rect.x * 100}%`, top: `${m.rect.y * 100}%`, width: `${m.rect.w * 100}%`, height: `${m.rect.h * 100}%` }} />
                  ))}
                </PageCanvas>
              ) : null}
            </div>
            <div className="space-y-4">
              <p className="text-sm text-slate-600">Drag on the page to black out an area, or find every occurrence of a word or number.</p>
              <Field label="Find text to redact">
                <div className="flex gap-2">
                  <input className={inputClass} value={term} onChange={(e) => setTerm(e.target.value)} onKeyDown={(e) => e.key === "Enter" && void findText()} placeholder="e.g. a name or account number" />
                  <button type="button" onClick={() => void findText()} aria-label="Find text" className="rounded-xl bg-slate-900 px-3 text-white"><Search className="h-4 w-4" /></button>
                </div>
              </Field>
              {searchInfo ? <p className="text-xs text-slate-600">{searchInfo}</p> : null}
              {marks.length > 0 ? (
                <div>
                  <div className="mb-2 flex items-center justify-between text-sm font-semibold text-slate-700">
                    <span>{marks.length} area{marks.length === 1 ? "" : "s"} marked</span>
                    <button type="button" onClick={() => setMarks([])} className="text-xs text-slate-500 hover:text-rose-600">Clear all</button>
                  </div>
                  <ul className="max-h-48 space-y-1 overflow-auto">
                    {marks.map((m, i) => (
                      <li key={m.id} className="flex items-center justify-between rounded-lg bg-slate-50 px-2 py-1 text-xs text-slate-600">
                        <button type="button" onClick={() => setPage(m.page)}>Area {i + 1} · page {m.page + 1}</button>
                        <button type="button" aria-label="Remove area" onClick={() => setMarks((l) => l.filter((x) => x.id !== m.id))} className="text-slate-400 hover:text-rose-600"><Trash2 className="h-3.5 w-3.5" /></button>
                      </li>
                    ))}
                  </ul>
                </div>
              ) : null}
              <PrimaryButton onClick={apply} busy={job.busy} disabled={marks.length === 0}>Apply redactions</PrimaryButton>
            </div>
          </div>
          <JobStatus job={job} />
        </div>
      )}
    </ToolWorkspace>
  );
}
