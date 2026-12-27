"use client";

import Link from "next/link";
import { useState, type FormEvent } from "react";
import { SiteFooter } from "@/components/site-footer";
import { SiteHeader } from "@/components/site-header";
import { useCustomer } from "@/lib/customer";

export default function LoginPage() {
  const { email, client } = useCustomer();
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState("");

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!client || busy) return;
    const fields = new FormData(event.currentTarget);
    setMessage("");
    setBusy(true);
    try {
      if (email) {
        const { error } = await client.auth.signOut({ scope: "local" });
        if (error) setMessage("Could not log out. Please try again.");
      } else {
        const { error } = await client.auth.signInWithPassword({
          email: String(fields.get("email")).trim(),
          password: String(fields.get("password")),
        });
        if (error) setMessage(error.status === 429
          ? "Too many attempts. Please wait before trying again."
          : error.code === "invalid_credentials"
            ? "Email or password is incorrect. Please try again."
            : error.code === "email_not_confirmed"
              ? "Confirm your email before logging in."
              : "Login is unavailable right now. Please try again.");
      }
    } catch {
      setMessage("Could not connect. Check your internet connection and try again.");
    } finally {
      setBusy(false);
    }
  }

  const input = "mt-2 w-full rounded-2xl border border-slate-300 bg-slate-50 px-4 py-3 text-base focus:outline-blue-600";
  return (
    <>
      <SiteHeader />
      <main className="mx-auto w-full max-w-lg px-4 py-16 sm:px-6">
        <div className="rounded-[32px] border border-slate-200 bg-white p-8 shadow-sm">
          <p className="text-sm font-semibold uppercase tracking-[0.2em] text-blue-600">Welcome back</p>
          <h1 className="mt-4 text-3xl font-black text-slate-900">{email ? "Your account" : "Log in to your account"}</h1>
          {email === undefined ? <p className="mt-4">Checking your session…</p> : !client ?
            <p className="mt-4" role="alert">Login is unavailable on this site. You can still use the free tools.</p> :
            <form method="post" onSubmit={submit} className="mt-6 space-y-4">
              {email ? <p className="break-words">Signed in as {email}</p> : <>
                <label className="block text-sm font-medium">Email
                  <input name="email" type="email" autoComplete="username" required maxLength={320} className={input} placeholder="you@example.com" />
                </label>
                <label className="block text-sm font-medium">Password
                  <input name="password" type="password" autoComplete="current-password" required className={input} />
                </label>
              </>}
              {message && <p role="alert" className="text-sm text-red-700">{message}</p>}
              <button disabled={busy} type="submit" className="w-full rounded-full bg-slate-900 px-5 py-3 font-semibold text-white hover:bg-blue-700 disabled:opacity-60">
                {busy ? "Please wait…" : email ? "Log out" : "Log in"}
              </button>
            </form>}
          <p className="mt-6 text-center text-sm"><Link href="/tools" className="font-semibold text-blue-700">Browse free tools</Link></p>
        </div>
      </main>
      <SiteFooter />
    </>
  );
}
