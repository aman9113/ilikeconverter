# Setting up the iLikeConverter CMS

The CMS stores content and admin accounts in Supabase. It does not store or
process visitors' uploaded PDF files.

## Create the Supabase project

1. Create a Supabase project.
2. In the Supabase SQL Editor, run the complete migration in
   `supabase/migrations/20261226000000_create_content_cms.sql`.
3. In Authentication settings, enable email/password sign-in and disable public
   sign-ups. Admin users should be created by you in the Supabase dashboard.
4. In Authentication → Users, create your admin user and confirm its email.
5. In the SQL Editor, grant that user CMS access by replacing the email below
   with the admin email you created:

   ```sql
   insert into public.cms_admins (user_id)
   select id from auth.users where email = lower('you@example.com')
   on conflict (user_id) do nothing;
   ```

## Connect the app

Copy `.env.example` to `.env.local` and set the Project URL and publishable key
from Supabase → Project Settings → API Keys:

```env
NEXT_PUBLIC_SUPABASE_URL=https://your-project.supabase.co
NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY=sb_publishable_your_key
```

Do not put a Supabase service-role key in the app. The publishable key is
protected by the row-level security policies in the migration. Restart the
development server after setting environment variables, then visit
`/admin/login`.

## Publishing content

- Edit About text and its SEO title/description at `/admin`.
- Create blog posts as drafts or publish them. Published posts appear at
  `/blog` and `/blog/<slug>`; draft posts are not public.
- Open a tool in the admin list to edit its directory description, SEO title
  and description, and supporting page content.
- About and tool edits are published immediately. Blog post status controls
  whether a post appears publicly.

For the VPS, set the same environment variables in the app's production
environment before building and starting Next.js. Content is read from
Supabase at request time, so normal content edits do not require a new build or
server restart. Keep the SQL migration and app code deployed together.
