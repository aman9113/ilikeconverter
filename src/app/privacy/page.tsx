import { SiteFooter } from "@/components/site-footer";
import { SiteHeader } from "@/components/site-header";

export default function PrivacyPage() {
  return (
    <>
      <SiteHeader />
      <main className="mx-auto max-w-4xl px-4 py-16 sm:px-6 lg:px-8">
        <div className="rounded-[32px] border border-slate-200 bg-white p-8 shadow-sm">
          <p className="text-sm font-semibold uppercase tracking-[0.2em] text-slate-500">Privacy</p>
          <h1 className="mt-4 text-4xl font-black text-slate-900">Your privacy matters.</h1>
          <p className="mt-4 text-lg leading-8 text-slate-600">Most of our tools (merge, split, compress, edit, sign, protect, OCR and more) process your files entirely inside your browser: your documents are never uploaded, so we never see, store or share them. Office conversions (Word, PowerPoint, Excel, HTML and PDF/A) are uploaded to our server, converted, and deleted as soon as the result is sent back. The AI Summarizer and Translate PDF send your PDF to our AI provider, Anthropic, which processes it to produce the result, may keep it for up to 30 days for safety monitoring, and does not use it to train its models. We do not sell or share your documents with anyone else.</p>
          <h2 className="mt-6 text-xl font-bold">Free accounts</h2>
          <p className="mt-2 leading-7">Supabase Auth stores your name and email and manages your password and sign-in session. Authorized site administrators can see your name, email, registration date, email verification status and last sign-in to manage accounts. They cannot see your password. Your browser stores your session until you log out or the session expires.</p>
        </div>
      </main>
      <SiteFooter />
    </>
  );
}

