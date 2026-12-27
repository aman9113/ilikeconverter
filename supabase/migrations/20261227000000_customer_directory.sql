begin;
create schema if not exists ilike_private;
revoke all on schema ilike_private from public, anon;
grant usage on schema ilike_private to authenticated;
create or replace function ilike_private.list_customer_accounts(page_number integer default 1)
returns table (id uuid, full_name text, email text, registered timestamptz, verified boolean, last_login timestamptz)
language sql stable security definer set search_path = ''
as $$
  select u.id, left(coalesce(u.raw_user_meta_data->>'full_name',''),100),
         u.email::text, u.created_at, u.email_confirmed_at is not null, u.last_sign_in_at
  from auth.users as u
  where (select public.is_cms_admin())
    and u.deleted_at is null and u.email is not null
    and not exists (select 1 from public.cms_admins as a where a.user_id = u.id)
  order by u.created_at desc, u.id
  limit 26 offset (greatest(page_number,1)::bigint - 1) * 25;
$$;
revoke all on function ilike_private.list_customer_accounts(integer) from public, anon;
grant execute on function ilike_private.list_customer_accounts(integer) to authenticated;

create or replace function public.list_customer_accounts(page_number integer default 1)
returns table (id uuid, full_name text, email text, registered timestamptz, verified boolean, last_login timestamptz)
language sql stable security invoker set search_path = ''
as $$
  select * from ilike_private.list_customer_accounts(page_number);
$$;
revoke all on function public.list_customer_accounts(integer) from public, anon;
grant execute on function public.list_customer_accounts(integer) to authenticated;
commit;

