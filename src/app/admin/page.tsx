import Link from "next/link";
import { signOutOfCms, updateAboutPage, createBlogPost } from "@/app/admin/actions";
import { SiteFooter } from "@/components/site-footer";
import { SiteHeader } from "@/components/site-header";
import { requireCmsAdmin } from "@/lib/cms-auth";
import { getAboutContent } from "@/lib/cms";
import { tools } from "@/data/tools";



const defaultAboutTitle = "We build tools that make documents feel effortless.";
const defaultAboutBody =
  "iLikeConverter is designed to give users a streamlined way to handle PDF files with clarity, speed, and reliability. From merging and splitting to conversion, signing, protection and AI summaries, every tool is built to be fast, simple and private.";

const savedMessages: Record<string, string> = {
  about: "About page saved and published.",
  post: "Blog post saved.",
  tool: "Tool content saved and published.",
};

export default async function CmsDashboard({
  searchParams,
}: PageProps<"/admin">) {
  const params = await searchParams;
  const savedKey = Array.isArray(params.saved) ? params.saved[0] : params.saved;
  const { supabase, user } = await requireCmsAdmin();
  const [about, posts] = await Promise.all([
    getAboutContent(),
    supabase
      .from("blog_posts")
      .select("id, slug, title, status, updated_at")
      .order("updated_at", { ascending: false }),
  ]);
  if (posts.error) {
    throw new Error(`Failed to load CMS blog posts: ${posts.error.message}`);
  }

  return (
    <>
      <SiteHeader />
      <main className="mx-auto w-full max-w-7xl flex-1 px-4 py-12 sm:px-6 lg:px-8">
        <div className="flex flex-wrap items-end justify-between gap-4">
          <div>
            <p className="text-sm font-semibold uppercase tracking-[0.2em] text-blue-600">
              Content management
            </p>
            <h1 className="mt-3 text-4xl font-black text-slate-900">
              Website admin
            </h1>
            <p className="mt-2 text-sm text-slate-600">
              Signed in as {user.email}
            </p>
          </div>
          <form action={signOutOfCms}>
            <button className="rounded-full border border-slate-300 px-4 py-2 text-sm font-semibold text-slate-700 hover:bg-slate-50">
              Log out
            </button>
          </form>
        </div>

        <Link href="/admin/customers" className="mt-6 inline-block rounded-full bg-slate-900 px-5 py-3 text-sm font-semibold text-white">View customer accounts</Link>
        {savedKey && (
          <p
            aria-live="polite"
            className="mt-6 rounded-2xl border border-emerald-200 bg-emerald-50 px-5 py-3 text-sm text-emerald-800"
          >
            {savedMessages[savedKey] || "Changes saved."}
          </p>
        )}

        <section className="mt-10 rounded-3xl border border-slate-200 bg-white p-6 shadow-sm sm:p-8">
          <h2 className="text-2xl font-bold text-slate-900">About page</h2>
          <p className="mt-2 text-sm text-slate-600">
            Saving this form publishes the changes to the website immediately.
          </p>
          <form action={updateAboutPage} className="mt-6 space-y-5">
            <div>
              <label htmlFor="about-title" className="mb-2 block text-sm font-medium text-slate-700">Heading</label>
              <input
                id="about-title"
                name="title"
                required
                maxLength={160}
                defaultValue={about?.title || defaultAboutTitle}
                className="w-full rounded-xl border border-slate-300 px-4 py-3"
              />
            </div>
            <div>
              <label htmlFor="about-body" className="mb-2 block text-sm font-medium text-slate-700">Page content (Markdown supported)</label>
              <textarea
                id="about-body"
                name="body"
                required
                maxLength={30000}
                rows={7}
                defaultValue={about?.body || defaultAboutBody}
                className="w-full rounded-xl border border-slate-300 px-4 py-3"
              />
            </div>
            <div className="grid gap-5 md:grid-cols-2">
              <div>
                <label htmlFor="about-seo-title" className="mb-2 block text-sm font-medium text-slate-700">SEO title</label>
                <input
                  id="about-seo-title"
                  name="seo_title"
                  maxLength={120}
                  defaultValue={about?.seo_title || ""}
                  className="w-full rounded-xl border border-slate-300 px-4 py-3"
                />
              </div>
              <div>
                <label htmlFor="about-seo-description" className="mb-2 block text-sm font-medium text-slate-700">SEO description</label>
                <input
                  id="about-seo-description"
                  name="seo_description"
                  maxLength={320}
                  defaultValue={about?.seo_description || ""}
                  className="w-full rounded-xl border border-slate-300 px-4 py-3"
                />
              </div>
            </div>
            <button className="rounded-full bg-slate-900 px-5 py-3 text-sm font-semibold text-white hover:bg-slate-800">
              Save About page
            </button>
          </form>
        </section>

        <section className="mt-10 grid gap-8 lg:grid-cols-2">
          <div className="rounded-3xl border border-slate-200 bg-white p-6 shadow-sm sm:p-8">
            <h2 className="text-2xl font-bold text-slate-900">Create a blog post</h2>
            <p className="mt-2 text-sm text-slate-600">
              Write in Markdown. Save as a draft or publish it immediately.
            </p>
            <form action={createBlogPost} className="mt-6 space-y-4">
              <div>
                <label htmlFor="new-post-title" className="mb-2 block text-sm font-medium text-slate-700">Title</label>
                <input id="new-post-title" name="title" required maxLength={160} className="w-full rounded-xl border border-slate-300 px-4 py-3" />
              </div>
              <div>
                <label htmlFor="new-post-slug" className="mb-2 block text-sm font-medium text-slate-700">URL slug (optional; made from title if blank)</label>
                <input id="new-post-slug" name="slug" maxLength={120} className="w-full rounded-xl border border-slate-300 px-4 py-3" />
              </div>
              <div>
                <label htmlFor="new-post-excerpt" className="mb-2 block text-sm font-medium text-slate-700">Short summary</label>
                <textarea id="new-post-excerpt" name="excerpt" required maxLength={500} rows={3} className="w-full rounded-xl border border-slate-300 px-4 py-3" />
              </div>
              <div>
                <label htmlFor="new-post-body" className="mb-2 block text-sm font-medium text-slate-700">Post content (Markdown supported)</label>
                <textarea id="new-post-body" name="body" required maxLength={100000} rows={8} className="w-full rounded-xl border border-slate-300 px-4 py-3" />
              </div>
              <div className="grid gap-4 sm:grid-cols-2">
                <div>
                  <label htmlFor="new-post-seo-title" className="mb-2 block text-sm font-medium text-slate-700">SEO title (optional)</label>
                  <input id="new-post-seo-title" name="seo_title" maxLength={120} className="w-full rounded-xl border border-slate-300 px-4 py-3" />
                </div>
                <div>
                  <label htmlFor="new-post-seo-description" className="mb-2 block text-sm font-medium text-slate-700">SEO description (optional)</label>
                  <input id="new-post-seo-description" name="seo_description" maxLength={320} className="w-full rounded-xl border border-slate-300 px-4 py-3" />
                </div>
              </div>
              <div>
                <label htmlFor="new-post-status" className="mb-2 block text-sm font-medium text-slate-700">Status</label>
                <select id="new-post-status" name="status" defaultValue="draft" className="w-full rounded-xl border border-slate-300 px-4 py-3">
                  <option value="draft">Save as draft</option>
                  <option value="published">Publish now</option>
                </select>
              </div>
              <button className="rounded-full bg-slate-900 px-5 py-3 text-sm font-semibold text-white hover:bg-slate-800">
                Save blog post
              </button>
            </form>
          </div>

          <div className="rounded-3xl border border-slate-200 bg-white p-6 shadow-sm sm:p-8">
            <h2 className="text-2xl font-bold text-slate-900">Blog posts</h2>
            {posts.data.length ? (
              <ul className="mt-5 divide-y divide-slate-200">
                {posts.data.map((post) => (
                  <li key={post.id} className="flex items-center justify-between gap-4 py-4">
                    <div>
                      <Link href={`/admin/blog/${post.slug}`} className="font-semibold text-slate-900 underline">
                        {post.title}
                      </Link>
                      <p className="mt-1 text-xs text-slate-500">
                        {post.status} · updated {new Date(post.updated_at).toLocaleDateString()}
                      </p>
                    </div>
                    <Link href={`/admin/blog/${post.slug}`} className="shrink-0 text-sm font-semibold text-blue-700">
                      Edit
                    </Link>
                  </li>
                ))}
              </ul>
            ) : (
              <p className="mt-4 text-sm text-slate-600">No posts yet. Create your first one here.</p>
            )}
          </div>
        </section>

        <section className="mt-10 rounded-3xl border border-slate-200 bg-white p-6 shadow-sm sm:p-8">
          <h2 className="text-2xl font-bold text-slate-900">Tool page content and SEO</h2>
          <p className="mt-2 text-sm text-slate-600">
            Edit each tool’s listing description, search title and description, and supporting page content.
          </p>
          <ul className="mt-5 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
            {tools.map((tool) => (
              <li key={tool.slug}>
                <Link
                  href={`/admin/tools/${tool.slug}`}
                  className="block rounded-xl border border-slate-200 px-4 py-3 text-sm font-semibold text-slate-800 hover:bg-slate-50"
                >
                  {tool.name}
                </Link>
              </li>
            ))}
          </ul>
        </section>
      </main>
      <SiteFooter />
    </>
  );
}

