"use client";

import { useEffect, useRef, useState } from "react";
import { ArrowDown, ArrowUp, Trash2 } from "lucide-react";
import { PDFDocument } from "@cantoo/pdf-lib";
import { BROWSER_PRIVACY, Field, FileDrop, inputClass, JobStatus, PrimaryButton, Segmented, SideInfo, ToolWorkspace, useToolJob } from "@/components/tool-ui";
import { formatBytes, FriendlyError, imageFileToEmbeddable, PAGE_SIZES, toPdfBlob } from "@/lib/pdf-utils";

type PageSize = "fit" | keyof typeof PAGE_SIZES;
type Enhance = "none" | "document" | "bw";
type Entry = { id: number; file: File; url: string };

let nextId = 0;

/** Enhances a photo of a document: greyscale + contrast stretch, optionally pure black & white. */
async function enhanceImage(file: File, mode: Enhance): Promise<File> {
  if (mode === "none") return file;
  const bitmap = await createImageBitmap(file);
  const canvas = document.createElement("canvas");
  canvas.width = bitmap.width;
  canvas.height = bitmap.height;
  const ctx = canvas.getContext("2d");
  if (!ctx) return file;
  ctx.drawImage(bitmap, 0, 0);
  const image = ctx.getImageData(0, 0, canvas.width, canvas.height);
  const d = image.data;
  let min = 255;
  let max = 0;
  const grey = new Uint8ClampedArray(d.length / 4);
  for (let i = 0, j = 0; i < d.length; i += 4, j++) {
    const g = 0.299 * d[i] + 0.587 * d[i + 1] + 0.114 * d[i + 2];
    grey[j] = g;
    if (g < min) min = g;
    if (g > max) max = g;
  }
  const range = Math.max(1, max - min);
  for (let i = 0, j = 0; i < d.length; i += 4, j++) {
    let v = ((grey[j] - min) / range) * 255;
    v = mode === "bw" ? (v > 150 ? 255 : 0) : Math.min(255, v * 1.08);
    d[i] = d[i + 1] = d[i + 2] = v;
  }
  ctx.putImageData(image, 0, 0);
  const blob = await new Promise<Blob | null>((resolve) => canvas.toBlob(resolve, "image/jpeg", 0.85));
  return blob ? new File([blob], file.name.replace(/\.[^.]+$/, ".jpg"), { type: "image/jpeg" }) : file;
}

