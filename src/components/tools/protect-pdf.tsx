"use client";

import { useState } from "react";
import { PDFDocument } from "@cantoo/pdf-lib";
import { BROWSER_PRIVACY, Field, FileChip, FileDrop, inputClass, JobStatus, PrimaryButton, SideInfo, ToolWorkspace, useToolJob } from "@/components/tool-ui";
import { baseName, FriendlyError, loadPdf, toPdfBlob } from "@/lib/pdf-utils";

export function ProtectPdfTool() {
  const [file, setFile] = useState<File | null>(null);
  const [password, setPassword] = useState("");
  const [confirm, setConfirm] = useState("");
  const [allowPrint, setAllowPrint] = useState(true);
  const [allowCopy, setAllowCopy] = useState(false);
  const [allowEdit, setAllowEdit] = useState(false);
  const job = useToolJob();

  const protect = () =>
    job.run(async () => {
      if (!file) throw new FriendlyError("Choose a PDF first.");
      if (password.length < 4) throw new FriendlyError("Use a password with at least 4 characters.");
      if (password !== confirm) throw new FriendlyError("The two passwords don't match.");
      const probe = await PDFDocument.load(await file.arrayBuffer(), { ignoreEncryption: true });
      if (probe.isEncrypted) throw new FriendlyError("This PDF already has a password. Unlock it first if you want to change the password.");
      const pdf = await loadPdf(file);
      // A random owner password stops anyone from lifting the restrictions without it.
      const ownerPassword = Array.from(crypto.getRandomValues(new Uint8Array(24)), (b) => b.toString(16).padStart(2, "0")).join("");
      pdf.encrypt({
        userPassword: password,
        ownerPassword,
        permissions: {
          printing: allowPrint ? "highResolution" : undefined,
          copying: allowCopy,
          modifying: allowEdit,
          annotating: allowEdit,
          fillingForms: true,
          contentAccessibility: true,
          documentAssembly: allowEdit,
        },
      });
      return { files: [{ name: `${baseName(file.name)}-protected.pdf`, blob: toPdfBlob(await pdf.save()) }], message: "Your PDF is now protected with AES-256 encryption. Keep your password safe: it cannot be recovered." };
    });

  return (
    <ToolWorkspace side={<SideInfo title="Password protection" points={[BROWSER_PRIVACY, "Uses AES-256, the strongest standard PDF encryption.", "Anyone opening the file will need the password."]} />}>
      {!file ? (
        <FileDrop accept="application/pdf,.pdf" label="Drop a PDF to protect" onFiles={([f]) => setFile(f)} />
      ) : (
        <div className="space-y-5">
          <FileChip file={file} onRemove={() => { setFile(null); job.reset(); }} />
          <div className="grid gap-4 sm:grid-cols-2">
            <Field label="Password"><input type="password" autoComplete="new-password" className={inputClass} value={password} onChange={(e) => setPassword(e.target.value)} /></Field>
            <Field label="Repeat password"><input type="password" autoComplete="new-password" className={inputClass} value={confirm} onChange={(e) => setConfirm(e.target.value)} /></Field>
          </div>
          <fieldset className="space-y-2 text-sm text-slate-700">
            <legend className="mb-2 font-semibold">After opening, allow people to:</legend>
            <label className="flex items-center gap-2"><input type="checkbox" checked={allowPrint} onChange={(e) => setAllowPrint(e.target.checked)} /> Print</label>
            <label className="flex items-center gap-2"><input type="checkbox" checked={allowCopy} onChange={(e) => setAllowCopy(e.target.checked)} /> Copy text and images</label>
            <label className="flex items-center gap-2"><input type="checkbox" checked={allowEdit} onChange={(e) => setAllowEdit(e.target.checked)} /> Edit and comment</label>
          </fieldset>
          <PrimaryButton onClick={protect} busy={job.busy} disabled={!password}>Protect PDF</PrimaryButton>
          <JobStatus job={job} onStartOver={() => { setFile(null); setPassword(""); setConfirm(""); job.reset(); }} />
        </div>
      )}
    </ToolWorkspace>
  );
}
