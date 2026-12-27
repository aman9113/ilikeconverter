"use client";

import { useState } from "react";
import { PDFDocument } from "@cantoo/pdf-lib";
import { BROWSER_PRIVACY, FileChip, FileDrop, JobStatus, PrimaryButton, SideInfo, ToolWorkspace, useToolJob } from "@/components/tool-ui";
import { baseName, FriendlyError, toPdfBlob } from "@/lib/pdf-utils";
import { canvasToBlob, openPdf, renderPage } from "@/lib/pdfjs";

export function RepairPdfTool() {
  const [file, setFile] = useState<File | null>(null);
  const job = useToolJob();

  const repair = () =>
    job.run(async (report) => {
      if (!file) throw new FriendlyError("Choose a PDF first.");
      const bytes = await file.arrayBuffer();
      const name = `${baseName(file.name)}-repaired.pdf`;

      // Step 1: rebuild the document structure (fixes broken cross-reference tables and trailers).
      report("Rebuilding document structure…");
      try {
        const source = await PDFDocument.load(bytes, { ignoreEncryption: true, throwOnInvalidObject: false, updateMetadata: false });
        if (source.isEncrypted) throw new FriendlyError("This PDF is password-protected. Use the Unlock PDF tool first, then repair it.");
        const out = await PDFDocument.create();
        const pages = await out.copyPages(source, source.getPageIndices());
        pages.forEach((page) => out.addPage(page));
        if (pages.length > 0) {
          return { files: [{ name, blob: toPdfBlob(await out.save()) }], message: `Repaired: rebuilt the file structure and recovered all ${pages.length} pages. Text and links were kept.` };
        }
      } catch (error) {
        if (error instanceof FriendlyError) throw error;
        /* fall through to the rendering-based recovery */
      }

      // Step 2: PDF.js is very tolerant of damage. Render each readable page into a fresh PDF.
      report("Recovering pages by re-rendering…");
      let pdf;
      try {
        pdf = await openPdf(bytes);
      } catch {
        throw new FriendlyError("This file is too badly damaged to recover. It may not be a PDF at all.");
      }
      try {
        const out = await PDFDocument.create();
        let recovered = 0;
        for (let n = 1; n <= pdf.numPages; n++) {
          report(`Recovering page ${n} of ${pdf.numPages}…`);
          try {
            const page = await pdf.getPage(n);
            const size = page.getViewport({ scale: 1 });
            const canvas = await renderPage(pdf, n, 2);
            const jpg = await canvasToBlob(canvas, "image/jpeg", 0.9);
            const image = await out.embedJpg(new Uint8Array(await jpg.arrayBuffer()));
            out.addPage([size.width, size.height]).drawImage(image, { x: 0, y: 0, width: size.width, height: size.height });
            recovered++;
          } catch {
            /* skip unrecoverable page */
          }
        }
        if (recovered === 0) throw new FriendlyError("No pages could be recovered from this file.");
        return {
          files: [{ name, blob: toPdfBlob(await out.save()) }],
          message: `Recovered ${recovered} of ${pdf.numPages} pages. Pages were rebuilt as images, so text is not selectable; run OCR PDF to make it searchable again.`,
        };
      } finally {
        void pdf.loadingTask.destroy();
      }
    });

  return (
    <ToolWorkspace side={<SideInfo title="How repair works" points={[BROWSER_PRIVACY, "First we rebuild the file structure, keeping text and links.", "If that fails, every readable page is re-rendered into a fresh PDF."]} />}>
      {!file ? (
        <FileDrop accept="application/pdf,.pdf" label="Drop a damaged PDF" onFiles={([f]) => setFile(f)} />
      ) : (
        <div className="space-y-5">
          <FileChip file={file} onRemove={() => { setFile(null); job.reset(); }} />
          <PrimaryButton onClick={repair} busy={job.busy}>Repair PDF</PrimaryButton>
          <JobStatus job={job} onStartOver={() => { setFile(null); job.reset(); }} />
        </div>
      )}
    </ToolWorkspace>
  );
}
