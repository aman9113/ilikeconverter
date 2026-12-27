import type { Metadata } from "next";
import Link from "next/link";
import { SiteFooter } from "@/components/site-footer";
import { SiteHeader } from "@/components/site-header";
import { ToolCard } from "@/components/tool-card";
import { tools } from "@/data/tools";

export const metadata: Metadata = {
  title: "Convert to PDF | iLikeConverter",
  description: "Turn Word, Excel, PowerPoint, images and web pages into PDF documents.",
};

const convertTools = tools.filter((tool) => tool.category === "Convert to PDF");

export default function ConvertToPdfPage() {
  return (
    <>
      <SiteHeader />
      <main className="mx-auto max-w-7xl px-4 py-12 sm:px-6 lg:px-8">
        <div className="mb-8 max-w-3xl">
          <p className="text-sm font-semibold uppercase tracking-[0.2em] text-violet-600">Convert PDF</p>
          <h1 className="mt-4 text-4xl font-black tracking-tight text-slate-900">Convert to PDF</h1>
          <p className="mt-4 text-lg text-slate-600">Turn Word, Excel, PowerPoint, images and web pages into PDF documents.</p>
        </div>
        <div className="grid gap-5 md:grid-cols-2 xl:grid-cols-3">
          {convertTools.map((tool) => (
            <ToolCard key={tool.slug} name={tool.name} description={tool.description} accent={tool.accent} href={tool.href} available={tool.available} />
          ))}
        </div>
        <div className="mt-10 flex flex-wrap gap-3">
          <Link href="/tools/merge-pdf" className="inline-flex items-center rounded-full bg-slate-900 px-5 py-3 text-sm font-semibold text-white hover:bg-slate-800">Try Merge PDF</Link>
          <Link href="/tools" className="inline-flex items-center rounded-full border border-slate-300 px-5 py-3 text-sm font-semibold text-slate-800 hover:bg-slate-50">See all tools</Link>
        </div>
      </main>
      <SiteFooter />
    </>
  );
}
