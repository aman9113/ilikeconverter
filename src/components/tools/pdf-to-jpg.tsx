"use client";

import { useState } from "react";
import { BROWSER_PRIVACY, Field, FileChip, FileDrop, inputClass, JobStatus, PrimaryButton, Segmented, SideInfo, ToolWorkspace, useToolJob } from "@/components/tool-ui";
import { baseName, FriendlyError, parsePageRanges } from "@/lib/pdf-utils";
import { canvasToBlob, openPdf, renderPage } from "@/lib/pdfjs";

export function PdfToJpgTool() {
  const [file, setFile] = useState<File | null>(null);
  const [dpi, setDpi] = useState("150");
  const [format, setFormat] = useState<"jpg" | "png">("jpg");
  const [quality, setQuality] = useState(85);
  const [pages, setPages] = useState("");
  const job = useToolJob();

  const convert = () =>
    job.run(async (report) => {
      if (!file) throw new FriendlyError("Choose a PDF first.");
      const pdf = await openPdf(await file.arrayBuffer()).catch(() => {
        throw new FriendlyError("This file could not be opened. If it is password-protected, unlock it first.");
      });
      try {
        const indices = pages.trim() ? parsePageRanges(pages, pdf.numPages) : Array.from({ length: pdf.numPages }, (_, i) => i);
        const scale = Number(dpi) / 72;
        const files = [];
        for (const [n, index] of indices.entries()) {
          report(`Rendering page ${index + 1} (${n + 1} of ${indices.length})…`);
          const canvas = await renderPage(pdf, index + 1, scale);
          const blob = await canvasToBlob(canvas, format === "jpg" ? "image/jpeg" : "image/png", quality / 100);
          files.push({ name: `${baseName(file.name)}-page-${index + 1}.${format}`, blob });
          canvas.width = canvas.height = 0;
        }
        return { files, message: `Converted ${files.length} page${files.length === 1 ? "" : "s"} to ${format.toUpperCase()}.` };
      } finally {
        void pdf.loadingTask.destroy();
      }
    });

  return (
    <ToolWorkspace side={<SideInfo title="PDF to images" points={[BROWSER_PRIVACY, "150 DPI suits screens; choose 300 DPI for printing.", "Leave pages empty to convert the whole document."]} />}>
      {!file ? (
        <FileDrop accept="application/pdf,.pdf" label="Drop a PDF to convert to images" onFiles={([f]) => setFile(f)} />
      ) : (
        <div className="space-y-5">
          <FileChip file={file} onRemove={() => { setFile(null); job.reset(); }} />
          <div className="grid gap-4 sm:grid-cols-2">
            <Field label="Format"><Segmented value={format} onChange={setFormat} options={[{ value: "jpg", label: "JPG" }, { value: "png", label: "PNG" }]} /></Field>
            <Field label="Resolution">
              <select className={inputClass} value={dpi} onChange={(e) => setDpi(e.target.value)}>
                <option value="72">72 DPI (small)</option>
                <option value="150">150 DPI (standard)</option>
                <option value="300">300 DPI (print quality)</option>
              </select>
            </Field>
            {format === "jpg" ? (
              <Field label={`JPG quality: ${quality}%`}><input type="range" min={40} max={100} value={quality} onChange={(e) => setQuality(Number(e.target.value))} className="w-full" /></Field>
            ) : null}
            <Field label="Pages (optional)" hint="e.g. 1-3, 6. Leave empty for all pages.">
              <input className={inputClass} value={pages} onChange={(e) => setPages(e.target.value)} placeholder="All pages" />
            </Field>
          </div>
          <PrimaryButton onClick={convert} busy={job.busy}>Convert to {format.toUpperCase()}</PrimaryButton>
          <JobStatus job={job} onStartOver={() => { setFile(null); job.reset(); }} />
        </div>
      )}
    </ToolWorkspace>
  );
}
