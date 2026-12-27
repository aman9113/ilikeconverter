"use client";

import { useState } from "react";
import { Trash2 } from "lucide-react";
import { rgb, StandardFonts } from "@cantoo/pdf-lib";
import { PageCanvas, usePdfjsDoc, type RelRect } from "@/components/page-canvas";
import { BROWSER_PRIVACY, Field, FileChip, FileDrop, inputClass, JobStatus, PrimaryButton, Segmented, ToolWorkspace, useToolJob } from "@/components/tool-ui";
import { baseName, FriendlyError, hexToRgb, loadPdf, toPdfBlob } from "@/lib/pdf-utils";

type Item =
  | { id: number; kind: "text"; page: number; x: number; y: number; text: string; size: number; color: string }
  | { id: number; kind: "box"; page: number; rect: RelRect; color: string };

let nextId = 0;

export function EditPdfTool() {
  const [file, setFile] = useState<File | null>(null);
  const { pdf, error } = usePdfjsDoc(file);
  const [page, setPage] = useState(0);
  const [mode, setMode] = useState<"text" | "box">("text");
  const [text, setText] = useState("Your text");
  const [size, setSize] = useState(14);
  const [color, setColor] = useState("#111827");
  const [items, setItems] = useState<Item[]>([]);
  const [meta, setMeta] = useState({ title: "", author: "", subject: "", keywords: "" });
  const job = useToolJob();

  const place = ({ x, y }: { x: number; y: number }) => {
    if (mode !== "text" || !text.trim()) return;
    job.reset();
    setItems((list) => [...list, { id: nextId++, kind: "text", page, x, y, text, size, color }]);
  };
  const addBox = (rect: RelRect) => {
    if (mode !== "box") return;
    job.reset();
    setItems((list) => [...list, { id: nextId++, kind: "box", page, rect, color: "#ffffff" }]);
  };

  const save = () =>
    job.run(async () => {
      if (!file) throw new FriendlyError("Choose a PDF first.");
      const doc = await loadPdf(file);
      const font = await doc.embedFont(StandardFonts.Helvetica);
      const pages = doc.getPages();
      for (const item of items) {
        const target = pages[item.page];
        const { width, height } = target.getSize();
        if (item.kind === "text") {
          const { r, g, b } = hexToRgb(item.color);
          const safe = item.text.replace(/[^\x20-\x7E\u00A0-\u00FF\n]/g, "?");
          safe.split("\n").forEach((line, i) => {
            target.drawText(line, { x: item.x * width, y: height - item.y * height - item.size * (i + 1) + item.size * 0.2, size: item.size, font, color: rgb(r, g, b) });
          });
        } else {
          target.drawRectangle({ x: item.rect.x * width, y: height - (item.rect.y + item.rect.h) * height, width: item.rect.w * width, height: item.rect.h * height, color: rgb(1, 1, 1) });
        }
      }
      if (meta.title) doc.setTitle(meta.title);
      if (meta.author) doc.setAuthor(meta.author);
      if (meta.subject) doc.setSubject(meta.subject);
      if (meta.keywords) doc.setKeywords(meta.keywords.split(",").map((k) => k.trim()).filter(Boolean));
      return { files: [{ name: `${baseName(file.name)}-edited.pdf`, blob: toPdfBlob(await doc.save()) }], message: `Saved ${items.length} edit${items.length === 1 ? "" : "s"}.` };
    });

  const pageItems = items.filter((item) => item.page === page);

  return (
    <ToolWorkspace>
      {!file ? (
        <FileDrop accept="application/pdf,.pdf" label="Drop a PDF to edit" hint={`or click to choose a file. ${BROWSER_PRIVACY}`} onFiles={([f]) => { setFile(f); setItems([]); setPage(0); }} />
      ) : (
        <div className="space-y-5">
          <FileChip file={file} onRemove={() => { setFile(null); job.reset(); }} />
          {error ? <p className="text-sm text-rose-600">{error}</p> : null}
          <div className="grid gap-6 xl:grid-cols-[1fr_300px]">
            <div>
              {pdf ? (
                <PageCanvas pdf={pdf} page={page} onPageChange={setPage} onClick={place} onRect={mode === "box" ? addBox : undefined} cursor={mode === "text" ? "text" : "crosshair"}>
                  {(widthPts) => pageItems.map((item) =>
                    item.kind === "text" ? (
                      <div key={item.id} className="absolute whitespace-pre font-[Helvetica,Arial,sans-serif] leading-none" style={{ left: `${item.x * 100}%`, top: `${item.y * 100}%`, color: item.color, fontSize: `${(item.size / widthPts) * 100}cqw` }}>
                        <span className="outline outline-1 outline-dashed outline-sky-400">{item.text}</span>
                      </div>
                    ) : (
                      <div key={item.id} className="absolute border border-dashed border-sky-400 bg-white" style={{ left: `${item.rect.x * 100}%`, top: `${item.rect.y * 100}%`, width: `${item.rect.w * 100}%`, height: `${item.rect.h * 100}%` }} />
                    ),
                  )}
                </PageCanvas>
              ) : null}
            </div>
            <div className="space-y-4">
              <Segmented value={mode} onChange={setMode} options={[{ value: "text", label: "Add text" }, { value: "box", label: "White-out" }]} />
              {mode === "text" ? (
                <>
                  <p className="text-xs text-slate-500">Type your text, then click on the page where it should start.</p>
                  <Field label="Text"><textarea rows={3} className={inputClass} value={text} onChange={(e) => setText(e.target.value)} /></Field>
                  <Field label={`Size: ${size} pt`}><input type="range" min={6} max={72} value={size} onChange={(e) => setSize(Number(e.target.value))} className="w-full" /></Field>
                  <Field label="Color"><input type="color" value={color} onChange={(e) => setColor(e.target.value)} className="h-10 w-20 rounded-lg border border-slate-300" /></Field>
                </>
              ) : (
                <p className="text-xs text-slate-500">Drag on the page to cover an area with a white box, for example to hide old text before typing over it. White-out only hides content visually; use Redact PDF to remove sensitive data.</p>
              )}
              {items.length > 0 ? (
                <div>
                  <div className="mb-2 text-sm font-semibold text-slate-700">Your edits ({items.length})</div>
                  <ul className="max-h-48 space-y-1 overflow-auto">
                    {items.map((item) => (
                      <li key={item.id} className="flex items-center justify-between gap-2 rounded-lg bg-slate-50 px-2 py-1 text-xs text-slate-600">
                        <button type="button" className="truncate text-left" onClick={() => setPage(item.page)}>p{item.page + 1}: {item.kind === "text" ? item.text : "White-out box"}</button>
                        <button type="button" aria-label="Delete edit" onClick={() => setItems((l) => l.filter((i) => i.id !== item.id))} className="text-slate-400 hover:text-rose-600"><Trash2 className="h-3.5 w-3.5" /></button>
                      </li>
                    ))}
                  </ul>
                </div>
              ) : null}
              <details className="rounded-xl border border-slate-200 p-3">
                <summary className="cursor-pointer text-sm font-semibold text-slate-700">Document properties</summary>
                <div className="mt-3 space-y-3">
                  {(["title", "author", "subject", "keywords"] as const).map((key) => (
                    <Field key={key} label={key[0].toUpperCase() + key.slice(1)}>
                      <input className={inputClass} value={meta[key]} placeholder={key === "keywords" ? "comma, separated" : ""} onChange={(e) => setMeta((m) => ({ ...m, [key]: e.target.value }))} />
                    </Field>
                  ))}
                </div>
              </details>
              <PrimaryButton onClick={save} busy={job.busy} disabled={items.length === 0 && !Object.values(meta).some(Boolean)}>Save PDF</PrimaryButton>
            </div>
          </div>
          <JobStatus job={job} />
        </div>
      )}
    </ToolWorkspace>
  );
}
