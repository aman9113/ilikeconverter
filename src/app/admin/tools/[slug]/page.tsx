import Link from "next/link";
import { notFound } from "next/navigation";
import { updateToolContent } from "@/app/admin/actions";
import { SiteFooter } from "@/components/site-footer";
import { SiteHeader } from "@/components/site-header";
import { requireCmsAdmin } from "@/lib/cms-auth";
import { getToolContent } from "@/lib/cms";
import { tools } from "@/data/tools";

export const instant = false;

export default async function EditToolContentPage({
  params,
  searchParams,
}: PageProps<"/admin/tools/[slug]">) {
  const [{ slug }, query] = await Promise.all([params, searchParams]);
  const tool = tools.find((item) => item.slug === slug);
  if (!tool) notFound();

  await requireCmsAdmin();
  const content = await getToolContent(slug);

  return (
    <>
      <SiteHeader />
      <main className="mx-auto w-full max-w-4xl flex-1 px-4 py-12 sm:px-6 lg:px-8">
        <Link href="/admin" className="text-sm font-semibold text-blue-700 underline">
          Back to admin
        </Link>
        <h1 className="mt-4 text-3xl font-black text-slate-900">{tool.name}: content and SEO</h1>
        <p className="mt-2 text-sm text-slate-600">
          Leave a field blank to keep the site’s built-in value. Saving publishes changes immediately.
        </p>
        {query.saved && (
          <p className="mt-5 rounded-xl bg-emerald-50 p-3 text-sm text-emerald-800">
            Changes saved.
          </p>
        )}
        <form action={updateToolContent} className="mt-8 space-y-5 rounded-3xl border border-slate-200 bg-white p-6 shadow-sm sm:p-8">
          <input type="hidden" name="slug" value={slug} />
          <div>
            <label htmlFor="tool-card-description" className="mb-2 block text-sm font-medium text-slate-700">Listing and page description</label>
            <textarea id="tool-card-description" name="card_description" maxLength={500} rows={3} defaultValue={content?.card_description || ""} className="w-full rounded-xl border border-slate-300 px-4 py-3" />
          </div>
          <div className="grid gap-5 md:grid-cols-2">
            <div>
              <label htmlFor="tool-seo-title" className="mb-2 block text-sm font-medium text-slate-700">SEO title</label>
              <input id="tool-seo-title" name="seo_title" maxLength={120} defaultValue={content?.seo_title || ""} className="w-full rounded-xl border border-slate-300 px-4 py-3" />
            </div>
            <div>
              <label htmlFor="tool-seo-description" className="mb-2 block text-sm font-medium text-slate-700">SEO description</label>
              <input id="tool-seo-description" name="seo_description" maxLength={320} defaultValue={content?.seo_description || ""} className="w-full rounded-xl border border-slate-300 px-4 py-3" />
            </div>
          </div>
          <div>
            <label htmlFor="tool-content-heading" className="mb-2 block text-sm font-medium text-slate-700">Supporting content heading</label>
            <input id="tool-content-heading" name="content_heading" maxLength={160} defaultValue={content?.content_heading || ""} className="w-full rounded-xl border border-slate-300 px-4 py-3" />
          </div>
          <div>
            <label htmlFor="tool-body" className="mb-2 block text-sm font-medium text-slate-700">Supporting page content (Markdown supported)</label>
            <textarea id="tool-body" name="body" maxLength={30000} rows={12} defaultValue={content?.body || ""} className="w-full rounded-xl border border-slate-300 px-4 py-3" />
          </div>
          <button className="rounded-full bg-slate-900 px-5 py-3 text-sm font-semibold text-white hover:bg-slate-800">
            Save and publish
          </button>
        </form>
      </main>
      <SiteFooter />
    </>
  );
}
