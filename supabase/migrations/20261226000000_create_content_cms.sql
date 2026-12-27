create table public.cms_admins (
  user_id uuid primary key references auth.users (id) on delete cascade,
  created_at timestamptz not null default now()
);

alter table public.cms_admins enable row level security;

create policy "CMS admins can read their own admin record"
  on public.cms_admins for select
  to authenticated
  using (user_id = (select auth.uid()));

create function public.is_cms_admin()
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (
    select 1 from public.cms_admins
    where user_id = (select auth.uid())
  );
$$;

revoke all on function public.is_cms_admin() from public;
grant execute on function public.is_cms_admin() to authenticated;

create table public.site_pages (
  slug text primary key,
  title text not null,
  body text not null,
  seo_title text,
  seo_description text,
  updated_at timestamptz not null default now()
);

alter table public.site_pages enable row level security;

create policy "Anyone can read the published About page"
  on public.site_pages for select
  to anon, authenticated
  using (slug = 'about');

create policy "CMS admins can manage site pages"
  on public.site_pages for all
  to authenticated
  using ((select public.is_cms_admin()))
  with check ((select public.is_cms_admin()));

insert into public.site_pages (slug, title, body, seo_title, seo_description)
values (
  'about',
  'We build tools that make documents feel effortless.',
  'iLikeConverter is designed to give users a streamlined way to handle PDF files with clarity, speed, and reliability. From merging and splitting to conversion, signing, protection and AI summaries, every tool is built to be fast, simple and private.',
  'About iLikeConverter',
  'Learn about iLikeConverter and our fast, private PDF tools.'
)
on conflict (slug) do nothing;

create table public.blog_posts (
  id uuid primary key default gen_random_uuid(),
  slug text not null unique,
  title text not null,
  excerpt text not null default '',
  body text not null default '',
  seo_title text,
  seo_description text,
  status text not null default 'draft'
    check (status in ('draft', 'published')),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  published_at timestamptz
);

alter table public.blog_posts enable row level security;

create policy "Anyone can read published blog posts"
  on public.blog_posts for select
  to anon, authenticated
  using (status = 'published');

create policy "CMS admins can manage blog posts"
  on public.blog_posts for all
  to authenticated
  using ((select public.is_cms_admin()))
  with check ((select public.is_cms_admin()));

create table public.tool_content (
  slug text primary key,
  card_description text,
  seo_title text,
  seo_description text,
  content_heading text,
  body text,
  updated_at timestamptz not null default now()
);

alter table public.tool_content enable row level security;

create policy "Anyone can read tool content"
  on public.tool_content for select
  to anon, authenticated
  using (true);

create policy "CMS admins can manage tool content"
  on public.tool_content for all
  to authenticated
  using ((select public.is_cms_admin()))
  with check ((select public.is_cms_admin()));

grant select on public.site_pages, public.blog_posts, public.tool_content to anon, authenticated;
grant insert, update, delete on public.site_pages, public.blog_posts, public.tool_content to authenticated;
grant select on public.cms_admins to authenticated;
