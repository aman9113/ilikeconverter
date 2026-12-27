"use client";

import { useState } from "react";
import { PDFCheckBox, PDFDropdown, PDFOptionList, PDFRadioGroup, PDFTextField } from "@cantoo/pdf-lib";
import { BROWSER_PRIVACY, Field, FileChip, FileDrop, inputClass, JobStatus, PrimaryButton, SideInfo, ToolWorkspace, useToolJob } from "@/components/tool-ui";
import { baseName, FriendlyError, loadPdf, toPdfBlob } from "@/lib/pdf-utils";

type FormField =
  | { name: string; type: "text"; multiline: boolean }
  | { name: string; type: "checkbox" }
  | { name: string; type: "choice"; options: string[] }
  | { name: string; type: "radio"; options: string[] };

type Values = Record<string, string | boolean>;

export function PdfFormsTool() {
  const [file, setFile] = useState<File | null>(null);
  const [fields, setFields] = useState<FormField[] | null>(null);
  const [values, setValues] = useState<Values>({});
  const [flatten, setFlatten] = useState(false);
  const [loadError, setLoadError] = useState<string | null>(null);
  const job = useToolJob();

  const open = async (f: File) => {
    setFile(f);
    setFields(null);
    setLoadError(null);
    job.reset();
    try {
      const pdf = await loadPdf(f);
      const found: FormField[] = [];
      const initial: Values = {};
      for (const field of pdf.getForm().getFields()) {
        const name = field.getName();
        if (field instanceof PDFTextField) {
          found.push({ name, type: "text", multiline: field.isMultiline() });
          initial[name] = field.getText() ?? "";
        } else if (field instanceof PDFCheckBox) {
          found.push({ name, type: "checkbox" });
          initial[name] = field.isChecked();
        } else if (field instanceof PDFDropdown || field instanceof PDFOptionList) {
          found.push({ name, type: "choice", options: field.getOptions() });
          initial[name] = field.getSelected()[0] ?? "";
        } else if (field instanceof PDFRadioGroup) {
          found.push({ name, type: "radio", options: field.getOptions() });
          initial[name] = field.getSelected() ?? "";
        }
      }
      setFields(found);
      setValues(initial);
    } catch (err) {
      setLoadError(err instanceof FriendlyError ? err.message : "Could not read this PDF.");
    }
  };

  const save = () =>
    job.run(async () => {
      if (!file || !fields) throw new FriendlyError("Choose a PDF first.");
      const pdf = await loadPdf(file);
      const form = pdf.getForm();
      for (const def of fields) {
        const value = values[def.name];
        try {
          if (def.type === "text") form.getTextField(def.name).setText(String(value ?? ""));
          else if (def.type === "checkbox") {
            const box = form.getCheckBox(def.name);
            if (value) box.check();
            else box.uncheck();
          } else if (def.type === "choice" && value) {
            const field = form.getField(def.name);
            if (field instanceof PDFDropdown || field instanceof PDFOptionList) field.select(String(value));
          } else if (def.type === "radio" && value) form.getRadioGroup(def.name).select(String(value));
        } catch {
          /* skip a field the document doesn't let us set */
        }
      }
      if (flatten) form.flatten();
      return { files: [{ name: `${baseName(file.name)}-filled.pdf`, blob: toPdfBlob(await pdf.save()) }], message: flatten ? "Form filled and flattened: the answers are now part of the page and can't be changed." : "Form filled. Fields stay editable in any PDF reader." };
    });

  const set = (name: string, value: string | boolean) => {
    job.reset();
    setValues((v) => ({ ...v, [name]: value }));
  };

  return (
    <ToolWorkspace side={<SideInfo title="Fill PDF forms" points={[BROWSER_PRIVACY, "Works with fillable PDFs (AcroForm fields).", "Flatten to lock answers into the page before sending."]} />}>
      {!file ? (
        <FileDrop accept="application/pdf,.pdf" label="Drop a fillable PDF form" onFiles={([f]) => void open(f)} />
      ) : (
        <div className="space-y-5">
          <FileChip file={file} extra={fields ? `${fields.length} fields` : undefined} onRemove={() => { setFile(null); setFields(null); job.reset(); }} />
          {loadError ? <p className="text-sm text-rose-600">{loadError}</p> : null}
          {fields && fields.length === 0 ? (
            <p className="rounded-2xl border border-amber-200 bg-amber-50 px-4 py-3 text-sm text-amber-800">
              This PDF has no fillable fields. To add text anywhere on the page, use the Edit PDF tool instead.
            </p>
          ) : null}
          {fields && fields.length > 0 ? (
            <>
              <div className="grid gap-4 sm:grid-cols-2">
                {fields.map((def) => (
                  <div key={def.name} className={def.type === "text" && def.multiline ? "sm:col-span-2" : ""}>
                    {def.type === "checkbox" ? (
                      <label className="flex items-center gap-2 pt-6 text-sm font-semibold text-slate-700">
                        <input type="checkbox" checked={Boolean(values[def.name])} onChange={(e) => set(def.name, e.target.checked)} /> {def.name}
                      </label>
                    ) : (
                      <Field label={def.name}>
                        {def.type === "text" ? (
                          def.multiline ? (
                            <textarea rows={3} className={inputClass} value={String(values[def.name] ?? "")} onChange={(e) => set(def.name, e.target.value)} />
                          ) : (
                            <input className={inputClass} value={String(values[def.name] ?? "")} onChange={(e) => set(def.name, e.target.value)} />
                          )
                        ) : (
                          <select className={inputClass} value={String(values[def.name] ?? "")} onChange={(e) => set(def.name, e.target.value)}>
                            <option value="">Select…</option>
                            {def.options.map((o) => <option key={o} value={o}>{o}</option>)}
                          </select>
                        )}
                      </Field>
                    )}
                  </div>
                ))}
              </div>
              <label className="flex items-center gap-2 text-sm text-slate-700">
                <input type="checkbox" checked={flatten} onChange={(e) => setFlatten(e.target.checked)} /> Flatten form (make answers permanent)
              </label>
              <PrimaryButton onClick={save} busy={job.busy}>Save filled PDF</PrimaryButton>
            </>
          ) : null}
          <JobStatus job={job} onStartOver={() => { setFile(null); setFields(null); job.reset(); }} />
        </div>
      )}
    </ToolWorkspace>
  );
}