export function ImagesToPdfTool({ variant }: { variant: "jpg" | "scan" }) {
  const [entries, setEntries] = useState<Entry[]>([]);
  const [pageSize, setPageSize] = useState<PageSize>(variant === "scan" ? "A4" : "fit");
  const [orientation, setOrientation] = useState<"auto" | "portrait" | "landscape">("auto");
  const [margin, setMargin] = useState(variant === "scan" ? 0 : 20);
  const [enhance, setEnhance] = useState<Enhance>(variant === "scan" ? "document" : "none");
  const job = useToolJob();

  // Revoke preview URLs only when the tool unmounts (removed entries are revoked as they go).
  const entriesRef = useRef(entries);
  useEffect(() => {
    entriesRef.current = entries;
  }, [entries]);
  useEffect(() => () => entriesRef.current.forEach((e) => URL.revokeObjectURL(e.url)), []);

  const add = (files: File[]) => {
    job.reset();
    setEntries((list) => [...list, ...files.map((file) => ({ id: nextId++, file, url: URL.createObjectURL(file) }))]);
  };
  const move = (i: number, d: -1 | 1) => setEntries((l) => { const n = [...l]; const j = i + d; if (j < 0 || j >= n.length) return l; [n[i], n[j]] = [n[j], n[i]]; return n; });

  const create = () =>
    job.run(async (report) => {
      if (entries.length === 0) throw new FriendlyError("Add at least one image.");
      const pdf = await PDFDocument.create();
      for (const [i, entry] of entries.entries()) {
        report(`Adding image ${i + 1} of ${entries.length}…`);
        const source = await enhanceImage(entry.file, enhance);
        const { bytes, kind } = await imageFileToEmbeddable(source);
        const image = kind === "jpg" ? await pdf.embedJpg(bytes) : await pdf.embedPng(bytes);
        const landscapeImage = image.width > image.height;

        let width: number;
        let height: number;
        if (pageSize === "fit") {
          width = image.width + margin * 2;
          height = image.height + margin * 2;
        } else {
          const [w, h] = PAGE_SIZES[pageSize];
          const landscape = orientation === "landscape" || (orientation === "auto" && landscapeImage);
          [width, height] = landscape ? [h, w] : [w, h];
        }
        const page = pdf.addPage([width, height]);
        const boxW = width - margin * 2;
        const boxH = height - margin * 2;
        const scale = Math.min(boxW / image.width, boxH / image.height, pageSize === "fit" ? 1 : Infinity);
        const drawW = image.width * scale;
        const drawH = image.height * scale;
        page.drawImage(image, { x: (width - drawW) / 2, y: (height - drawH) / 2, width: drawW, height: drawH });
      }
      const name = variant === "scan" ? "scanned-document.pdf" : entries.length === 1 ? entries[0].file.name.replace(/\.[^.]+$/, ".pdf") : "images.pdf";
      return { files: [{ name, blob: toPdfBlob(await pdf.save()) }], message: `Created a ${entries.length}-page PDF.` };
    });

  const side =
    variant === "scan" ? (
      <SideInfo title="Scan with your phone or upload photos" points={[BROWSER_PRIVACY, "On a phone, tap the box to open the camera and photograph each page.", "Document enhance turns photos into clean, high-contrast pages."]} />
    ) : (
      <SideInfo title="Images to PDF" points={[BROWSER_PRIVACY, "Supports JPG, PNG, WebP and GIF.", "Reorder images with the arrows; each image becomes one page."]} />
    );

  return (
    <ToolWorkspace side={side}>
      <FileDrop
        accept="image/jpeg,image/png,image/webp,image/gif,.jpg,.jpeg,.png,.webp,.gif"
        multiple
        capture={variant === "scan" ? "environment" : undefined}
        label={variant === "scan" ? "Take photos or drop page images" : "Drop images here"}
        hint="You can add more images at any time."
        onFiles={add}
      />
      {entries.length > 0 ? (
        <div className="mt-6 space-y-5">
          <ol className="grid grid-cols-2 gap-3 sm:grid-cols-3 md:grid-cols-4">
            {entries.map((entry, i) => (
              <li key={entry.id} className="rounded-2xl border border-slate-200 bg-slate-50 p-2">
                {/* eslint-disable-next-line @next/next/no-img-element -- local object URL preview */}
                <img src={entry.url} alt={entry.file.name} className="aspect-[3/4] w-full rounded-lg bg-white object-contain" />
                <div className="mt-1 truncate text-xs text-slate-600">{i + 1}. {entry.file.name}</div>
                <div className="text-[11px] text-slate-400">{formatBytes(entry.file.size)}</div>
                <div className="mt-1 flex justify-center gap-1">
                  <button type="button" aria-label="Move up" onClick={() => move(i, -1)} disabled={i === 0} className="rounded-lg p-1 text-slate-500 hover:bg-white disabled:opacity-30"><ArrowUp className="h-4 w-4" /></button>
                  <button type="button" aria-label="Move down" onClick={() => move(i, 1)} disabled={i === entries.length - 1} className="rounded-lg p-1 text-slate-500 hover:bg-white disabled:opacity-30"><ArrowDown className="h-4 w-4" /></button>
                  <button type="button" aria-label="Remove" onClick={() => { URL.revokeObjectURL(entry.url); setEntries((l) => l.filter((e) => e.id !== entry.id)); }} className="rounded-lg p-1 text-slate-500 hover:bg-white hover:text-rose-600"><Trash2 className="h-4 w-4" /></button>
                </div>
              </li>
            ))}
          </ol>
          <div className="grid gap-4 sm:grid-cols-2">
            <Field label="Page size">
              <select className={inputClass} value={pageSize} onChange={(e) => setPageSize(e.target.value as PageSize)}>
                <option value="fit">Same as image</option>
                <option value="A4">A4</option>
                <option value="Letter">US Letter</option>
                <option value="Legal">US Legal</option>
              </select>
            </Field>
            {pageSize !== "fit" ? (
              <Field label="Orientation">
                <select className={inputClass} value={orientation} onChange={(e) => setOrientation(e.target.value as typeof orientation)}>
                  <option value="auto">Automatic</option>
                  <option value="portrait">Portrait</option>
                  <option value="landscape">Landscape</option>
                </select>
              </Field>
            ) : null}
            <Field label={`Margin: ${margin} pt`}>
              <input type="range" min={0} max={72} value={margin} onChange={(e) => setMargin(Number(e.target.value))} className="w-full" />
            </Field>
            <Field label="Enhance">
              <Segmented value={enhance} onChange={setEnhance} options={[{ value: "none", label: "Original" }, { value: "document", label: "Document" }, { value: "bw", label: "Black & white" }]} />
            </Field>
          </div>
          <PrimaryButton onClick={create} busy={job.busy}>Create PDF</PrimaryButton>
          <JobStatus job={job} onStartOver={() => { setEntries([]); job.reset(); }} />
        </div>
      ) : null}
    </ToolWorkspace>
  );
}
