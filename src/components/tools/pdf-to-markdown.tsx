"use client";

import { useState } from "react";
import { BROWSER_PRIVACY, FileChip, FileDrop, JobStatus, PrimaryButton, SideInfo, ToolWorkspace, useToolJob } from "@/components/tool-ui";
import { baseName, FriendlyError } from "@/lib/pdf-utils";
import { getPageTextItems, groupIntoLines, openPdf, type TextItem } from "@/lib/pdfjs";

/** Converts positioned text into Markdown using font size for headings and indentation for lists. */
function linesToMarkdown(lines: TextItem[][], bodySize: number): string {
  const out: string[] = [];
  let paragraph: string[] = [];
  let lastY = 0;
  const flush = () => {
    if (paragraph.length) out.push(paragraph.join(" ").replace(/\s+/g, " ").trim(), "");
    paragraph = [];
  };
  for (const line of lines) {
    const text = line.map((i) => i.str).join(" ").replace(/\s+/g, " ").trim();
    if (!text) continue;
    const size = Math.max(...line.map((i) => i.fontSize));
    const y = line[0].y;
    const gap = y - lastY;
    lastY = y;
    if (size >= bodySize * 1.6) { flush(); out.push(`# ${text}`, ""); continue; }
    if (size >= bodySize * 1.3) { flush(); out.push(`## ${text}`, ""); continue; }
    if (size >= bodySize * 1.12 && text.length < 90) { flush(); out.push(`### ${text}`, ""); continue; }
    const bullet = /^([•●▪◦‣\-–*]|\d+[.)])\s+/.exec(text);
    if (bullet) {
      flush();
      out.push(/^\d/.test(bullet[1]) ? text : `- ${text.slice(bullet[0].length)}`);
      continue;
    }
    if (gap > bodySize * 1.8) flush();
    paragraph.push(text);
    if (/[.!?:]$/.test(text) && text.length < 60) flush();
  }
  flush();
  return out.join("\n").replace(/\n{3,}/g, "\n\n").trim();
}

export function PdfToMarkdownTool() {
  const [file, setFile] = useState<File | null>(null);
  const [preview, setPreview] = useState<string | null>(null);
  const job = useToolJob();

  const convert = () =>
    job.run(async (report) => {
      if (!file) throw new FriendlyError("Choose a PDF first.");
      const pdf = await openPdf(await file.arrayBuffer()).catch(() => {
        throw new FriendlyError("This file could not be opened. If it is password-protected, unlock it first.");
      });
      try {
        const pages: TextItem[][][] = [];
        const sizes: number[] = [];
        for (let n = 1; n <= pdf.numPages; n++) {
          report(`Reading page ${n} of ${pdf.numPages}…`);
          const { items } = await getPageTextItems(pdf, n);
          items.forEach((i) => sizes.push(Math.round(i.fontSize)));
          pages.push(groupIntoLines(items));
        }
        if (sizes.length === 0) throw new FriendlyError("This PDF has no selectable text (it may be a scan). Run OCR PDF first, then convert.");
        // The most common font size is treated as body text.
        const counts = new Map<number, number>();
        sizes.forEach((s) => counts.set(s, (counts.get(s) ?? 0) + 1));
        const bodySize = [...counts.entries()].sort((a, b) => b[1] - a[1])[0][0];
        const markdown = pages.map((lines) => linesToMarkdown(lines, bodySize)).filter(Boolean).join("\n\n---\n\n");
        setPreview(markdown);
        return { files: [{ name: `${baseName(file.name)}.md`, blob: new Blob([markdown], { type: "text/markdown;charset=utf-8" }) }], message: `Converted ${pdf.numPages} page${pdf.numPages === 1 ? "" : "s"} to Markdown.` };
      } finally {
        void pdf.loadingTask.destroy();
      }
    });

  return (
    <ToolWorkspace side={<SideInfo title="PDF to Markdown" points={[BROWSER_PRIVACY, "Headings are detected from font sizes, and bullet lists are preserved.", "Pages are separated with a horizontal rule (---)."]} />}>
      {!file ? (
        <FileDrop accept="application/pdf,.pdf" label="Drop a PDF to convert to Markdown" onFiles={([f]) => { setFile(f); setPreview(null); }} />
      ) : (
        <div className="space-y-5">
          <FileChip file={file} onRemove={() => { setFile(null); setPreview(null); job.reset(); }} />
          <PrimaryButton onClick={convert} busy={job.busy}>Convert to Markdown</PrimaryButton>
          <JobStatus job={job} />
          {preview ? (
            <div>
              <div className="mb-2 flex items-center justify-between text-sm font-semibold text-slate-700">
                Preview
                <button type="button" onClick={() => void navigator.clipboard.writeText(preview)} className="text-xs text-sky-700 hover:text-sky-900">Copy to clipboard</button>
              </div>
              <pre className="max-h-[480px] overflow-auto whitespace-pre-wrap rounded-2xl bg-slate-950 p-4 font-mono text-xs leading-5 text-slate-100">{preview}</pre>
            </div>
          ) : null}
        </div>
      )}
    </ToolWorkspace>
  );
}
