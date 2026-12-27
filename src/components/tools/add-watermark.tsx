"use client";

import { useState } from "react";
import { degrees, rgb, StandardFonts, type PDFFont, type PDFImage, type PDFPage } from "@cantoo/pdf-lib";
import { BROWSER_PRIVACY, Field, FileChip, FileDrop, inputClass, JobStatus, PrimaryButton, Segmented, SideInfo, ToolWorkspace, useToolJob } from "@/components/tool-ui";
import { baseName, FriendlyError, hexToRgb, imageFileToEmbeddable, loadPdf, parsePageRanges, toPdfBlob } from "@/lib/pdf-utils";

type Kind = "text" | "image";
type Layout = "center" | "tile";

export function AddWatermarkTool() {
  const [file, setFile] = useState<File | null>(null);
  const [kind, setKind] = useState<Kind>("text");
  const [text, setText] = useState("CONFIDENTIAL");
  const [image, setImage] = useState<File | null>(null);
  const [size, setSize] = useState(60);
  const [imageScale, setImageScale] = useState(40);
  const [color, setColor] = useState("#dc2626");
  const [opacity, setOpacity] = useState(25);
  const [rotation, setRotation] = useState(45);
  const [layout, setLayout] = useState<Layout>("center");
  const [pages, setPages] = useState("");
  const job = useToolJob();

  const apply = () =>
    job.run(async () => {
      if (!file) throw new FriendlyError("Choose a PDF first.");
      if (kind === "text" && !text.trim()) throw new FriendlyError("Enter the watermark text.");
      if (kind === "image" && !image) throw new FriendlyError("Choose a watermark image.");
      const pdf = await loadPdf(file);
      const all = pdf.getPages();
      const targets = pages.trim() ? parsePageRanges(pages, all.length) : all.map((_, i) => i);
      let font: PDFFont | null = null;
      let embedded: PDFImage | null = null;
      if (kind === "text") font = await pdf.embedFont(StandardFonts.HelveticaBold);
      else if (image) {
        const { bytes, kind: imgKind } = await imageFileToEmbeddable(image);
        embedded = imgKind === "jpg" ? await pdf.embedJpg(bytes) : await pdf.embedPng(bytes);
      }
      const { r, g, b } = hexToRgb(color);

      const stamp = (page: PDFPage, cx: number, cy: number) => {
        const angle = (rotation * Math.PI) / 180;
        if (font) {
          // Watermark text must use characters the standard font can encode.
          const safe = text.replace(/[^\x20-\x7E\u00A0-\u00FF]/g, "?");
          const w = font.widthOfTextAtSize(safe, size);
          const h = size * 0.7;
          // Offset so the text's centre lands on (cx, cy) after rotation.
          const x = cx - (w / 2) * Math.cos(angle) + (h / 2) * Math.sin(angle);
          const y = cy - (w / 2) * Math.sin(angle) - (h / 2) * Math.cos(angle);
          page.drawText(safe, { x, y, size, font, color: rgb(r, g, b), opacity: opacity / 100, rotate: degrees(rotation) });
        } else if (embedded) {
          const pageWidth = page.getWidth();
          const w = (pageWidth * imageScale) / 100;
          const h = (w * embedded.height) / embedded.width;
          const x = cx - (w / 2) * Math.cos(angle) + (h / 2) * Math.sin(angle);
          const y = cy - (w / 2) * Math.sin(angle) - (h / 2) * Math.cos(angle);
          page.drawImage(embedded, { x, y, width: w, height: h, opacity: opacity / 100, rotate: degrees(rotation) });
        }
      };

      for (const index of targets) {
        const page = all[index];
        const { width, height } = page.getSize();
        if (layout === "center") stamp(page, width / 2, height / 2);
        else {
          const step = Math.max(width, height) / 3;
          for (let y = step / 2; y < height; y += step) for (let x = step / 2; x < width; x += step) stamp(page, x, y);
        }
      }
      return { files: [{ name: `${baseName(file.name)}-watermarked.pdf`, blob: toPdfBlob(await pdf.save()) }], message: `Watermark added to ${targets.length} page${targets.length === 1 ? "" : "s"}.` };
    });

  return (
    <ToolWorkspace side={<SideInfo title="Watermarks" points={[BROWSER_PRIVACY, "Stamp text such as CONFIDENTIAL or DRAFT, or your logo image.", "Tile mode repeats the watermark across the whole page."]} />}>
      {!file ? (
        <FileDrop accept="application/pdf,.pdf" label="Drop a PDF to watermark" onFiles={([f]) => setFile(f)} />
      ) : (
        <div className="space-y-5">
          <FileChip file={file} onRemove={() => { setFile(null); job.reset(); }} />
          <div className="flex flex-wrap gap-3">
            <Segmented value={kind} onChange={setKind} options={[{ value: "text", label: "Text" }, { value: "image", label: "Image" }]} />
            <Segmented value={layout} onChange={setLayout} options={[{ value: "center", label: "Centered" }, { value: "tile", label: "Tiled" }]} />
          </div>
          <div className="grid gap-4 sm:grid-cols-2">
            {kind === "text" ? (
              <>
                <Field label="Watermark text"><input className={inputClass} value={text} onChange={(e) => setText(e.target.value)} /></Field>
                <Field label="Color"><input type="color" value={color} onChange={(e) => setColor(e.target.value)} className="h-10 w-20 rounded-lg border border-slate-300" /></Field>
                <Field label={`Font size: ${size} pt`}><input type="range" min={12} max={150} value={size} onChange={(e) => setSize(Number(e.target.value))} className="w-full" /></Field>
              </>
            ) : (
              <>
                <Field label="Watermark image (PNG with transparency works best)">
                  <input type="file" accept="image/png,image/jpeg,image/webp" className={inputClass} onChange={(e) => setImage(e.target.files?.[0] ?? null)} />
                </Field>
                <Field label={`Image width: ${imageScale}% of page`}><input type="range" min={5} max={100} value={imageScale} onChange={(e) => setImageScale(Number(e.target.value))} className="w-full" /></Field>
              </>
            )}
            <Field label={`Opacity: ${opacity}%`}><input type="range" min={5} max={100} value={opacity} onChange={(e) => setOpacity(Number(e.target.value))} className="w-full" /></Field>
            <Field label={`Rotation: ${rotation}°`}><input type="range" min={-90} max={90} step={5} value={rotation} onChange={(e) => setRotation(Number(e.target.value))} className="w-full" /></Field>
            <Field label="Pages (optional)" hint="Leave empty for all pages."><input className={inputClass} value={pages} onChange={(e) => setPages(e.target.value)} placeholder="All pages" /></Field>
          </div>
          <PrimaryButton onClick={apply} busy={job.busy}>Add watermark</PrimaryButton>
          <JobStatus job={job} onStartOver={() => { setFile(null); job.reset(); }} />
        </div>
      )}
    </ToolWorkspace>
  );
}
