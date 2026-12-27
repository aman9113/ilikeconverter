"use client";

import { useRef, useState } from "react";
import { Copy, Download, LoaderCircle, Square } from "lucide-react";
import { Field, FileChip, FileDrop, inputClass, PrimaryButton, saveBlob, Segmented, SideInfo, ToolWorkspace } from "@/components/tool-ui";
import { ERROR_MARKER } from "@/lib/ai-shared";
import { baseName } from "@/lib/pdf-utils";

const LANGUAGES = ["English", "Hindi", "Spanish", "French", "German", "Italian", "Portuguese", "Dutch", "Russian", "Arabic", "Bengali", "Tamil", "Telugu", "Marathi", "Gujarati", "Urdu", "Chinese (Simplified)", "Japanese", "Korean", "Turkish", "Indonesian", "Vietnamese"];

export function AiTool({ mode }: { mode: "summary" | "translate" }) {
  const [file, setFile] = useState<File | null>(null);
  const [length, setLength] = useState<"short" | "medium" | "detailed">("medium");
  const [language, setLanguage] = useState(mode === "translate" ? "Hindi" : "");
  const [output, setOutput] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [done, setDone] = useState(false);
  const abortRef = useRef<AbortController | null>(null);

  const start = async () => {
    if (!file) return;
    setBusy(true);
    setDone(false);
    setError(null);
    setOutput("");
    const controller = new AbortController();
    abortRef.current = controller;
    const body = new FormData();
    body.append("file", file);
    body.append("mode", mode);
    body.append("length", length);
    body.append("language", language);
    try {
      const response = await fetch("/api/ai", { method: "POST", body, signal: controller.signal });
      if (!response.ok || !response.body) {
        const data = (await response.json().catch(() => null)) as { error?: string } | null;
        throw new Error(data?.error ?? "The AI service couldn't process this request.");
      }
      const reader = response.body.getReader();
      const decoder = new TextDecoder();
      let text = "";
      for (;;) {
        const { value, done: finished } = await reader.read();
        if (finished) break;
        text += decoder.decode(value, { stream: true });
        const markerAt = text.indexOf(ERROR_MARKER);
        if (markerAt !== -1) {
          setOutput(text.slice(0, markerAt).trim());
          setError(text.slice(markerAt + ERROR_MARKER.length).trim());
        } else setOutput(text);
      }
      if (!text.includes(ERROR_MARKER)) setDone(true);
    } catch (err) {
      if ((err as Error).name !== "AbortError") setError(err instanceof Error ? err.message : "Something went wrong.");
    } finally {
      setBusy(false);
      abortRef.current = null;
    }
  };

  const download = (ext: "md" | "txt") => {
    if (!file) return;
    const name = `${baseName(file.name)}-${mode === "summary" ? "summary" : `translated-${language.toLowerCase().replace(/[^a-z]+/g, "-")}`}.${ext}`;
    saveBlob(new Blob([output], { type: ext === "md" ? "text/markdown;charset=utf-8" : "text/plain;charset=utf-8" }), name);
  };

  const side =
    mode === "summary" ? (
      <SideInfo title="AI summaries" points={["Your PDF is sent securely to our AI provider (Anthropic) to generate the summary. It isn't used to train AI models.", "Reads text, tables and charts, including scanned pages.", "PDFs up to 20 MB and 600 pages. AI can make mistakes, so check important details against the original."]} />
    ) : (
      <SideInfo title="AI translation" points={["Your PDF is sent securely to our AI provider (Anthropic) for translation. It isn't used to train AI models.", "Keeps headings, lists and tables. Download the result as Markdown or plain text.", "Very long documents may need to be split into parts. AI can make mistakes, so have important documents checked by a professional."]} />
    );

  return (
    <ToolWorkspace side={side}>
      {!file ? (
        <FileDrop accept="application/pdf,.pdf" label={mode === "summary" ? "Drop a PDF to summarize" : "Drop a PDF to translate"} onFiles={([f]) => { setFile(f); setOutput(""); setError(null); }} />
      ) : (
        <div className="space-y-5">
          <FileChip file={file} onRemove={() => { abortRef.current?.abort(); setFile(null); setOutput(""); setError(null); }} />
          <div className="grid gap-4 sm:grid-cols-2">
            {mode === "summary" ? (
              <Field label="Summary length">
                <Segmented value={length} onChange={setLength} options={[{ value: "short", label: "Short" }, { value: "medium", label: "Medium" }, { value: "detailed", label: "Detailed" }]} />
              </Field>
            ) : null}
            <Field label={mode === "summary" ? "Summary language" : "Translate into"}>
              <select className={inputClass} value={language} onChange={(e) => setLanguage(e.target.value)}>
                {mode === "summary" ? <option value="">Same as the document</option> : null}
                {LANGUAGES.map((l) => <option key={l} value={l}>{l}</option>)}
              </select>
            </Field>
          </div>
          <div className="flex flex-wrap items-center gap-3">
            <PrimaryButton onClick={start} busy={busy}>{mode === "summary" ? "Summarize PDF" : "Translate PDF"}</PrimaryButton>
            {busy ? (
              <button type="button" onClick={() => abortRef.current?.abort()} className="inline-flex items-center gap-1 text-sm font-semibold text-slate-500 hover:text-slate-900">
                <Square className="h-3.5 w-3.5" /> Stop
              </button>
            ) : null}
          </div>
          {busy && !output ? (
            <p className="flex items-center gap-2 text-sm text-slate-500"><LoaderCircle className="h-4 w-4 animate-spin" /> Reading your document… this can take up to a minute.</p>
          ) : null}
          {error ? <p className="rounded-2xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-800">{error}</p> : null}
          {output ? (
            <div className="rounded-2xl border border-slate-200">
              <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-200 bg-slate-50 px-4 py-2 text-sm">
                <span className="font-semibold text-slate-700">{mode === "summary" ? "Summary" : `Translation (${language})`}{busy ? "…" : ""}</span>
                {done ? (
                  <span className="flex gap-3">
                    <button type="button" onClick={() => void navigator.clipboard.writeText(output)} className="inline-flex items-center gap-1 font-semibold text-sky-700 hover:text-sky-900"><Copy className="h-4 w-4" /> Copy</button>
                    <button type="button" onClick={() => download("md")} className="inline-flex items-center gap-1 font-semibold text-sky-700 hover:text-sky-900"><Download className="h-4 w-4" /> .md</button>
                    <button type="button" onClick={() => download("txt")} className="inline-flex items-center gap-1 font-semibold text-sky-700 hover:text-sky-900"><Download className="h-4 w-4" /> .txt</button>
                  </span>
                ) : null}
              </div>
              <div className="max-h-[560px] overflow-auto whitespace-pre-wrap px-4 py-3 text-sm leading-7 text-slate-800">{output}</div>
            </div>
          ) : null}
        </div>
      )}
    </ToolWorkspace>
  );
}
