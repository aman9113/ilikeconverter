"use client";

import { useEffect, useState } from "react";
import { BROWSER_PRIVACY, Field, FileChip, FileDrop, inputClass, JobStatus, PrimaryButton, Segmented, SideInfo, ToolWorkspace, useToolJob } from "@/components/tool-ui";
import { baseName, copyPagesToNewPdf, FriendlyError, loadPdf, parseRangeGroups, toPdfBlob } from "@/lib/pdf-utils";

type Mode = "ranges" | "every" | "each";

export function SplitPdfTool() {
  const [file, setFile] = useState<File | null>(null);
  const [counted, setCounted] = useState<{ file: File; pages: number } | null>(null);
  const pageCount = file && counted?.file === file ? counted.pages : null;
  const [mode, setMode] = useState<Mode>("ranges");
  const [ranges, setRanges] = useState("1-2, 3-");
  const [every, setEvery] = useState(2);
  const job = useToolJob();

  useEffect(() => {
    if (!file) return;
    loadPdf(file).then((pdf) => setCounted({ file, pages: pdf.getPageCount() })).catch((err) => job.setError(err instanceof FriendlyError ? err.message : "Could not read this PDF."));
    // eslint-disable-next-line react-hooks/exhaustive-deps -- reload only when the file changes
  }, [file]);

  const split = () =>
    job.run(async (report) => {
      if (!file) throw new FriendlyError("Choose a PDF first.");
      const source = await loadPdf(file);
      const total = source.getPageCount();
      let groups: number[][];
      if (mode === "each") groups = Array.from({ length: total }, (_, i) => [i]);
      else if (mode === "every") {
        if (!Number.isInteger(every) || every < 1) throw new FriendlyError("Enter a whole number of pages, 1 or more.");
        groups = [];
        for (let start = 0; start < total; start += every) groups.push(Array.from({ length: Math.min(every, total - start) }, (_, i) => start + i));
      } else groups = parseRangeGroups(ranges, total);

      const name = baseName(file.name);
      const files = [];
      for (const [i, group] of groups.entries()) {
        report(`Creating file ${i + 1} of ${groups.length}…`);
        const out = await copyPagesToNewPdf(source, group);
        const first = group[0] + 1;
        const last = group[group.length - 1] + 1;
        files.push({ name: `${name}-${first === last ? `page-${first}` : `pages-${first}-${last}`}.pdf`, blob: toPdfBlob(await out.save()) });
      }
      return { files, message: `Split into ${files.length} PDF file${files.length === 1 ? "" : "s"}.` };
    });

  return (
    <ToolWorkspace side={<SideInfo title="How splitting works" points={[BROWSER_PRIVACY, "Custom ranges: each comma-separated part becomes its own PDF, e.g. 1-3, 4-6, 7-.", "Download files one by one or all together as a .zip."]} />}>
      {!file ? (
        <FileDrop accept="application/pdf,.pdf" label="Drop a PDF to split" onFiles={([f]) => setFile(f)} />
      ) : (
        <div className="space-y-5">
          <FileChip file={file} extra={pageCount ? `${pageCount} pages` : "Reading…"} onRemove={() => { setFile(null); job.reset(); }} />
          <Segmented value={mode} onChange={setMode} options={[{ value: "ranges", label: "Custom ranges" }, { value: "every", label: "Every N pages" }, { value: "each", label: "Every page" }]} />
          {mode === "ranges" ? (
            <Field label="Page ranges" hint="Each comma-separated part becomes a separate PDF. Example: 1-3, 4, 5-">
              <input className={inputClass} value={ranges} onChange={(e) => setRanges(e.target.value)} />
            </Field>
          ) : null}
          {mode === "every" ? (
            <Field label="Pages per file">
              <input type="number" min={1} className={inputClass} value={every} onChange={(e) => setEvery(Number(e.target.value))} />
            </Field>
          ) : null}
          {mode === "each" && pageCount ? <p className="text-sm text-slate-600">This will create {pageCount} single-page PDFs.</p> : null}
          <PrimaryButton onClick={split} busy={job.busy} disabled={!pageCount}>Split PDF</PrimaryButton>
          <JobStatus job={job} onStartOver={() => { setFile(null); job.reset(); }} />
        </div>
      )}
    </ToolWorkspace>
  );
}
