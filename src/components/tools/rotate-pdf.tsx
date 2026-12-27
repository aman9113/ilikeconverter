"use client";

import { useState } from "react";
import { degrees } from "@cantoo/pdf-lib";
import { PageGrid, usePageThumbnails } from "@/components/page-thumbnails";
import { BROWSER_PRIVACY, FileChip, FileDrop, JobStatus, PrimaryButton, Segmented, SideInfo, ToolWorkspace, useToolJob } from "@/components/tool-ui";
import { baseName, FriendlyError, loadPdf, toPdfBlob } from "@/lib/pdf-utils";

export function RotatePdfTool() {
  const [file, setFile] = useState<File | null>(null);
  const [angle, setAngle] = useState<"90" | "180" | "270">("90");
  const [scope, setScope] = useState<"all" | "selected">("all");
  const [selected, setSelected] = useState<Set<number>>(new Set());
  const { thumbs, pageCount, loading, error } = usePageThumbnails(file);
  const job = useToolJob();

  const applies = (i: number) => scope === "all" || selected.has(i);
  const rotations = Array.from({ length: pageCount }, (_, i) => (applies(i) ? Number(angle) : 0));

  const toggle = (i: number) => {
    job.reset();
    setScope("selected");
    setSelected((s) => { const n = new Set(s); if (n.has(i)) n.delete(i); else n.add(i); return n; });
  };

  const save = () =>
    job.run(async () => {
      if (!file) throw new FriendlyError("Choose a PDF first.");
      if (scope === "selected" && selected.size === 0) throw new FriendlyError("Click the pages you want to rotate, or choose All pages.");
      const pdf = await loadPdf(file);
      let count = 0;
      pdf.getPages().forEach((page, i) => {
        if (!applies(i)) return;
        page.setRotation(degrees((page.getRotation().angle + Number(angle)) % 360));
        count++;
      });
      return { files: [{ name: `${baseName(file.name)}-rotated.pdf`, blob: toPdfBlob(await pdf.save()) }], message: `Rotated ${count} page${count === 1 ? "" : "s"} by ${angle}°.` };
    });

  return (
    <ToolWorkspace side={<SideInfo title="Rotate pages" points={[BROWSER_PRIVACY, "Rotate every page, or click individual pages to rotate only those.", "Previews show the result before you save."]} />}>
      {!file ? (
        <FileDrop accept="application/pdf,.pdf" label="Drop a PDF to rotate" onFiles={([f]) => { setFile(f); setSelected(new Set()); job.reset(); }} />
      ) : (
        <div>
          <FileChip file={file} extra={pageCount ? `${pageCount} pages` : "Reading…"} onRemove={() => { setFile(null); job.reset(); }} />
          {error ? <p className="mt-4 text-sm text-rose-600">{error}</p> : null}
          <div className="mt-5 flex flex-wrap gap-3">
            <Segmented value={angle} onChange={(v) => { setAngle(v); job.reset(); }} options={[{ value: "90", label: "90° right" }, { value: "180", label: "180°" }, { value: "270", label: "90° left" }]} />
            <Segmented value={scope} onChange={(v) => { setScope(v); job.reset(); }} options={[{ value: "all", label: "All pages" }, { value: "selected", label: `Selected (${selected.size})` }]} />
          </div>
          <PageGrid thumbs={thumbs} pageCount={pageCount} loading={loading} selected={scope === "selected" ? selected : undefined} onToggle={toggle} rotations={rotations} />
          <div className="mt-6"><PrimaryButton onClick={save} busy={job.busy} disabled={!pageCount}>Rotate PDF</PrimaryButton></div>
          <JobStatus job={job} onStartOver={() => { setFile(null); job.reset(); }} />
        </div>
      )}
    </ToolWorkspace>
  );
}
