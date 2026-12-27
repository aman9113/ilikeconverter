import { SiteFooter } from "@/components/site-footer";
import { SiteHeader } from "@/components/site-header";

export default function SecurityPage() {
  return (
    <>
      <SiteHeader />
      <main className="mx-auto max-w-4xl px-4 py-16 sm:px-6 lg:px-8">
        <div className="rounded-[32px] border border-slate-200 bg-white p-8 shadow-sm">
          <p className="text-sm font-semibold uppercase tracking-[0.2em] text-slate-500">Security</p>
          <h1 className="mt-4 text-4xl font-black text-slate-900">Security-first document processing</h1>
          <p className="mt-4 text-lg leading-8 text-slate-600">The safest file is one that never leaves your device. Most tools run locally in your browser, so your documents are not transmitted to or stored on our servers. Office conversions travel over an encrypted HTTPS connection, are processed in an isolated temporary folder, and are deleted as soon as the result is returned. Protect PDF uses AES-256 encryption, and Redact PDF permanently removes the hidden content rather than just covering it.</p>
        </div>
      </main>
      <SiteFooter />
    </>
  );
}
