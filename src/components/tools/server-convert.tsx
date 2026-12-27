"use client";

import { useState } from "react";
import { Field, FileChip, FileDrop, inputClass, JobStatus, PrimaryButton, SERVER_PRIVACY, Segmented, SideInfo, ToolWorkspace, useToolJob } from "@/components/tool-ui";
import { FriendlyError } from "@/lib/pdf-utils";

type Config = { accept: string; label: string; button: string; points: string[]; allowPaste?: boolean };

const CONFIGS: Record<string, Config> = {
  "word-to-pdf": { accept: ".doc,.docx,.odt,.rtf,.txt", label: "Drop a Word document", button: "Convert to PDF", points: ["Supports .doc, .docx, .odt, .rtf and .txt.", "Fonts, images, tables and page layout are preserved."] },
  "powerpoint-to-pdf": { accept: ".ppt,.pptx,.odp,.pps,.ppsx", label: "Drop a PowerPoint presentation", button: "Convert to PDF", points: ["Each slide becomes one PDF page.", "Supports .ppt, .pptx and .odp."] },
  "excel-to-pdf": { accept: ".xls,.xlsx,.ods,.csv", label: "Drop an Excel spreadsheet", button: "Convert to PDF", points: ["Every sheet is included, using the print areas set in the file.", "Supports .xls, .xlsx, .ods and .csv."] },
  "html-to-pdf": { accept: ".html,.htm", label: "Drop an HTML file", button: "Convert to PDF", allowPaste: true, points: ["Upload an .html file or paste HTML code.", "Images must use full https:// links to appear in the PDF."] },
  "pdf-to-word": { accept: ".pdf", label: "Drop a PDF to convert to Word", button: "Convert to Word", points: ["Creates an editable .docx file.", "Works best with text-based PDFs. For scans, run OCR PDF first.", "Complex layouts may need small touch-ups after conversion."] },
  "pdf-to-powerpoint": { accept: ".pdf", label: "Drop a PDF to convert to PowerPoint", button: "Convert to PowerPoint", points: ["Each page becomes an editable slide.", "Text stays editable; complex layouts may need touch-ups."] },
  "pdf-to-pdfa": { accept: ".pdf", label: "Drop a PDF to archive", button: "Convert to PDF/A", points: ["Creates a PDF/A-2b file for long-term archiving.", "Fonts are embedded so the document looks the same in the future."] },
};

export function ServerConvertTool({ tool }: { tool: keyof typeof CONFIGS }) {
  const config = CONFIGS[tool];
  const [file, setFile] = useState<File | null>(null);
  const [source, setSource] = useState<"file" | "paste">("file");
  const [html, setHtml] = useState("<h1>Hello</h1>\n<p>Paste your HTML here.</p>");
  const job = useToolJob();

  const convert = () =>
    job.run(async (report) => {
      const upload = source === "paste" ? new File([html], "page.html", { type: "text/html" }) : file;
      if (!upload) throw new FriendlyError("Choose a file first.");
      if (source === "paste" && !html.trim()) throw new FriendlyError("Paste some HTML first.");
      report("Uploading and converting… this can take up to a minute for large files.");
      const body = new FormData();
      body.append("tool", tool);
      body.append("file", upload);
      let response: Response;
      try {
        response = await fetch("/api/convert", { method: "POST", body });
      } catch {
        throw new FriendlyError("Couldn't reach the server. Check your internet connection and try again.");
      }
      if (!response.ok) {
        const data = (await response.json().catch(() => null)) as { error?: string } | null;
        throw new FriendlyError(data?.error ?? "The conversion failed. Please try again.");
      }
      const disposition = response.headers.get("Content-Disposition") ?? "";
      const match = /filename\*=UTF-8''([^;]+)/.exec(disposition);
      const name = match ? decodeURIComponent(match[1]) : "converted";
      return { files: [{ name, blob: await response.blob() }], message: "Conversion complete. Your file is ready." };
    });

  return (
    <ToolWorkspace side={<SideInfo title="About this converter" points={[SERVER_PRIVACY, ...config.points]} />}>
      {config.allowPaste ? (
        <div className="mb-5">
          <Segmented value={source} onChange={(v) => { setSource(v); job.reset(); }} options={[{ value: "file", label: "Upload file" }, { value: "paste", label: "Paste HTML" }]} />
        </div>
      ) : null}
      {source === "paste" ? (
        <div className="space-y-5">
          <Field label="HTML code"><textarea rows={12} className={`${inputClass} font-mono text-xs`} value={html} onChange={(e) => setHtml(e.target.value)} /></Field>
          <PrimaryButton onClick={convert} busy={job.busy}>{config.button}</PrimaryButton>
          <JobStatus job={job} />
        </div>
      ) : !file ? (
        <FileDrop accept={config.accept} label={config.label} onFiles={([f]) => setFile(f)} />
      ) : (
        <div className="space-y-5">
          <FileChip file={file} onRemove={() => { setFile(null); job.reset(); }} />
          <PrimaryButton onClick={convert} busy={job.busy}>{config.button}</PrimaryButton>
          <JobStatus job={job} onStartOver={() => { setFile(null); job.reset(); }} />
        </div>
      )}
    </ToolWorkspace>
  );
}
