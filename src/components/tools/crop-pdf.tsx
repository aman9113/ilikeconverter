"use client";

import { useState } from "react";
import { usePageThumbnails } from "@/components/page-thumbnails";
import { BROWSER_PRIVACY, Field, FileChip, FileDrop, inputClass, JobStatus, PrimaryButton, SideInfo, ToolWorkspace, useToolJob } from "@/components/tool-ui";
import { baseName, FriendlyError, loadPdf, parsePageRanges, toPdfBlob } from "@/lib/pdf-utils";

type Margins = { top: number; right: number; bottom: number; left: number };

export function CropPdfTool() {
  const [file, setFile] = useState<File | null>(null);
  const [margins, setMargins] = useState<Margins>({ top: 5, right: 5, bottom: 5, left: 5 });
  const [pages, setPages] = useState("");
  const { thumbs, error } = usePageThumbnails(file, 320);
  const job = useToolJob();

  const set = (key: keyof Margins, value: number) => {
    job.reset();
    setMargins((m) => ({ ...m, [key]: Math.max(0, Math.min(45, value || 0)) }));
  };

  const crop = () =>
    job.run(async () => {
      if (!file) throw new FriendlyError("Choose a PDF first.");
      const pdf = await loadPdf(file);
      const all = pdf.getPages();
      const targets = pages.trim() ? parsePageRanges(pages, all.length) : all.map((_, i) => i);
      for (const index of targets) {
        const page = all[index];
        const box = page.getCropBox();
        const left = (box.width * margins.left) / 100;
        const right = (box.width * margins.right) / 100;
        const top = (box.height * margins.top) / 100;
        const bottom = (box.height * margins.bottom) / 100;
        const x = box.x + left;
        const y = box.y + bottom;
        const w = box.width - left - right;
        const h = box.height - top - bottom;
        page.setCropBox(x, y, w, h);
        page.setMediaBox(x, y, w, h);
      }
      return { files: [{ name: `${baseName(file.name)}-cropped.pdf`, blob: toPdfBlob(await pdf.save()) }], message: `Cropped ${targets.length} page${targets.length === 1 ? "" : "s"}.` };
    });

  return (
    <ToolWorkspace side={<SideInfo title="Crop margins" points={[BROWSER_PRIVACY, "Set how much to trim from each edge, as a percentage of the page.", "The preview shows the area that will be kept."]} />}>
      {!file ? (
        <FileDrop accept="application/pdf,.pdf" label="Drop a PDF to crop" onFiles={([f]) => setFile(f)} />
      ) : (
        <div className="space-y-5">
          <FileChip file={file} onRemove={() => { setFile(null); job.reset(); }} />
          {error ? <p className="text-sm text-rose-600">{error}</p> : null}
          <div className="grid gap-6 md:grid-cols-[1fr_220px]">
            <div className="grid grid-cols-2 gap-4">
              {(["top", "bottom", "left", "right"] as const).map((key) => (
                <Field key={key} label={`${key[0].toUpperCase()}${key.slice(1)}: ${margins[key]}%`}>
                  <input type="range" min={0} max={45} value={margins[key]} onChange={(e) => set(key, Number(e.target.value))} className="w-full" />
                </Field>
              ))}
              <div className="col-span-2">
                <Field label="Pages (optional)" hint="Leave empty to crop all pages."><input className={inputClass} value={pages} onChange={(e) => setPages(e.target.value)} placeholder="All pages" /></Field>
              </div>
            </div>
            <div className="relative mx-auto w-full max-w-[220px] overflow-hidden rounded-lg border border-slate-200 bg-slate-100">
              {thumbs[0] ? (
                <>
                  {/* eslint-disable-next-line @next/next/no-img-element -- data URL preview */}
                  <img src={thumbs[0]} alt="First page preview" className="block w-full" />
                  <div
                    className="pointer-events-none absolute border-2 border-sky-500 shadow-[0_0_0_9999px_rgba(15,23,42,0.45)]"
                    style={{ top: `${margins.top}%`, left: `${margins.left}%`, right: `${margins.right}%`, bottom: `${margins.bottom}%` }}
                  />
                </>
              ) : (
                <div className="aspect-[3/4] animate-pulse" />
              )}
            </div>
          </div>
          <PrimaryButton onClick={crop} busy={job.busy}>Crop PDF</PrimaryButton>
          <JobStatus job={job} onStartOver={() => { setFile(null); job.reset(); }} />
        </div>
      )}
    </ToolWorkspace>
  );
}
