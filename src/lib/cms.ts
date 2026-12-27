import "server-only";
import { connection } from "next/server";
import type { Metadata } from "next";
import { createClient, isSupabaseConfigured } from "@/lib/supabase/server";

export async function getAboutContent() {
  await connection();
  if (!isSupabaseConfigured()) return null;

  const supabase = await createClient();
  const { data, error } = await supabase
    .from("site_pages")
    .select("title, body, seo_title, seo_description")
    .eq("slug", "about")
    .maybeSingle();

  if (error) throw new Error(`Failed to load About page: ${error.message}`);
  return data;
}

export async function getPublishedPosts() {
  await connection();
  if (!isSupabaseConfigured()) return [];

  const supabase = await createClient();
  const { data, error } = await supabase
    .from("blog_posts")
    .select("id, slug, title, excerpt, body, seo_title, seo_description, status, created_at, updated_at, published_at")
    .eq("status", "published")
    .order("published_at", { ascending: false });

  if (error) throw new Error(`Failed to load blog posts: ${error.message}`);
  return data;
}

export async function getPublishedPost(slug: string) {
  await connection();
  if (!isSupabaseConfigured()) return null;

  const supabase = await createClient();
  const { data, error } = await supabase
    .from("blog_posts")
    .select("id, slug, title, excerpt, body, seo_title, seo_description, status, created_at, updated_at, published_at")
    .eq("slug", slug)
    .eq("status", "published")
    .maybeSingle();

  if (error) throw new Error(`Failed to load blog post: ${error.message}`);
  return data;
}

export async function getToolContent(slug: string) {
  await connection();
  if (!isSupabaseConfigured()) return null;

  const supabase = await createClient();
  const { data, error } = await supabase
    .from("tool_content")
    .select("slug, card_description, seo_title, seo_description, content_heading, body, updated_at")
    .eq("slug", slug)
    .maybeSingle();

  if (error) throw new Error(`Failed to load tool content: ${error.message}`);
  return data;
}

export async function getAllToolContent() {
  await connection();
  if (!isSupabaseConfigured()) return {};

  const supabase = await createClient();
  const { data, error } = await supabase
    .from("tool_content")
    .select("slug, card_description, seo_title, seo_description, content_heading, body, updated_at");

  if (error) throw new Error(`Failed to load tool content: ${error.message}`);
  return Object.fromEntries(data.map((item) => [item.slug, item]));
}

export async function getToolMetadata(
  slug: string,
  fallbackTitle: string,
  fallbackDescription: string,
): Promise<Metadata> {
  const content = await getToolContent(slug);
  return {
    title: content?.seo_title || fallbackTitle,
    description: content?.seo_description || fallbackDescription,
  };
}
