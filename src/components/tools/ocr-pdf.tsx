"use client";

import { useState } from "react";
import { PDFDocument } from "@cantoo/pdf-lib";
import { Field, FileChip, FileDrop, inputClass, JobStatus, PrimaryButton, SideInfo, ToolWorkspace, useToolJob } from "@/components/tool-ui";
import { baseName, FriendlyError, isPdfFile, toPdfBlob } from "@/lib/pdf-utils";
import { openPdf, renderPage } from "@/lib/pdfjs";

const LANGUAGES = [
  ["eng", "English"], ["hin", "Hindi"], ["spa", "Spanish"], ["fra", "French"], ["deu", "German"], ["ita", "Italian"],
  ["por", "Portuguese"], ["nld", "Dutch"], ["rus", "Russian"], ["ara", "Arabic"], ["ben", "Bengali"], ["tam", "Tamil"],
  ["tel", "Telugu"], ["mar", "Marathi"], ["guj", "Gujarati"], ["urd", "Urdu"], ["chi_sim", "Chinese (Simplified)"],
  ["jpn", "Japanese"], ["kor", "Korean"], ["tur", "Turkish"],
] as const;

export function OcrPdfTool() {
  const [file, setFile] = useState<File | null>(null);
  const [lang, setLang] = useState("eng");
  const [lang2, setLang2] = useState("");
  const job = useToolJob();

  const run = () =>
    job.run(async (report) => {
      if (!file) throw new FriendlyError("Choose a PDF or image first.");
      report("Loading the OCR engine (first run downloads language data)…");
      const { createWorker } = await import("tesseract.js");
      const langs = [lang, lang2].filter(Boolean).join("+");
      let currentPage = "";
      const worker = await createWorker(langs, 1, {
        logger: (m) => {
          if (m.status === "recognizing text") report(`Reading text${currentPage}… ${Math.round(m.progress * 100)}%`);
        },
      });
      try {
        // Pages are rendered at 300 DPI; telling Tesseract keeps the output pages at their real size.
        if (isPdfFile(file)) await worker.setParameters({ user_defined_dpi: "300" });
        const out = await PDFDocument.create();
        const texts: string[] = [];
        const addResult = async (image: HTMLCanvasElement | File) => {
          const { data } = await worker.recognize(image, { pdfTitle: baseName(file.name) }, { pdf: true, text: true });
          texts.push(data.text);
          if (!data.pdf) throw new Error("No PDF output from OCR");
          const pagePdf = await PDFDocument.load(new Uint8Array(data.pdf));
          const pages = await out.copyPages(pagePdf, pagePdf.getPageIndices());
          pages.forEach((p) => out.addPage(p));
        };

        if (isPdfFile(file)) {
          const pdf = await openPdf(await file.arrayBuffer()).catch(() => {
            throw new FriendlyError("This file could not be opened. If it is password-protected, unlock it first.");
          });
          try {
            for (let n = 1; n <= pdf.numPages; n++) {
              currentPage = ` on page ${n} of ${pdf.numPages}`;
              report(`Preparing page ${n} of ${pdf.numPages}…`);
              // 300 DPI gives Tesseract enough detail for accurate recognition.
              const canvas = await renderPage(pdf, n, 300 / 72);
              await addResult(canvas);
              canvas.width = canvas.height = 0;
            }
          } finally {
            void pdf.loadingTask.destroy();
          }
        } else {
          await addResult(file);
        }

        const name = baseName(file.name);
        const text = texts.map((t, i) => (texts.length > 1 ? `--- Page ${i + 1} ---\n${t.trim()}` : t.trim())).join("\n\n");
        const words = text.split(/\s+/).filter(Boolean).length;
        return {
          files: [
            { name: `${name}-searchable.pdf`, blob: toPdfBlob(await out.save()) },
            { name: `${name}-text.txt`, blob: new Blob([text], { type: "text/plain;charset=utf-8" }) },
          ],
          message: `Recognized about ${words.toLocaleString()} words on ${texts.length} page${texts.length === 1 ? "" : "s"}. The PDF is now searchable and its text can be selected.`,
        };
      } finally {
        await worker.terminate();
      }
    });

  return (
    <ToolWorkspace
      side={
        <SideInfo
          title="Make scans searchable"
          points={[
            "Recognition runs in your browser. Your file is never uploaded; only the OCR engine and language data are downloaded on first use.",
            "Choose the document's language for the best accuracy, and add a second one for mixed-language documents.",
            "Large documents take a while: about 5 to 15 seconds per page.",
          ]}
        />
      }
    >
      {!file ? (
        <FileDrop accept="application/pdf,.pdf,image/png,image/jpeg,image/webp" label="Drop a scanned PDF or image" onFiles={([f]) => setFile(f)} />
      ) : (
        <div className="space-y-5">
          <FileChip file={file} onRemove={() => { setFile(null); job.reset(); }} />
          <div className="grid gap-4 sm:grid-cols-2">
            <Field label="Document language">
              <select className={inputClass} value={lang} onChange={(e) => setLang(e.target.value)}>
                {LANGUAGES.map(([code, label]) => <option key={code} value={code}>{label}</option>)}
              </select>
            </Field>
            <Field label="Second language (optional)">
              <select className={inputClass} value={lang2} onChange={(e) => setLang2(e.target.value)}>
                <option value="">None</option>
                {LANGUAGES.filter(([code]) => code !== lang).map(([code, label]) => <option key={code} value={code}>{label}</option>)}
              </select>
            </Field>
          </div>
          <PrimaryButton onClick={run} busy={job.busy}>Run OCR</PrimaryButton>
          <JobStatus job={job} onStartOver={() => { setFile(null); job.reset(); }} />
        </div>
      )}
    </ToolWorkspace>
  );
}
