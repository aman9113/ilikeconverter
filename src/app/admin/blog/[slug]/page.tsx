import Link from "next/link";
import { notFound } from "next/navigation";
import { updateBlogPost } from "@/app/admin/actions";
import { SiteFooter } from "@/components/site-footer";
import { SiteHeader } from "@/components/site-header";
import { requireCmsAdmin } from "@/lib/cms-auth";

export const instant = false;

export default async function EditBlogPostPage({
  params,
  searchParams,
}: PageProps<"/admin/blog/[slug]">) {
  const [{ slug }, query] = await Promise.all([params, searchParams]);
  const { supabase } = await requireCmsAdmin();
  const { data: post, error } = await supabase
    .from("blog_posts")
    .select("id, slug, title, excerpt, body, seo_title, seo_description, status")
    .eq("slug", slug)
    .maybeSingle();

  if (error) throw new Error(`Failed to load blog post: ${error.message}`);
  if (!post) notFound();

  return (
    <>
      <SiteHeader />
      <main className="mx-auto w-full max-w-4xl flex-1 px-4 py-12 sm:px-6 lg:px-8">
        <Link href="/admin" className="text-sm font-semibold text-blue-700 underline">
          Back to admin
        </Link>
        <h1 className="mt-4 text-3xl font-black text-slate-900">Edit blog post</h1>
        {query.saved && (
          <p className="mt-5 rounded-xl bg-emerald-50 p-3 text-sm text-emerald-800">
            Changes saved.
          </p>
        )}
        <form action={updateBlogPost} className="mt-8 space-y-5 rounded-3xl border border-slate-200 bg-white p-6 shadow-sm sm:p-8">
          <input type="hidden" name="id" value={post.id} />
          <div>
            <label htmlFor="edit-post-title" className="mb-2 block text-sm font-medium text-slate-700">Title</label>
            <input id="edit-post-title" name="title" required maxLength={160} defaultValue={post.title} className="w-full rounded-xl border border-slate-300 px-4 py-3" />
          </div>
          <div>
            <label htmlFor="edit-post-slug" className="mb-2 block text-sm font-medium text-slate-700">URL slug</label>
            <input id="edit-post-slug" name="slug" required maxLength={120} defaultValue={post.slug} className="w-full rounded-xl border border-slate-300 px-4 py-3" />
          </div>
          <div>
            <label htmlFor="edit-post-excerpt" className="mb-2 block text-sm font-medium text-slate-700">Short summary</label>
            <textarea id="edit-post-excerpt" name="excerpt" required maxLength={500} rows={3} defaultValue={post.excerpt} className="w-full rounded-xl border border-slate-300 px-4 py-3" />
          </div>
          <div>
            <label htmlFor="edit-post-body" className="mb-2 block text-sm font-medium text-slate-700">Post content (Markdown supported)</label>
            <textarea id="edit-post-body" name="body" required maxLength={100000} rows={16} defaultValue={post.body} className="w-full rounded-xl border border-slate-300 px-4 py-3" />
          </div>
          <div className="grid gap-5 md:grid-cols-2">
            <div>
              <label htmlFor="edit-post-seo-title" className="mb-2 block text-sm font-medium text-slate-700">SEO title (optional)</label>
              <input id="edit-post-seo-title" name="seo_title" maxLength={120} defaultValue={post.seo_title || ""} className="w-full rounded-xl border border-slate-300 px-4 py-3" />
            </div>
            <div>
              <label htmlFor="edit-post-seo-description" className="mb-2 block text-sm font-medium text-slate-700">SEO description (optional)</label>
              <input id="edit-post-seo-description" name="seo_description" maxLength={320} defaultValue={post.seo_description || ""} className="w-full rounded-xl border border-slate-300 px-4 py-3" />
            </div>
          </div>
          <div>
            <label htmlFor="edit-post-status" className="mb-2 block text-sm font-medium text-slate-700">Status</label>
            <select id="edit-post-status" name="status" defaultValue={post.status} className="w-full rounded-xl border border-slate-300 px-4 py-3">
              <option value="draft">Draft</option>
              <option value="published">Published</option>
            </select>
          </div>
          <button className="rounded-full bg-slate-900 px-5 py-3 text-sm font-semibold text-white hover:bg-slate-800">
            Save changes
          </button>
        </form>
      </main>
      <SiteFooter />
    </>
  );
}
