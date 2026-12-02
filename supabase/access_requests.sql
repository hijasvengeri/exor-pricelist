-- =====================================================================
-- EXOR Price List - Customer access requests
--
-- Run this whole file once in Supabase Dashboard -> SQL Editor
-- (after approved_customers.sql).
-- =====================================================================

-- Customers who submit the "Request access" form land here.
-- Their login account is created immediately but stays locked (banned)
-- until an admin approves the request on /admin.
create table if not exists public.access_requests (
    id             uuid primary key default gen_random_uuid(),
    user_id        uuid references auth.users (id) on delete set null,
    username       text not null,
    company_name   text not null,
    contact_name   text not null,
    email          text not null,
    mobile_number  text not null,
    address        text not null,
    gst_number     text,
    message        text,
    status         text not null default 'pending'
                   check (status in ('pending', 'approved', 'rejected')),
    reject_reason  text,
    reviewed_by    text,
    reviewed_at    timestamptz,
    created_at     timestamptz not null default now()
);

create index if not exists access_requests_status_idx
    on public.access_requests (status, created_at desc);

-- Only one pending request per username
create unique index if not exists access_requests_pending_username_idx
    on public.access_requests (username)
    where status = 'pending';

-- RLS on, no policies: only the server (service role key) can read/write.
alter table public.access_requests enable row level security;

-- Approved customers also keep their address / GST number
alter table public.approved_customers
    add column if not exists address text,
    add column if not exists gst_number text;
