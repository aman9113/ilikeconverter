"use client";

import { useState } from "react";
import { rgb, StandardFonts } from "@cantoo/pdf-lib";
import { BROWSER_PRIVACY, Field, FileChip, FileDrop, inputClass, JobStatus, PrimaryButton, SideInfo, ToolWorkspace, useToolJob } from "@/components/tool-ui";
import { baseName, FriendlyError, hexToRgb, loadPdf, parsePageRanges, toPdfBlob } from "@/lib/pdf-utils";

const POSITIONS = ["top-left", "top-center", "top-right", "bottom-left", "bottom-center", "bottom-right"] as const;
type Position = (typeof POSITIONS)[number];
const FORMATS = { n: "1", page: "Page 1", pageOf: "Page 1 of 10", slash: "1 / 10" } as const;
type Format = keyof typeof FORMATS;

export function AddPageNumbersTool() {
  const [file, setFile] = useState<File | null>(null);
  const [position, setPosition] = useState<Position>("bottom-center");
  const [format, setFormat] = useState<Format>("n");
  const [start, setStart] = useState(1);
  const [size, setSize] = useState(11);
  const [margin, setMargin] = useState(28);
  const [color, setColor] = useState("#334155");
  const [pages, setPages] = useState("");
  const job = useToolJob();

  const apply = () =>
    job.run(async () => {
      if (!file) throw new FriendlyError("Choose a PDF first.");
      const pdf = await loadPdf(file);
      const font = await pdf.embedFont(StandardFonts.Helvetica);
      const all = pdf.getPages();
      const targets = pages.trim() ? parsePageRanges(pages, all.length) : all.map((_, i) => i);
      const total = targets.length + start - 1;
      const { r, g, b } = hexToRgb(color);

      targets.forEach((index, n) => {
        const page = all[index];
        const number = start + n;
        const label = format === "n" ? `${number}` : format === "page" ? `Page ${number}` : format === "pageOf" ? `Page ${number} of ${total}` : `${number} / ${total}`;
        const { width, height } = page.getSize();
        const textWidth = font.widthOfTextAtSize(label, size);
        const [vertical, horizontal] = position.split("-");
        const x = horizontal === "left" ? margin : horizontal === "right" ? width - margin - textWidth : (width - textWidth) / 2;
        const y = vertical === "top" ? height - margin - size : margin;
        page.drawText(label, { x, y, size, font, color: rgb(r, g, b) });
      });
      return { files: [{ name: `${baseName(file.name)}-numbered.pdf`, blob: toPdfBlob(await pdf.save()) }], message: `Added page numbers to ${targets.length} page${targets.length === 1 ? "" : "s"}.` };
    });

  return (
    <ToolWorkspace side={<SideInfo title="Page numbers" points={[BROWSER_PRIVACY, "Choose a position, format and starting number.", "Limit numbering to some pages, e.g. 3- to skip a cover and contents page."]} />}>
      {!file ? (
        <FileDrop accept="application/pdf,.pdf" label="Drop a PDF to number" onFiles={([f]) => setFile(f)} />
      ) : (
        <div className="space-y-5">
          <FileChip file={file} onRemove={() => { setFile(null); job.reset(); }} />
          <Field label="Position">
            <div className="grid max-w-xs grid-cols-3 gap-2">
              {POSITIONS.map((p) => (
                <button key={p} type="button" onClick={() => setPosition(p)} aria-label={p.replace("-", " ")} className={`h-10 rounded-xl border-2 text-xs font-semibold ${position === p ? "border-sky-500 bg-sky-50 text-sky-800" : "border-slate-200 text-slate-500 hover:border-slate-300"}`}>
                  {p.split("-")[1]}
                </button>
              ))}
            </div>
          </Field>
          <div className="grid gap-4 sm:grid-cols-2">
            <Field label="Format">
              <select className={inputClass} value={format} onChange={(e) => setFormat(e.target.value as Format)}>
                {(Object.keys(FORMATS) as Format[]).map((k) => <option key={k} value={k}>{FORMATS[k]}</option>)}
              </select>
            </Field>
            <Field label="Start numbering at"><input type="number" min={0} className={inputClass} value={start} onChange={(e) => setStart(Number(e.target.value) || 0)} /></Field>
            <Field label={`Font size: ${size} pt`}><input type="range" min={6} max={36} value={size} onChange={(e) => setSize(Number(e.target.value))} className="w-full" /></Field>
            <Field label={`Distance from edge: ${margin} pt`}><input type="range" min={8} max={96} value={margin} onChange={(e) => setMargin(Number(e.target.value))} className="w-full" /></Field>
            <Field label="Color"><input type="color" value={color} onChange={(e) => setColor(e.target.value)} className="h-10 w-20 rounded-lg border border-slate-300" /></Field>
            <Field label="Pages to number (optional)" hint="e.g. 3- . Leave empty for all pages."><input className={inputClass} value={pages} onChange={(e) => setPages(e.target.value)} placeholder="All pages" /></Field>
          </div>
          <PrimaryButton onClick={apply} busy={job.busy}>Add page numbers</PrimaryButton>
          <JobStatus job={job} onStartOver={() => { setFile(null); job.reset(); }} />
        </div>
      )}
    </ToolWorkspace>
  );
}
