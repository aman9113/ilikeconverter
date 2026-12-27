import Link from "next/link";
import { ArrowRight } from "lucide-react";
import { SiteFooter } from "@/components/site-footer";
import { SiteHeader } from "@/components/site-header";
import { ToolCard } from "@/components/tool-card";
import { tools } from "@/data/tools";
import { getAllToolContent } from "@/lib/cms";

export const instant = false;

// Live tools first, then the rest in their original order.
const sortedTools = [...tools].sort((a, b) => Number(b.available) - Number(a.available));

export default async function ToolsPage() {
  const contentBySlug = await getAllToolContent();
  return (
    <>
      <SiteHeader />
      <main className="mx-auto max-w-7xl px-4 py-16 sm:px-6 lg:px-8">
        <div className="mb-10 max-w-3xl">
          <p className="text-sm font-semibold uppercase tracking-[0.2em] text-blue-600">All tools</p>
          <h1 className="mt-4 text-4xl font-black tracking-tight text-slate-900 sm:text-5xl">PDF tools designed to save time</h1>
          <p className="mt-4 text-lg text-slate-600">From conversion and editing to security and AI, every tool works right here in your browser.</p>
        </div>

        <div className="grid gap-5 md:grid-cols-2 xl:grid-cols-4">
          {sortedTools.map((tool) => (
            <ToolCard key={tool.slug} name={tool.name} description={contentBySlug[tool.slug]?.card_description || tool.description} accent={tool.accent} href={tool.href} available={tool.available} />
          ))}
        </div>

        <div className="mt-16 rounded-[32px] border border-slate-200 bg-white p-8 shadow-sm">
          <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
            <div>
              <p className="text-sm font-semibold uppercase tracking-[0.2em] text-slate-500">Need help?</p>
              <h2 className="mt-2 text-2xl font-black text-slate-900">Start with the most common PDF task.</h2>
            </div>
            <Link href="/tools/merge-pdf" className="inline-flex items-center gap-2 rounded-full bg-slate-900 px-5 py-3 text-sm font-semibold text-white hover:bg-slate-800">
              Merge PDFs <ArrowRight className="h-4 w-4" />
            </Link>
          </div>
        </div>
      </main>
      <SiteFooter />
    </>
  );
}
