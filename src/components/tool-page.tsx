import type { ReactNode } from "react";
import { SiteFooter } from "@/components/site-footer";
import { SiteHeader } from "@/components/site-header";
import { getTool } from "@/data/tools";
import { getToolContent } from "@/lib/cms";
import { CmsMarkdown } from "@/components/cms-markdown";

/** Page shell shared by every tool: header, title from the tool data, the tool itself, footer. */
export async function ToolPage({ slug, children }: { slug: string; children: ReactNode }) {
  const tool = getTool(slug);
  const content = await getToolContent(slug);
  return (
    <>
      <SiteHeader />
      <main className="mx-auto w-full max-w-7xl px-4 py-12 sm:px-6 lg:px-8">
        <div className="mb-8 max-w-3xl">
          <p className="text-sm font-semibold uppercase tracking-[0.2em] text-blue-600">{tool.category}</p>
          <h1 className="mt-4 text-4xl font-black tracking-tight text-slate-900 sm:text-5xl">{tool.name}</h1>
          <p className="mt-4 text-lg text-slate-600">{content?.card_description || tool.description}</p>
        </div>
        {children}
        {content?.body && (
          <section className="mx-auto mt-12 max-w-4xl rounded-3xl border border-slate-200 bg-white p-6 sm:p-8">
            {content.content_heading && (
              <h2 className="mb-5 text-2xl font-bold text-slate-900">{content.content_heading}</h2>
            )}
            <CmsMarkdown>{content.body}</CmsMarkdown>
          </section>
        )}
      </main>
      <SiteFooter />
    </>
  );
}
