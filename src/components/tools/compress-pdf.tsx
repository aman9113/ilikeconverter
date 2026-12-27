"use client";

import { useState } from "react";
import { PDFDocument } from "@cantoo/pdf-lib";
import { BROWSER_PRIVACY, FileChip, FileDrop, JobStatus, PrimaryButton, SideInfo, ToolWorkspace, useToolJob } from "@/components/tool-ui";
import { baseName, formatBytes, FriendlyError, loadPdf, toPdfBlob } from "@/lib/pdf-utils";
import { canvasToBlob, openPdf, renderPage } from "@/lib/pdfjs";

type Level = "light" | "recommended" | "strong";

const LEVELS: Record<Level, { label: string; text: string; dpi?: number; quality?: number }> = {
  light: { label: "Light", text: "Keeps text selectable. Removes unused data and optimizes the file structure." },
  recommended: { label: "Recommended", text: "Good quality, much smaller. Pages are rebuilt as 120 DPI images, so text is no longer selectable.", dpi: 120, quality: 0.7 },
  strong: { label: "Strong", text: "Smallest file, lower image quality (90 DPI). Text is no longer selectable.", dpi: 90, quality: 0.5 },
};

export function CompressPdfTool() {
  const [file, setFile] = useState<File | null>(null);
  const [level, setLevel] = useState<Level>("light");
  const job = useToolJob();

  const compress = () =>
    job.run(async (report) => {
      if (!file) throw new FriendlyError("Choose a PDF first.");
      const settings = LEVELS[level];
      let bytes: Uint8Array;

      if (!settings.dpi) {
        report("Optimizing file structure…");
        const pdf = await loadPdf(file);
        pdf.setProducer("iLikeConverter");
        pdf.setCreator("iLikeConverter");
        bytes = await pdf.save({ useObjectStreams: true, addDefaultPage: false });
      } else {
        const source = await openPdf(await file.arrayBuffer()).catch(() => {
          throw new FriendlyError("This file could not be opened. If it is password-protected, unlock it first.");
        });
        try {
          const out = await PDFDocument.create();
          for (let n = 1; n <= source.numPages; n++) {
            report(`Compressing page ${n} of ${source.numPages}…`);
            const page = await source.getPage(n);
            const size = page.getViewport({ scale: 1 });
            const canvas = await renderPage(source, n, settings.dpi / 72);
            const jpg = await canvasToBlob(canvas, "image/jpeg", settings.quality);
            canvas.width = canvas.height = 0;
            const image = await out.embedJpg(new Uint8Array(await jpg.arrayBuffer()));
            out.addPage([size.width, size.height]).drawImage(image, { x: 0, y: 0, width: size.width, height: size.height });
          }
          bytes = await out.save({ useObjectStreams: true });
        } finally {
          void source.loadingTask.destroy();
        }
      }

      const before = file.size;
      const after = bytes.length;
      if (after >= before) {
        return {
          files: [{ name: file.name, blob: file }],
          message: `This PDF is already well optimized. ${level === "light" ? "Try Recommended for a smaller file." : "The compressed version wasn't smaller, so you can keep the original."}`,
        };
      }
      const saved = Math.round((1 - after / before) * 100);
      return {
        files: [{ name: `${baseName(file.name)}-compressed.pdf`, blob: toPdfBlob(bytes) }],
        message: `Reduced from ${formatBytes(before)} to ${formatBytes(after)} (${saved}% smaller).`,
      };
    });

  return (
    <ToolWorkspace side={<SideInfo title="How compression works" points={[BROWSER_PRIVACY, "Light keeps text and links intact.", "Recommended and Strong rebuild pages as images: best for scanned documents and image-heavy PDFs."]} />}>
      {!file ? (
        <FileDrop accept="application/pdf,.pdf" label="Drop a PDF to compress" onFiles={([f]) => setFile(f)} />
      ) : (
        <div className="space-y-5">
          <FileChip file={file} onRemove={() => { setFile(null); job.reset(); }} />
          <div className="grid gap-3 sm:grid-cols-3">
            {(Object.keys(LEVELS) as Level[]).map((key) => (
              <button
                key={key}
                type="button"
                onClick={() => { setLevel(key); job.reset(); }}
                className={`rounded-2xl border-2 p-4 text-left transition ${level === key ? "border-sky-500 bg-sky-50" : "border-slate-200 hover:border-slate-300"}`}
              >
                <div className="font-bold text-slate-900">{LEVELS[key].label}</div>
                <div className="mt-1 text-xs leading-5 text-slate-600">{LEVELS[key].text}</div>
              </button>
            ))}
          </div>
          <PrimaryButton onClick={compress} busy={job.busy}>Compress PDF</PrimaryButton>
          <JobStatus job={job} onStartOver={() => { setFile(null); job.reset(); }} />
        </div>
      )}
    </ToolWorkspace>
  );
}
