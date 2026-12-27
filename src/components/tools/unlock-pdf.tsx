"use client";

import { useState } from "react";
import { PDFDocument } from "@cantoo/pdf-lib";
import { BROWSER_PRIVACY, Field, FileChip, FileDrop, inputClass, JobStatus, PrimaryButton, SideInfo, ToolWorkspace, useToolJob } from "@/components/tool-ui";
import { baseName, FriendlyError, toPdfBlob } from "@/lib/pdf-utils";

export function UnlockPdfTool() {
  const [file, setFile] = useState<File | null>(null);
  const [password, setPassword] = useState("");
  const job = useToolJob();

  const unlock = () =>
    job.run(async () => {
      if (!file) throw new FriendlyError("Choose a PDF first.");
      const bytes = await file.arrayBuffer();
      const probe = await PDFDocument.load(bytes, { ignoreEncryption: true }).catch(() => {
        throw new FriendlyError("This file could not be read as a valid PDF.");
      });
      if (!probe.isEncrypted) {
        return { files: [], message: "This PDF isn't password-protected, so there is nothing to unlock." };
      }
      let pdf: PDFDocument;
      try {
        // Some PDFs only restrict printing/copying and open with an empty password.
        pdf = await PDFDocument.load(bytes, { password });
      } catch {
        throw new FriendlyError(password ? "That password is not correct for this PDF." : "This PDF needs a password to open. Enter it above.");
      }
      return { files: [{ name: `${baseName(file.name)}-unlocked.pdf`, blob: toPdfBlob(await pdf.save()) }], message: "Unlocked! The new copy opens without a password and has no restrictions." };
    });

  return (
    <ToolWorkspace side={<SideInfo title="Remove a password" points={[BROWSER_PRIVACY, "You need the document's current password; we can't break encryption.", "Only unlock files you own or have permission to change."]} />}>
      {!file ? (
        <FileDrop accept="application/pdf,.pdf" label="Drop a protected PDF" onFiles={([f]) => setFile(f)} />
      ) : (
        <div className="space-y-5">
          <FileChip file={file} onRemove={() => { setFile(null); job.reset(); }} />
          <Field label="Current password" hint="Leave empty if the PDF opens without a password but blocks printing or copying.">
            <input type="password" autoComplete="current-password" className={inputClass} value={password} onChange={(e) => setPassword(e.target.value)} onKeyDown={(e) => e.key === "Enter" && unlock()} />
          </Field>
          <PrimaryButton onClick={unlock} busy={job.busy}>Unlock PDF</PrimaryButton>
          <JobStatus job={job} onStartOver={() => { setFile(null); setPassword(""); job.reset(); }} />
        </div>
      )}
    </ToolWorkspace>
  );
}
