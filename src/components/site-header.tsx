"use client";

import { useCustomer } from "@/lib/customer";
import Link from "next/link";
import { Menu, Sparkles, X } from "lucide-react";
import { useState } from "react";

const navGroups = [
  {
    label: "Convert",
    items: [
      ["JPG to PDF", "/tools/jpg-to-pdf"],
      ["Word to PDF", "/tools/word-to-pdf"],
      ["PowerPoint to PDF", "/tools/powerpoint-to-pdf"],
      ["Excel to PDF", "/tools/excel-to-pdf"],
      ["HTML to PDF", "/tools/html-to-pdf"],
      ["PDF to JPG", "/tools/pdf-to-jpg"],
      ["PDF to Word", "/tools/pdf-to-word"],
      ["PDF to PowerPoint", "/tools/pdf-to-powerpoint"],
      ["PDF to Excel", "/tools/pdf-to-excel"],
      ["PDF to PDF/A", "/tools/pdf-to-pdfa"],
    ],
  },
  {
    label: "Organize & Edit",
    items: [
      ["Merge PDF", "/tools/merge-pdf"],
      ["Split PDF", "/tools/split-pdf"],
      ["Remove pages", "/tools/remove-pages"],
      ["Extract pages", "/tools/extract-pages"],
      ["Organize PDF", "/tools/organize-pdf"],
      ["Scan to PDF", "/tools/scan-pdf"],
      ["Compress PDF", "/tools/compress-pdf"],
      ["Repair PDF", "/tools/repair-pdf"],
      ["OCR PDF", "/tools/ocr-pdf"],
      ["Rotate PDF", "/tools/rotate-pdf"],
      ["Add page numbers", "/tools/add-page-numbers"],
      ["Add watermark", "/tools/add-watermark"],
      ["Crop PDF", "/tools/crop-pdf"],
      ["Edit PDF", "/tools/edit-pdf"],
      ["PDF Forms", "/tools/pdf-forms"],
    ],
  },
  {
    label: "Security & AI",
    items: [
      ["Unlock PDF", "/tools/unlock-pdf"],
      ["Protect PDF", "/tools/protect-pdf"],
      ["Sign PDF", "/tools/sign-pdf"],
      ["Redact PDF", "/tools/redact-pdf"],
      ["Compare PDF", "/tools/compare-pdf"],
      ["AI Summarizer", "/tools/ai-summarizer"],
      ["Translate PDF", "/tools/translate-pdf"],
      ["PDF to Markdown", "/tools/pdf-to-markdown"],
    ],
  },
] as const;

export function SiteHeader() {
  const { email } = useCustomer();
  const [menuOpen, setMenuOpen] = useState(false);

  return (
    <header className="sticky top-0 z-40 border-b border-slate-200 bg-white/90 backdrop-blur-sm">
      <div className="mx-auto flex max-w-7xl items-center justify-between px-4 py-4 sm:px-6 lg:px-8">
        <div className="flex items-center gap-3">
          <button
            type="button"
            className="rounded-xl border border-slate-200 p-2 text-slate-700 transition hover:bg-slate-100 lg:hidden"
            aria-label={menuOpen ? "Close menu" : "Open menu"}
            onClick={() => setMenuOpen((value) => !value)}
          >
            {menuOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
          </button>

          <Link href="/" className="flex items-center gap-2 text-2xl font-black tracking-tight text-slate-900">
            <span className="text-xl font-black text-slate-900">iLike</span>
            <span className="relative inline-flex items-center justify-center">
              <span className="text-3xl font-black text-slate-900">Converter</span>
              <Sparkles className="absolute -right-5 -top-2 h-4 w-4 text-red-500" fill="currentColor" />
            </span>
          </Link>
        </div>

        <nav className="hidden items-center gap-5 text-sm font-medium text-slate-600 lg:flex">
          <Link href="/" className="transition hover:text-slate-900">Home</Link>
          <div className="group relative">
            <button className="flex items-center gap-1 transition hover:text-slate-900">Tools <span className="text-xs">▾</span></button>
            <div className="absolute left-1/2 top-full mt-3 hidden w-[780px] -translate-x-1/2 grid-cols-3 gap-5 rounded-3xl border border-slate-200 bg-white p-5 shadow-2xl group-hover:grid">
              {navGroups.map((group) => (
                <div key={group.label} className="space-y-2">
                  <div className="mb-2 text-[10px] font-bold uppercase tracking-[0.2em] text-slate-400">{group.label}</div>
                  {group.items.map(([label, href]) => (
                    <Link
                      key={label}
                      href={href}
                      className="block rounded-xl px-3 py-2 text-sm text-slate-600 transition hover:bg-slate-50 hover:text-slate-900"
                    >
                      {label}
                    </Link>
                  ))}
                </div>
              ))}
            </div>
          </div>
          <Link href="/tools" className="transition hover:text-slate-900">All tools</Link>
          <Link href="/pricing" className="transition hover:text-slate-900">Pricing</Link>
          <Link href="/blog" className="transition hover:text-slate-900">Blog</Link>
        </nav>

        <div className="flex items-center gap-3">
          <Link href="/login" className="hidden rounded-full border border-slate-200 px-4 py-2 text-sm font-semibold text-slate-700 transition hover:bg-slate-50 sm:inline-flex">
            {email ? "Account" : "Log in"}
          </Link>
          <Link href={email ? "/tools" : "/signup"} className="inline-flex items-center rounded-full bg-slate-900 px-4 py-2 text-sm font-semibold text-white shadow-sm transition hover:bg-slate-800">
            {email ? "Browse tools" : "Start free"}
          </Link>
        </div>
      </div>

      {menuOpen ? (
        <div className="border-t border-slate-200 bg-white lg:hidden">
          <div className="mx-auto max-w-7xl space-y-5 px-4 py-4 sm:px-6">
            <div className="space-y-2">
              <Link href="/login" className="block px-3 py-2 text-sm font-medium sm:hidden">{email ? "Account" : "Log in"}</Link>
              <Link href="/" onClick={() => setMenuOpen(false)} className="block rounded-xl px-3 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50 hover:text-slate-900">Home</Link>
              <Link href="/tools" onClick={() => setMenuOpen(false)} className="block rounded-xl px-3 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50 hover:text-slate-900">All tools</Link>
              <Link href="/pricing" onClick={() => setMenuOpen(false)} className="block rounded-xl px-3 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50 hover:text-slate-900">Pricing</Link>
              <Link href="/blog" onClick={() => setMenuOpen(false)} className="block rounded-xl px-3 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50 hover:text-slate-900">Blog</Link>
            </div>

            <div className="space-y-4">
              {navGroups.map((group) => (
                <div key={group.label} className="rounded-2xl border border-slate-200 bg-slate-50 p-3">
                  <div className="mb-2 text-[10px] font-bold uppercase tracking-[0.2em] text-slate-400">{group.label}</div>
                  <div className="grid grid-cols-1 gap-1.5">
                    {group.items.map(([label, href]) => (
                      <Link
                        key={label}
                        href={href}
                        onClick={() => setMenuOpen(false)}
                        className="rounded-lg px-3 py-2 text-sm text-slate-600 hover:bg-white hover:text-slate-900"
                      >
                        {label}
                      </Link>
                    ))}
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      ) : null}
    </header>
  );
}


