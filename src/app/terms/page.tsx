import { SiteFooter } from "@/components/site-footer";
import { SiteHeader } from "@/components/site-header";

export default function TermsPage() {
  return (
    <>
      <SiteHeader />
      <main className="mx-auto max-w-4xl px-4 py-16 sm:px-6 lg:px-8">
        <div className="rounded-[32px] border border-slate-200 bg-white p-8 shadow-sm">
          <p className="text-sm font-semibold uppercase tracking-[0.2em] text-slate-500">Terms</p>
          <h1 className="mt-4 text-4xl font-black text-slate-900">Terms of service</h1>
          <p className="mt-4 text-lg leading-8 text-slate-600">Use the service responsibly and ensure you have the right to process and upload the files you submit. This platform is intended for lawful, professional, and personal document management needs.</p>
        </div>
      </main>
      <SiteFooter />
    </>
  );
}
