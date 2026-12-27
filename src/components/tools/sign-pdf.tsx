"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { Eraser, Trash2 } from "lucide-react";
import { PageCanvas, usePdfjsDoc } from "@/components/page-canvas";
import { BROWSER_PRIVACY, Field, FileChip, FileDrop, inputClass, JobStatus, PrimaryButton, Segmented, ToolWorkspace, useToolJob } from "@/components/tool-ui";
import { baseName, FriendlyError, loadPdf, toPdfBlob } from "@/lib/pdf-utils";

type Placement = { id: number; page: number; x: number; y: number; width: number };
type Source = "draw" | "type" | "upload";

let nextId = 0;

/** Trims transparent edges so the signature image is exactly as big as the ink. */
function trimCanvas(canvas: HTMLCanvasElement): string | null {
  const ctx = canvas.getContext("2d");
  if (!ctx) return null;
  const { width, height } = canvas;
  const data = ctx.getImageData(0, 0, width, height).data;
  let minX = width, minY = height, maxX = -1, maxY = -1;
  for (let y = 0; y < height; y++) for (let x = 0; x < width; x++) {
    if (data[(y * width + x) * 4 + 3] > 10) {
      if (x < minX) minX = x;
      if (y < minY) minY = y;
      if (x > maxX) maxX = x;
      if (y > maxY) maxY = y;
    }
  }
  if (maxX < 0) return null;
  const out = document.createElement("canvas");
  out.width = maxX - minX + 1;
  out.height = maxY - minY + 1;
  out.getContext("2d")?.drawImage(canvas, minX, minY, out.width, out.height, 0, 0, out.width, out.height);
  return out.toDataURL("image/png");
}

