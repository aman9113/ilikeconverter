"use client";

import { useState } from "react";
import { ArrowLeft, ArrowRight, FilePlus2, RotateCw, Trash2 } from "lucide-react";
import { degrees, PageSizes, PDFDocument } from "@cantoo/pdf-lib";
import { usePageThumbnails } from "@/components/page-thumbnails";
import { BROWSER_PRIVACY, FileChip, FileDrop, JobStatus, PrimaryButton, SideInfo, ToolWorkspace, useToolJob } from "@/components/tool-ui";
import { baseName, FriendlyError, loadPdf, toPdfBlob } from "@/lib/pdf-utils";

type Item = { key: string; source: number | null; rotation: number };

export function OrganizePdfTool() {
  const [file, setFile] = useState<File | null>(null);
  const { thumbs, pageCount, loading, error } = usePageThumbnails(file);
  // The arrangement belongs to one file; until the user changes it, it is every page in order.
  const [arranged, setArranged] = useState<{ file: File; list: Item[] } | null>(null);
  const items: Item[] =
    file && arranged?.file === file ? arranged.list : Array.from({ length: pageCount }, (_, i) => ({ key: `p${i}`, source: i, rotation: 0 }));
  const job = useToolJob();

  const update = (fn: (list: Item[]) => Item[]) => {
    if (!file) return;
    job.reset();
    setArranged({ file, list: fn([...items]) });
  };
  const move = (i: number, d: -1 | 1) => update((l) => { const j = i + d; if (j < 0 || j >= l.length) return l; [l[i], l[j]] = [l[j], l[i]]; return l; });
  const rotate = (i: number) => update((l) => { l[i] = { ...l[i], rotation: (l[i].rotation + 90) % 360 }; return l; });
  const remove = (i: number) => update((l) => l.filter((_, k) => k !== i));
  const addBlank = (i: number) => update((l) => { l.splice(i + 1, 0, { key: `b${Date.now()}`, source: null, rotation: 0 }); return l; });

  const save = () =>
    job.run(async () => {
      if (!file) throw new FriendlyError("Choose a PDF first.");
      if (items.length === 0) throw new FriendlyError("The document needs at least one page.");
      const source = await loadPdf(file);
      const out = await PDFDocument.create();
      const usedSources = items.filter((it) => it.source !== null).map((it) => it.source as number);
      const copied = await out.copyPages(source, usedSources);
      let next = 0;
      for (const item of items) {
        const page = item.source === null ? out.addPage(PageSizes.A4) : out.addPage(copied[next++]);
        if (item.rotation) page.setRotation(degrees((page.getRotation().angle + item.rotation) % 360));
      }
      return { files: [{ name: `${baseName(file.name)}-organized.pdf`, blob: toPdfBlob(await out.save()) }], message: `Saved ${items.length} pages in your new order.` };
    });

  return (
    <ToolWorkspace side={<SideInfo title="Organize your pages" points={[BROWSER_PRIVACY, "Use the arrows to move pages, rotate them, delete them, or insert a blank A4 page after any page.", "Nothing changes in your file until you click Save."]} />}>
      {!file ? (
        <FileDrop accept="application/pdf,.pdf" label="Drop a PDF to organize" onFiles={([f]) => { setFile(f); job.reset(); }} />
      ) : (
        <div>
          <FileChip file={file} extra={`${items.length} pages`} onRemove={() => { setFile(null); job.reset(); }} />
          {error ? <p className="mt-4 text-sm text-rose-600">{error}</p> : null}
          {loading && thumbs.length < pageCount ? <p className="mt-4 text-sm text-slate-500">Loading previews {thumbs.length}/{pageCount}…</p> : null}
          <div className="mt-5 grid grid-cols-2 gap-3 sm:grid-cols-3 md:grid-cols-4">
            {items.map((item, i) => (
              <div key={item.key} className="rounded-2xl border border-slate-200 bg-slate-50 p-2">
                <div className="flex aspect-[3/4] items-center justify-center overflow-hidden rounded-lg bg-white">
                  {item.source === null ? (
                    <span className="text-xs font-semibold text-slate-400">Blank page</span>
                  ) : thumbs[item.source] ? (
                    // eslint-disable-next-line @next/next/no-img-element -- data URL preview
                    <img src={thumbs[item.source]} alt={`Page ${item.source + 1}`} className="max-h-full max-w-full transition-transform" style={{ transform: `rotate(${item.rotation}deg)` }} />
                  ) : (
                    <div className="h-full w-full animate-pulse bg-slate-200" />
                  )}
                </div>
                <div className="mt-1 text-center text-xs font-semibold text-slate-600">{i + 1}{item.source !== null && item.source !== i ? ` (was ${item.source + 1})` : ""}</div>
                <div className="mt-1 flex justify-center gap-0.5">
                  {[
                    { icon: ArrowLeft, label: "Move left", fn: () => move(i, -1), disabled: i === 0 },
                    { icon: ArrowRight, label: "Move right", fn: () => move(i, 1), disabled: i === items.length - 1 },
                    { icon: RotateCw, label: "Rotate", fn: () => rotate(i) },
                    { icon: FilePlus2, label: "Insert blank page after", fn: () => addBlank(i) },
                    { icon: Trash2, label: "Delete page", fn: () => remove(i) },
                  ].map(({ icon: Icon, label, fn, disabled }) => (
                    <button key={label} type="button" title={label} aria-label={`${label}, page ${i + 1}`} onClick={fn} disabled={disabled} className="rounded-lg p-1.5 text-slate-500 hover:bg-white hover:text-slate-900 disabled:opacity-30">
                      <Icon className="h-4 w-4" />
                    </button>
                  ))}
                </div>
              </div>
            ))}
          </div>
          <div className="mt-6">
            <PrimaryButton onClick={save} busy={job.busy} disabled={items.length === 0}>Save organized PDF</PrimaryButton>
          </div>
          <JobStatus job={job} onStartOver={() => { setFile(null); job.reset(); }} />
        </div>
      )}
    </ToolWorkspace>
  );
}
