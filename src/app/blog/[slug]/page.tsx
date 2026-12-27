import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { CmsMarkdown } from "@/components/cms-markdown";
import { SiteFooter } from "@/components/site-footer";
import { SiteHeader } from "@/components/site-header";
import { getPublishedPost } from "@/lib/cms";

export const instant = false;

export async function generateMetadata({
  params,
}: PageProps<"/blog/[slug]">): Promise<Metadata> {
  const { slug } = await params;
  const post = await getPublishedPost(slug);
  if (!post) return { title: "Blog | iLikeConverter" };

  return {
    title: post.seo_title || `${post.title} | iLikeConverter`,
    description: post.seo_description || post.excerpt,
  };
}

export default async function BlogPostPage({
  params,
}: PageProps<"/blog/[slug]">) {
  const { slug } = await params;
  const post = await getPublishedPost(slug);
  if (!post) notFound();

  return (
    <>
      <SiteHeader />
      <main className="mx-auto w-full max-w-4xl flex-1 px-4 py-16 sm:px-6 lg:px-8">
        <article className="rounded-[32px] border border-slate-200 bg-white p-8 shadow-sm sm:p-10">
          <p className="text-sm font-semibold uppercase tracking-[0.2em] text-slate-500">
            Blog
          </p>
          <h1 className="mt-4 text-4xl font-black tracking-tight text-slate-900">
            {post.title}
          </h1>
          {post.published_at && (
            <p className="mt-3 text-sm text-slate-500">
              Published {new Date(post.published_at).toLocaleDateString()}
            </p>
          )}
          {post.excerpt && (
            <p className="mt-6 border-b border-slate-200 pb-6 text-lg leading-8 text-slate-600">
              {post.excerpt}
            </p>
          )}
          <div className="mt-8">
            <CmsMarkdown>{post.body}</CmsMarkdown>
          </div>
        </article>
      </main>
      <SiteFooter />
    </>
  );
}
