import Link from "next/link";

export function SiteFooter() {
  return (
    <footer className="border-t border-slate-200 bg-slate-950 text-slate-200">
      <div className="mx-auto grid max-w-7xl gap-10 px-4 py-16 sm:px-6 lg:grid-cols-4 lg:px-8">
        <div>
          <div className="text-2xl font-black tracking-tight text-white">iLikeConverter</div>
          <p className="mt-4 max-w-xs text-sm leading-6 text-slate-400">
            Fast, secure, and easy PDF tools for work, study, and business.
          </p>
        </div>

        <div>
          <h4 className="text-sm font-semibold uppercase tracking-[0.2em] text-slate-400">Tools</h4>
          <ul className="mt-4 space-y-3 text-sm text-slate-300">
            <li><Link href="/tools/merge-pdf">Merge PDF</Link></li>
            <li><Link href="/tools/split-pdf">Split PDF</Link></li>
            <li><Link href="/tools/compress-pdf">Compress PDF</Link></li>
            <li><Link href="/tools/convert-to-pdf">Convert to PDF</Link></li>
          </ul>
        </div>

        <div>
          <h4 className="text-sm font-semibold uppercase tracking-[0.2em] text-slate-400">Company</h4>
          <ul className="mt-4 space-y-3 text-sm text-slate-300">
            <li><Link href="/about">About</Link></li>
            <li><Link href="/pricing">Pricing</Link></li>
            <li><Link href="/blog">Blog</Link></li>
            <li><Link href="/contact">Contact</Link></li>
          </ul>
        </div>

        <div>
          <h4 className="text-sm font-semibold uppercase tracking-[0.2em] text-slate-400">Legal</h4>
          <ul className="mt-4 space-y-3 text-sm text-slate-300">
            <li><Link href="/privacy">Privacy</Link></li>
            <li><Link href="/terms">Terms</Link></li>
            <li><Link href="/security">Security</Link></li>
          </ul>
        </div>
      </div>
    </footer>
  );
}
