import type { Metadata } from "next";
import { SiteFooter } from "@/components/site-footer";
import { SiteHeader } from "@/components/site-header";
import { CmsMarkdown } from "@/components/cms-markdown";
import { getAboutContent } from "@/lib/cms";

export const instant = false;

const defaultTitle = "We build tools that make documents feel effortless.";
const defaultBody =
  "iLikeConverter is designed to give users a streamlined way to handle PDF files with clarity, speed, and reliability. From merging and splitting to conversion, signing, protection and AI summaries, every tool is built to be fast, simple and private.";

export async function generateMetadata(): Promise<Metadata> {
  const about = await getAboutContent();
  return {
    title: about?.seo_title || "About iLikeConverter",
    description:
      about?.seo_description ||
      "Learn about iLikeConverter and our fast, private PDF tools.",
  };
}

export default async function AboutPage() {
  const about = await getAboutContent();
  return (
    <>
      <SiteHeader />
      <main className="mx-auto max-w-5xl px-4 py-16 sm:px-6 lg:px-8">
        <div className="rounded-[32px] border border-slate-200 bg-white p-8 shadow-sm sm:p-10">
          <p className="text-sm font-semibold uppercase tracking-[0.2em] text-slate-500">About</p>
          <h1 className="mt-4 text-4xl font-black text-slate-900">{about?.title || defaultTitle}</h1>
          <div className="mt-4 text-lg">
            <CmsMarkdown>{about?.body || defaultBody}</CmsMarkdown>
          </div>
        </div>
      </main>
      <SiteFooter />
    </>
  );
}
