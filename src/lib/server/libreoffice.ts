import "server-only";

import { spawn } from "node:child_process";
import { randomUUID } from "node:crypto";
import { existsSync } from "node:fs";
import { mkdir, readdir, readFile, rm, writeFile } from "node:fs/promises";
import os from "node:os";
import path from "node:path";
import { pathToFileURL } from "node:url";

export type Conversion = {
  /** File extensions the tool accepts (lowercase, with dot). */
  accept: string[];
  /** Value for soffice --convert-to. */
  convertTo: string;
  /** Optional import filter, e.g. to open a PDF in Writer instead of Draw. */
  infilter?: string;
  outExt: string;
  mime: string;
};

const PDF_MIME = "application/pdf";

export const CONVERSIONS: Record<string, Conversion> = {
  "word-to-pdf": { accept: [".doc", ".docx", ".odt", ".rtf", ".txt"], convertTo: "pdf", outExt: "pdf", mime: PDF_MIME },
  "powerpoint-to-pdf": { accept: [".ppt", ".pptx", ".odp", ".pps", ".ppsx"], convertTo: "pdf", outExt: "pdf", mime: PDF_MIME },
  "excel-to-pdf": { accept: [".xls", ".xlsx", ".ods", ".csv"], convertTo: "pdf", outExt: "pdf", mime: PDF_MIME },
  "html-to-pdf": { accept: [".html", ".htm"], convertTo: "pdf:writer_web_pdf_Export", outExt: "pdf", mime: PDF_MIME },
  "pdf-to-word": {
    accept: [".pdf"],
    infilter: "writer_pdf_import",
    convertTo: "docx:MS Word 2007 XML",
    outExt: "docx",
    mime: "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
  },
  "pdf-to-powerpoint": {
    accept: [".pdf"],
    infilter: "impress_pdf_import",
    convertTo: "pptx",
    outExt: "pptx",
    mime: "application/vnd.openxmlformats-officedocument.presentationml.presentation",
  },
  "pdf-to-pdfa": {
    accept: [".pdf"],
    infilter: "draw_pdf_import",
    // PDF/A-2b, the most widely accepted archival profile.
    convertTo: 'pdf:draw_pdf_Export:{"SelectPdfVersion":{"type":"long","value":"2"}}',
    outExt: "pdf",
    mime: PDF_MIME,
  },
};

export class ConversionError extends Error {
  constructor(message: string, public status = 500) {
    super(message);
  }
}

function findSoffice(): string {
  if (process.env.LIBREOFFICE_PATH) return process.env.LIBREOFFICE_PATH;
  const candidates =
    process.platform === "win32"
      ? ["C:\\Program Files\\LibreOffice\\program\\soffice.exe", "C:\\Program Files (x86)\\LibreOffice\\program\\soffice.exe"]
      : process.platform === "darwin"
        ? ["/Applications/LibreOffice.app/Contents/MacOS/soffice"]
        : ["/usr/bin/soffice", "/usr/lib/libreoffice/program/soffice", "/opt/libreoffice/program/soffice"];
  return candidates.find((candidate) => existsSync(candidate)) ?? "soffice";
}

/* LibreOffice can't run two conversions on one profile at once, so keep a small pool of profiles. */
const MAX_PARALLEL = Math.max(1, Number(process.env.LIBREOFFICE_MAX_PARALLEL ?? 2));
const freeSlots = Array.from({ length: MAX_PARALLEL }, (_, i) => i);
const waiting: ((slot: number) => void)[] = [];

function acquireSlot(): Promise<number> {
  const slot = freeSlots.pop();
  if (slot !== undefined) return Promise.resolve(slot);
  if (waiting.length > 20) throw new ConversionError("The converter is busy right now. Please try again in a minute.", 503);
  return new Promise((resolve) => waiting.push(resolve));
}

function releaseSlot(slot: number) {
  const next = waiting.shift();
  if (next) next(slot);
  else freeSlots.push(slot);
}

function run(command: string, args: string[], timeoutMs: number): Promise<{ code: number | null; stderr: string }> {
  return new Promise((resolve, reject) => {
    const child = spawn(command, args, { windowsHide: true });
    let stderr = "";
    child.stderr.on("data", (chunk) => (stderr += chunk.toString()));
    const timer = setTimeout(() => {
      child.kill("SIGKILL");
      reject(new ConversionError("The conversion took too long. Try a smaller file.", 504));
    }, timeoutMs);
    child.on("error", (err) => {
      clearTimeout(timer);
      reject(
        (err as NodeJS.ErrnoException).code === "ENOENT"
          ? new ConversionError("LibreOffice is not installed on the server. Set LIBREOFFICE_PATH or install LibreOffice.", 500)
          : err,
      );
    });
    child.on("close", (code) => {
      clearTimeout(timer);
      resolve({ code, stderr });
    });
  });
}

export async function convertWithLibreOffice(tool: string, fileName: string, data: Uint8Array): Promise<{ bytes: Buffer; outExt: string; mime: string }> {
  const conversion = CONVERSIONS[tool];
  if (!conversion) throw new ConversionError("Unknown conversion.", 400);
  const ext = path.extname(fileName).toLowerCase();
  if (!conversion.accept.includes(ext)) {
    throw new ConversionError(`This tool accepts ${conversion.accept.join(", ")} files.`, 400);
  }

  const workDir = path.join(os.tmpdir(), `ilc-${randomUUID()}`);
  const slot = await acquireSlot();
  try {
    // Output goes to its own folder: PDF-to-PDF conversions keep the input file name.
    const outDir = path.join(workDir, "out");
    await mkdir(outDir, { recursive: true });
    // Never trust the uploaded name on disk.
    const inputPath = path.join(workDir, `input${ext}`);
    await writeFile(inputPath, data);

    const profileDir = path.join(os.tmpdir(), `ilc-lo-profile-${slot}`);
    const args = [
      `-env:UserInstallation=${pathToFileURL(profileDir).href}`,
      "--headless",
      "--norestore",
      "--nolockcheck",
      "--nodefault",
      "--nologo",
      ...(conversion.infilter ? [`--infilter=${conversion.infilter}`] : []),
      "--convert-to",
      conversion.convertTo,
      "--outdir",
      outDir,
      inputPath,
    ];
    const { code, stderr } = await run(findSoffice(), args, Number(process.env.LIBREOFFICE_TIMEOUT_MS ?? 180_000));

    const output = (await readdir(outDir)).find((name) => name.toLowerCase().endsWith(`.${conversion.outExt}`));
    if (!output) {
      console.error("LibreOffice failed", { tool, code, stderr });
      throw new ConversionError("We couldn't convert this file. It may be damaged, password-protected or in an unsupported format.", 422);
    }
    return { bytes: await readFile(path.join(outDir, output)), outExt: conversion.outExt, mime: conversion.mime };
  } finally {
    releaseSlot(slot);
    await rm(workDir, { recursive: true, force: true }).catch(() => {});
  }
}
