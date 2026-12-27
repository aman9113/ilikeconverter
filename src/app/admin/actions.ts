"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { tools } from "@/data/tools";
import { requireCmsAdmin } from "@/lib/cms-auth";
import { createClient, isSupabaseConfigured } from "@/lib/supabase/server";

function readText(formData: FormData, name: string, maxLength: number) {
  const value = formData.get(name);
  if (typeof value !== "string") {
    throw new Error(`Missing form field: ${name}`);
  }
  const text = value.trim();
  if (text.length > maxLength) {
    throw new Error(`${name} must be ${maxLength} characters or fewer.`);
  }
  return text;
}

function makeSlug(value: string) {
  return value
    .toLowerCase()
    .normalize("NFKD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-|-$/g, "");
}

function readSlug(formData: FormData, title: string) {
  const rawSlug = readText(formData, "slug", 120);
  const slug = makeSlug(rawSlug || title);
  if (!slug || !/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(slug)) {
    throw new Error("Enter a valid URL slug using letters, numbers, and hyphens.");
  }
  return slug;
}

function readStatus(formData: FormData) {
  const status = formData.get("status");
  if (status !== "draft" && status !== "published") {
    throw new Error("Choose whether the post is a draft or published.");
  }
  return status;
}

function revalidateBlogPaths(...slugs: string[]) {
  revalidatePath("/blog");
  for (const slug of new Set(slugs)) {
    if (slug) revalidatePath(`/blog/${slug}`);
  }
}

export async function signInToCms(formData: FormData) {
  if (!isSupabaseConfigured()) redirect("/admin/login?setup=required");

  const email = readText(formData, "email", 320).toLowerCase();
  const password = formData.get("password");
  if (typeof password !== "string" || !password) {
    redirect("/admin/login?error=credentials");
  }

  const supabase = await createClient();
  const { data, error } = await supabase.auth.signInWithPassword({
    email,
    password,
  });
  if (error || !data.user) redirect("/admin/login?error=credentials");

  const { data: admin, error: adminError } = await supabase
    .from("cms_admins")
    .select("user_id")
    .eq("user_id", data.user.id)
    .maybeSingle();
  if (adminError) {
    throw new Error(`Failed to verify CMS admin access: ${adminError.message}`);
  }
  if (!admin) {
    const { error: signOutError } = await supabase.auth.signOut();
    if (signOutError) {
      throw new Error(`Failed to end non-admin login: ${signOutError.message}`);
    }
    redirect("/admin/login?error=not-admin");
  }

  redirect("/admin");
}

export async function signOutOfCms() {
  const { supabase } = await requireCmsAdmin();
  const { error } = await supabase.auth.signOut();
  if (error) throw new Error(`Failed to sign out: ${error.message}`);
  redirect("/admin/login");
}

export async function updateAboutPage(formData: FormData) {
  const { supabase } = await requireCmsAdmin();
  const title = readText(formData, "title", 160);
  const body = readText(formData, "body", 30000);
  if (!title || !body) throw new Error("About page title and content are required.");

  const { error } = await supabase.from("site_pages").upsert({
    slug: "about",
    title,
    body,
    seo_title: readText(formData, "seo_title", 120) || null,
    seo_description: readText(formData, "seo_description", 320) || null,
    updated_at: new Date().toISOString(),
  });
  if (error) throw new Error(`Failed to update About page: ${error.message}`);

  revalidatePath("/about");
  redirect("/admin?saved=about");
}

export async function updateToolContent(formData: FormData) {
  const { supabase } = await requireCmsAdmin();
  const slug = readText(formData, "slug", 120);
  if (!tools.some((tool) => tool.slug === slug)) {
    throw new Error("Choose a valid tool.");
  }

  const { error } = await supabase.from("tool_content").upsert({
    slug,
    card_description: readText(formData, "card_description", 500) || null,
    seo_title: readText(formData, "seo_title", 120) || null,
    seo_description: readText(formData, "seo_description", 320) || null,
    content_heading: readText(formData, "content_heading", 160) || null,
    body: readText(formData, "body", 30000) || null,
    updated_at: new Date().toISOString(),
  });
  if (error) throw new Error(`Failed to update tool content: ${error.message}`);

  revalidatePath("/tools");
  revalidatePath(`/tools/${slug}`);
  redirect("/admin?saved=tool");
}

export async function createBlogPost(formData: FormData) {
  const { supabase } = await requireCmsAdmin();
  const title = readText(formData, "title", 160);
  const excerpt = readText(formData, "excerpt", 500);
  const body = readText(formData, "body", 100000);
  if (!title || !excerpt || !body) {
    throw new Error("Title, excerpt, and post content are required.");
  }
  const slug = readSlug(formData, title);
  const status = readStatus(formData);
  const now = new Date().toISOString();

  const { error } = await supabase.from("blog_posts").insert({
    title,
    slug,
    excerpt,
    body,
    seo_title: readText(formData, "seo_title", 120) || null,
    seo_description: readText(formData, "seo_description", 320) || null,
    status,
    published_at: status === "published" ? now : null,
    updated_at: now,
  });
  if (error) throw new Error(`Failed to create blog post: ${error.message}`);

  revalidateBlogPaths(slug);
  redirect("/admin?saved=post");
}

export async function updateBlogPost(formData: FormData) {
  const { supabase } = await requireCmsAdmin();
  const id = readText(formData, "id", 64);
  const title = readText(formData, "title", 160);
  const excerpt = readText(formData, "excerpt", 500);
  const body = readText(formData, "body", 100000);
  if (!id || !title || !excerpt || !body) {
    throw new Error("Post ID, title, excerpt, and content are required.");
  }
  const slug = readSlug(formData, title);
  const status = readStatus(formData);

  const { data: previous, error: readError } = await supabase
    .from("blog_posts")
    .select("slug, published_at")
    .eq("id", id)
    .maybeSingle();
  if (readError) {
    throw new Error(`Failed to load blog post before update: ${readError.message}`);
  }
  if (!previous) throw new Error("Blog post not found.");

  const now = new Date().toISOString();
  const { error } = await supabase
    .from("blog_posts")
    .update({
      title,
      slug,
      excerpt,
      body,
      seo_title: readText(formData, "seo_title", 120) || null,
      seo_description: readText(formData, "seo_description", 320) || null,
      status,
      published_at:
        status === "published" ? previous.published_at || now : null,
      updated_at: now,
    })
    .eq("id", id);
  if (error) throw new Error(`Failed to update blog post: ${error.message}`);

  revalidateBlogPaths(previous.slug, slug);
  redirect("/admin?saved=post");
}
