import Link from "next/link";
import { signInToCms } from "@/app/admin/actions";
import { SiteFooter } from "@/components/site-footer";
import { SiteHeader } from "@/components/site-header";
import { isSupabaseConfigured } from "@/lib/supabase/server";

export const instant = false;

const loginErrors: Record<string, string> = {
  credentials: "Login failed. Check your email and password.",
  "not-admin": "This account is not enabled as a site administrator.",
};

export default async function CmsLoginPage({
  searchParams,
}: PageProps<"/admin/login">) {
  const params = await searchParams;
  const errorKey = Array.isArray(params.error) ? params.error[0] : params.error;
  const configured = isSupabaseConfigured();

  return (
    <>
      <SiteHeader />
      <main className="mx-auto w-full max-w-lg flex-1 px-4 py-16 sm:px-6">
        <div className="rounded-[32px] border border-slate-200 bg-white p-8 shadow-sm">
          <p className="text-sm font-semibold uppercase tracking-[0.2em] text-blue-600">
            iLikeConverter CMS
          </p>
          <h1 className="mt-4 text-3xl font-black text-slate-900">
            Admin login
          </h1>

          {params.setup || !configured ? (
            <div className="mt-6 rounded-2xl border border-amber-200 bg-amber-50 p-4 text-sm leading-6 text-amber-900">
              CMS setup is not finished. Connect a Supabase project and apply
              the setup steps in <code>supabase/README.md</code> before signing
              in.
            </div>
          ) : (
            <form action={signInToCms} className="mt-6 space-y-4">
              {errorKey && (
                <p
                  aria-live="polite"
                  className="rounded-xl bg-red-50 p-3 text-sm text-red-700"
                >
                  {loginErrors[errorKey] || "Unable to log in."}
                </p>
              )}
              <div>
                <label
                  htmlFor="email"
                  className="mb-2 block text-sm font-medium text-slate-700"
                >
                  Email
                </label>
                <input
                  id="email"
                  name="email"
                  type="email"
                  autoComplete="username"
                  required
                  className="w-full rounded-2xl border border-slate-300 px-4 py-3 text-slate-900"
                />
              </div>
              <div>
                <label
                  htmlFor="password"
                  className="mb-2 block text-sm font-medium text-slate-700"
                >
                  Password
                </label>
                <input
                  id="password"
                  name="password"
                  type="password"
                  autoComplete="current-password"
                  required
                  className="w-full rounded-2xl border border-slate-300 px-4 py-3 text-slate-900"
                />
              </div>
              <button
                type="submit"
                className="w-full rounded-full bg-slate-900 px-5 py-3 text-sm font-semibold text-white hover:bg-slate-800"
              >
                Log in
              </button>
            </form>
          )}

          <p className="mt-6 text-center text-sm text-slate-600">
            <Link href="/" className="font-semibold text-slate-900 underline">
              Back to website
            </Link>
          </p>
        </div>
      </main>
      <SiteFooter />
    </>
  );
}
