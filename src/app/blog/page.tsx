import { SiteFooter } from "@/components/site-footer";
import { SiteHeader } from "@/components/site-header";
import Link from "next/link";
import { getPublishedPosts } from "@/lib/cms";

export const instant = false;

export default async function BlogPage() {
  const posts = await getPublishedPosts();
  return (
    <>
      <SiteHeader />
      <main className="mx-auto max-w-4xl px-4 py-16 sm:px-6 lg:px-8">
        <div className="rounded-[32px] border border-slate-200 bg-white p-8 shadow-sm">
          <p className="text-sm font-semibold uppercase tracking-[0.2em] text-slate-500">Blog</p>
          <h1 className="mt-4 text-4xl font-black text-slate-900">PDF insights and practical workflows</h1>
          <p className="mt-4 text-lg text-slate-600">Explore guides for document management, file optimization, and secure digital workflow strategies.</p>
          {posts.length ? (
            <div className="mt-8 grid gap-5">
              {posts.map((post) => (
                <article key={post.id} className="rounded-2xl border border-slate-200 p-6">
                  <p className="text-sm text-slate-500">
                    {post.published_at
                      ? new Date(post.published_at).toLocaleDateString()
                      : ""}
                  </p>
                  <h2 className="mt-2 text-2xl font-bold text-slate-900">
                    <Link href={`/blog/${post.slug}`} className="hover:underline">
                      {post.title}
                    </Link>
                  </h2>
                  <p className="mt-3 leading-7 text-slate-600">{post.excerpt}</p>
                  <Link
                    href={`/blog/${post.slug}`}
                    className="mt-4 inline-block text-sm font-semibold text-blue-700 underline"
                  >
                    Read article
                  </Link>
                </article>
              ))}
            </div>
          ) : (
            <p className="mt-8 rounded-2xl bg-slate-50 p-5 text-slate-600">
              New articles are coming soon.
            </p>
          )}
        </div>
      </main>
      <SiteFooter />
    </>
  );
}
