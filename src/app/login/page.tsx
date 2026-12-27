import Link from "next/link";
import { SiteFooter } from "@/components/site-footer";
import { SiteHeader } from "@/components/site-header";

export default function LoginPage() {
  return (
    <>
      <SiteHeader />
      <main className="mx-auto max-w-lg px-4 py-16 sm:px-6 lg:px-8">
        <div className="rounded-[32px] border border-slate-200 bg-white p-8 shadow-sm">
          <p className="text-sm font-semibold uppercase tracking-[0.2em] text-blue-600">Welcome back</p>
          <h1 className="mt-4 text-3xl font-black text-slate-900">Log in to your account</h1>
          <p className="mt-4 rounded-2xl border border-amber-200 bg-amber-50 px-4 py-3 text-sm text-amber-800">
            Accounts are coming soon. You don&apos;t need one to use our live tools.
          </p>
          <fieldset disabled className="mt-6 space-y-4 opacity-60">
            <div>
              <label htmlFor="login-email" className="mb-2 block text-sm font-medium text-slate-700">Email</label>
              <input id="login-email" type="email" className="w-full rounded-2xl border border-slate-300 bg-slate-50 px-4 py-3 text-slate-900 outline-none ring-0" placeholder="you@example.com" />
            </div>
            <div>
              <label htmlFor="login-password" className="mb-2 block text-sm font-medium text-slate-700">Password</label>
              <input id="login-password" type="password" className="w-full rounded-2xl border border-slate-300 bg-slate-50 px-4 py-3 text-slate-900 outline-none ring-0" placeholder="••••••••" />
            </div>
            <button type="button" className="inline-flex w-full cursor-not-allowed items-center justify-center rounded-full bg-slate-900 px-5 py-3 text-sm font-semibold text-white">Log in</button>
          </fieldset>
          <p className="mt-6 text-center text-sm text-slate-600">
            Want to get started now? <Link href="/tools/merge-pdf" className="font-semibold text-slate-900">Try Merge PDF</Link>
          </p>
        </div>
      </main>
      <SiteFooter />
    </>
  );
}
