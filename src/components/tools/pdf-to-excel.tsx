"use client";

import { useState } from "react";
import { BROWSER_PRIVACY, FileChip, FileDrop, JobStatus, PrimaryButton, Segmented, SideInfo, ToolWorkspace, useToolJob } from "@/components/tool-ui";
import { baseName, FriendlyError } from "@/lib/pdf-utils";
import { getPageTextItems, groupIntoLines, openPdf, type TextItem } from "@/lib/pdfjs";
import { buildXlsx } from "@/lib/zip";

/**
 * Rebuilds table rows from positioned text: each line becomes a row, and columns are found by
 * clustering the x-positions where text starts across the whole page.
 */
function pageToRows(items: TextItem[]): string[][] {
  const lines = groupIntoLines(items);
  if (lines.length === 0) return [];

  // Merge text runs that touch each other into one cell.
  const cellsPerLine = lines.map((line) => {
    const cells: { x: number; text: string; end: number }[] = [];
    for (const item of line) {
      const last = cells[cells.length - 1];
      const gap = last ? item.x - last.end : Infinity;
      if (last && gap < item.fontSize * 0.9) {
        last.text += (gap > item.fontSize * 0.15 ? " " : "") + item.str;
        last.end = item.x + item.width;
      } else cells.push({ x: item.x, text: item.str, end: item.x + item.width });
    }
    return cells;
  });

  // Cluster cell start positions into column anchors.
  const starts = cellsPerLine.flat().map((c) => c.x).sort((a, b) => a - b);
  const anchors: number[] = [];
  for (const x of starts) {
    if (anchors.length === 0 || x - anchors[anchors.length - 1] > 12) anchors.push(x);
  }

  return cellsPerLine.map((cells) => {
    const row = new Array<string>(anchors.length).fill("");
    for (const cell of cells) {
      let best = 0;
      for (let i = 1; i < anchors.length; i++) if (Math.abs(anchors[i] - cell.x) < Math.abs(anchors[best] - cell.x)) best = i;
      row[best] = row[best] ? `${row[best]} ${cell.text}` : cell.text.trim();
    }
    // Drop trailing empty columns.
    while (row.length && row[row.length - 1] === "") row.pop();
    return row;
  });
}

const toCsv = (rows: string[][]) => rows.map((r) => r.map((v) => (/[",\n]/.test(v) ? `"${v.replace(/"/g, '""')}"` : v)).join(",")).join("\r\n");

export function PdfToExcelTool() {
  const [file, setFile] = useState<File | null>(null);
  const [format, setFormat] = useState<"xlsx" | "csv">("xlsx");
  const job = useToolJob();

  const convert = () =>
    job.run(async (report) => {
      if (!file) throw new FriendlyError("Choose a PDF first.");
      const pdf = await openPdf(await file.arrayBuffer()).catch(() => {
        throw new FriendlyError("This file could not be opened. If it is password-protected, unlock it first.");
      });
      try {
        const sheets: { name: string; rows: string[][] }[] = [];
        for (let n = 1; n <= pdf.numPages; n++) {
          report(`Extracting tables from page ${n} of ${pdf.numPages}…`);
          const { items } = await getPageTextItems(pdf, n);
          sheets.push({ name: `Page ${n}`, rows: pageToRows(items) });
        }
        if (sheets.every((s) => s.rows.length === 0)) throw new FriendlyError("This PDF has no selectable text (it may be a scan). Run OCR PDF first, then convert.");
        const name = baseName(file.name);
        if (format === "xlsx") {
          return { files: [{ name: `${name}.xlsx`, blob: await buildXlsx(sheets) }], message: `Created an Excel workbook with ${sheets.length} sheet${sheets.length === 1 ? "" : "s"} (one per page).` };
        }
        const allRows = sheets.flatMap((s, i) => (i === 0 ? s.rows : [[], ...s.rows]));
        return { files: [{ name: `${name}.csv`, blob: new Blob(["\uFEFF" + toCsv(allRows)], { type: "text/csv;charset=utf-8" }) }], message: "Created a CSV file with all pages." };
      } finally {
        void pdf.loadingTask.destroy();
      }
    });

  return (
    <ToolWorkspace side={<SideInfo title="PDF to Excel" points={[BROWSER_PRIVACY, "Works best with PDFs created from spreadsheets or reports with clear columns.", "Each page becomes a separate sheet. Numbers are stored as numbers."]} />}>
      {!file ? (
        <FileDrop accept="application/pdf,.pdf" label="Drop a PDF with tables" onFiles={([f]) => setFile(f)} />
      ) : (
        <div className="space-y-5">
          <FileChip file={file} onRemove={() => { setFile(null); job.reset(); }} />
          <Segmented value={format} onChange={setFormat} options={[{ value: "xlsx", label: "Excel (.xlsx)" }, { value: "csv", label: "CSV" }]} />
          <div><PrimaryButton onClick={convert} busy={job.busy}>Convert to {format === "xlsx" ? "Excel" : "CSV"}</PrimaryButton></div>
          <JobStatus job={job} onStartOver={() => { setFile(null); job.reset(); }} />
        </div>
      )}
    </ToolWorkspace>
  );
}