export function SignPdfTool() {
  const [file, setFile] = useState<File | null>(null);
  const { pdf, error } = usePdfjsDoc(file);
  const [page, setPage] = useState(0);
  const [source, setSource] = useState<Source>("draw");
  const [typed, setTyped] = useState("");
  const [inkColor, setInkColor] = useState("#1e3a8a");
  const [drawnOrUploaded, setSignature] = useState<string | null>(null);
  const [ratio, setRatio] = useState(3);
  const [width, setWidth] = useState(25);
  const [placements, setPlacements] = useState<Placement[]>([]);
  const padRef = useRef<HTMLCanvasElement | null>(null);
  const drawing = useRef(false);
  const job = useToolJob();

  // A typed name is drawn in a handwriting-style font and used as the signature image.
  const typedSignature = useMemo(() => {
    if (source !== "type" || !typed.trim() || typeof document === "undefined") return null;
    const canvas = document.createElement("canvas");
    canvas.width = 900;
    canvas.height = 220;
    const ctx = canvas.getContext("2d");
    if (!ctx) return null;
    ctx.fillStyle = inkColor;
    ctx.font = "italic 110px 'Segoe Script', 'Brush Script MT', 'Lucida Handwriting', cursive";
    ctx.textBaseline = "middle";
    ctx.fillText(typed, 20, 115, 860);
    return trimCanvas(canvas);
  }, [typed, inkColor, source]);
  const signature = source === "type" ? typedSignature : drawnOrUploaded;

  // Keep the signature's aspect ratio for the on-page preview.
  useEffect(() => {
    if (!signature) return;
    const img = new Image();
    img.onload = () => setRatio(img.width / img.height);
    img.src = signature;
  }, [signature]);

  const pad = (e: React.PointerEvent<HTMLCanvasElement>) => {
    const canvas = padRef.current;
    if (!canvas) return null;
    const box = canvas.getBoundingClientRect();
    return { ctx: canvas.getContext("2d"), x: ((e.clientX - box.left) / box.width) * canvas.width, y: ((e.clientY - box.top) / box.height) * canvas.height };
  };

  const place = ({ x, y }: { x: number; y: number }) => {
    if (!signature) return;
    job.reset();
    const w = width / 100;
    setPlacements((list) => [...list, { id: nextId++, page, x: Math.max(0, x - w / 2), y: Math.max(0, y - w / ratio / 2), width: w }]);
  };

  const save = () =>
    job.run(async () => {
      if (!file || !signature) throw new FriendlyError("Create your signature first.");
      if (placements.length === 0) throw new FriendlyError("Click on the page to place your signature.");
      const doc = await loadPdf(file);
      const png = await doc.embedPng(await (await fetch(signature)).arrayBuffer());
      const pages = doc.getPages();
      for (const p of placements) {
        const target = pages[p.page];
        const { width: pw, height: ph } = target.getSize();
        const w = p.width * pw;
        const h = (w * png.height) / png.width;
        target.drawImage(png, { x: p.x * pw, y: ph - p.y * ph - h, width: w, height: h });
      }
      return { files: [{ name: `${baseName(file.name)}-signed.pdf`, blob: toPdfBlob(await doc.save()) }], message: `Signature added in ${placements.length} place${placements.length === 1 ? "" : "s"}.` };
    });

  return (
    <ToolWorkspace>
      {!file ? (
        <FileDrop accept="application/pdf,.pdf" label="Drop a PDF to sign" hint={`or click to choose a file. ${BROWSER_PRIVACY}`} onFiles={([f]) => { setFile(f); setPlacements([]); setPage(0); }} />
      ) : (
        <div className="space-y-5">
          <FileChip file={file} onRemove={() => { setFile(null); job.reset(); }} />
          {error ? <p className="text-sm text-rose-600">{error}</p> : null}
          <div className="grid gap-6 xl:grid-cols-[1fr_320px]">
            <div>
              {pdf ? (
                <PageCanvas pdf={pdf} page={page} onPageChange={setPage} onClick={place} cursor={signature ? "copy" : "not-allowed"}>
                  {signature
                    ? placements.filter((p) => p.page === page).map((p) => (
                        // eslint-disable-next-line @next/next/no-img-element -- signature preview
                        <img key={p.id} src={signature} alt="Signature" className="absolute outline outline-1 outline-dashed outline-sky-400" style={{ left: `${p.x * 100}%`, top: `${p.y * 100}%`, width: `${p.width * 100}%` }} />
                      ))
                    : null}
                </PageCanvas>
              ) : null}
            </div>
            <div className="space-y-4">
              <Segmented value={source} onChange={(v) => { setSource(v); setSignature(null); }} options={[{ value: "draw", label: "Draw" }, { value: "type", label: "Type" }, { value: "upload", label: "Upload" }]} />
              {source === "draw" ? (
                <div>
                  <canvas
                    ref={padRef}
                    width={600}
                    height={200}
                    className="w-full touch-none rounded-xl border border-slate-300 bg-white"
                    onPointerDown={(e) => {
                      const p = pad(e);
                      if (!p?.ctx) return;
                      drawing.current = true;
                      e.currentTarget.setPointerCapture(e.pointerId);
                      p.ctx.strokeStyle = inkColor;
                      p.ctx.lineWidth = 4;
                      p.ctx.lineCap = "round";
                      p.ctx.lineJoin = "round";
                      p.ctx.beginPath();
                      p.ctx.moveTo(p.x, p.y);
                    }}
                    onPointerMove={(e) => {
                      if (!drawing.current) return;
                      const p = pad(e);
                      p?.ctx?.lineTo(p.x, p.y);
                      p?.ctx?.stroke();
                    }}
                    onPointerUp={() => {
                      drawing.current = false;
                      if (padRef.current) setSignature(trimCanvas(padRef.current));
                    }}
                  />
                  <button type="button" onClick={() => { padRef.current?.getContext("2d")?.clearRect(0, 0, 600, 200); setSignature(null); }} className="mt-2 inline-flex items-center gap-1 text-xs font-semibold text-slate-500 hover:text-slate-900">
                    <Eraser className="h-3.5 w-3.5" /> Clear
                  </button>
                </div>
              ) : null}
              {source === "type" ? <Field label="Your name"><input className={inputClass} value={typed} onChange={(e) => setTyped(e.target.value)} placeholder="Jane Doe" /></Field> : null}
              {source === "upload" ? (
                <Field label="Signature image" hint="A PNG with a transparent background looks best.">
                  <input type="file" accept="image/png,image/jpeg,image/webp" className={inputClass} onChange={async (e) => {
                    const f = e.target.files?.[0];
                    if (!f) return;
                    // Normalise to PNG so it can always be embedded.
                    const bitmap = await createImageBitmap(f).catch(() => null);
                    if (!bitmap) return job.setError("That image could not be read. Try a PNG or JPG.");
                    const c = document.createElement("canvas");
                    c.width = bitmap.width;
                    c.height = bitmap.height;
                    c.getContext("2d")?.drawImage(bitmap, 0, 0);
                    setSignature(c.toDataURL("image/png"));
                  }} />
                </Field>
              ) : null}
              {source !== "upload" ? <Field label="Ink color"><input type="color" value={inkColor} onChange={(e) => setInkColor(e.target.value)} className="h-10 w-20 rounded-lg border border-slate-300" /></Field> : null}
              {signature ? (
                <div className="rounded-xl border border-slate-200 bg-slate-50 p-3">
                  {/* eslint-disable-next-line @next/next/no-img-element -- signature preview */}
                  <img src={signature} alt="Your signature" className="mx-auto max-h-20" />
                  <p className="mt-2 text-center text-xs text-slate-500">Now click on the page to place it.</p>
                </div>
              ) : null}
              <Field label={`Signature width: ${width}% of page`}><input type="range" min={8} max={60} value={width} onChange={(e) => setWidth(Number(e.target.value))} className="w-full" /></Field>
              {placements.length > 0 ? (
                <ul className="space-y-1">
                  {placements.map((p) => (
                    <li key={p.id} className="flex items-center justify-between rounded-lg bg-slate-50 px-2 py-1 text-xs text-slate-600">
                      <button type="button" onClick={() => setPage(p.page)}>Signature on page {p.page + 1}</button>
                      <button type="button" aria-label="Remove signature" onClick={() => setPlacements((l) => l.filter((x) => x.id !== p.id))} className="text-slate-400 hover:text-rose-600"><Trash2 className="h-3.5 w-3.5" /></button>
                    </li>
                  ))}
                </ul>
              ) : null}
              <PrimaryButton onClick={save} busy={job.busy} disabled={!signature || placements.length === 0}>Save signed PDF</PrimaryButton>
            </div>
          </div>
          <JobStatus job={job} />
        </div>
      )}
    </ToolWorkspace>
  );
}
