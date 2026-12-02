-- =====================================================================
-- EXOR Price List - Approved (invite-only) customers
--
-- Run this whole file once in Supabase Dashboard -> SQL Editor.
-- =====================================================================

-- ---------------------------------------------------------------------
-- 1. Approved customers table
-- ---------------------------------------------------------------------
create table if not exists public.approved_customers (
    id             uuid primary key default gen_random_uuid(),
    user_id        uuid unique references auth.users (id) on delete cascade,
    username       text unique not null,
    company_name   text not null,
    contact_name   text,
    email          text,
    mobile_number  text,
    notes          text,
    is_active      boolean not null default true,
    created_by     text,
    created_at     timestamptz not null default now()
);

alter table public.approved_customers enable row level security;

-- A logged-in customer can read only their own row.
-- No insert/update/delete policies: only the server (service role key)
-- used by the /admin page can write to this table.
drop policy if exists "Customers can read own approval" on public.approved_customers;
create policy "Customers can read own approval"
    on public.approved_customers
    for select
    to authenticated
    using (user_id = auth.uid());

-- ---------------------------------------------------------------------
-- 2. Helper: is the current user an active approved customer?
-- ---------------------------------------------------------------------
create or replace function public.is_approved_customer()
returns boolean
language sql
stable
security definer
set search_path = public
as $$
    select exists (
        select 1
        from public.approved_customers
        where user_id = auth.uid()
          and is_active = true
    );
$$;

grant execute on function public.is_approved_customer() to authenticated;

-- ---------------------------------------------------------------------
-- 3. Products: only approved customers can read the price list
-- ---------------------------------------------------------------------
-- Before running, you can check your current products policies with:
--   select policyname, cmd, roles from pg_policies
--   where schemaname = 'public' and tablename = 'products';
--
-- The block below removes existing SELECT-only policies on products
-- (e.g. "allow authenticated read") and replaces them with one that
-- requires an active approved customer. INSERT/UPDATE/DELETE/ALL
-- policies are left untouched - if you have an "ALL" policy for
-- authenticated users, review it, because it would also allow reads.

alter table public.products enable row level security;

do $$
declare
    p record;
begin
    for p in
        select policyname
        from pg_policies
        where schemaname = 'public'
          and tablename = 'products'
          and cmd = 'SELECT'
    loop
        execute format('drop policy %I on public.products', p.policyname);
    end loop;
end
$$;

create policy "Approved customers can read products"
    on public.products
    for select
    to authenticated
    using (public.is_approved_customer());
