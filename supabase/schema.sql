-- Signnlo database (Supabase free plan). Paste into Supabase > SQL Editor > New query > Run.
-- Stores only accounts and what customers chose to save. No company database.

create table if not exists profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  email text not null default '',
  name text not null default '',
  plan text check (plan in ('starter','pro','studio')),
  interval text check (interval in ('month','year')),
  status text not null default 'none' check (status in ('none','pending','active','canceled','past_due')),
  paid_until timestamptz,
  mollie_customer_id text unique,
  mollie_subscription_id text,
  billing_state text,
  billing_zip text,
  confirmed_18 boolean not null default false,
  own_gemini_key text,
  logo_url text,
  won_total numeric not null default 0,
  created_at timestamptz not null default now()
);

create table if not exists playbooks (
  user_id uuid primary key references profiles(id) on delete cascade,
  data jsonb not null,
  updated_at timestamptz not null default now()
);

create table if not exists scouts (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references profiles(id) on delete cascade,
  name text not null,
  brief text not null,
  last_run_at timestamptz,
  last_count int,
  created_at timestamptz not null default now()
);
create index if not exists scouts_user on scouts(user_id);

create table if not exists leads (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references profiles(id) on delete cascade,
  name text not null,
  website text,
  city text,
  type text,
  status text not null default 'saved' check (status in ('saved','contacted','meeting','won','lost')),
  notes text not null default '',
  value numeric,
  score int,
  why text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index if not exists leads_user on leads(user_id);

create table if not exists checks (
  id text primary key,
  user_id uuid not null references profiles(id) on delete cascade,
  business text not null,
  website text not null,
  notes jsonb not null default '[]',
  screenshot text,
  tested_at timestamptz not null default now(),
  agency_name text not null default '',
  agency_person text not null default '',
  agency_line text not null default '',
  agency_email text not null default '',
  opens int not null default 0,
  last_opened_at timestamptz,
  created_at timestamptz not null default now(),
  expires_at timestamptz not null default now() + interval '30 days'
);
create index if not exists checks_user on checks(user_id);

create table if not exists do_not_contact (
  user_id uuid not null references profiles(id) on delete cascade,
  value text not null,
  created_at timestamptz not null default now(),
  primary key (user_id, value)
);

create table if not exists usage (
  user_id uuid not null references profiles(id) on delete cascade,
  day date not null,
  searches int not null default 0,
  drafts int not null default 0,
  primary key (user_id, day)
);

-- Only the server (service key) reads and writes. Row level security on, no public policies.
alter table profiles enable row level security;
alter table playbooks enable row level security;
alter table scouts enable row level security;
alter table leads enable row level security;
alter table checks enable row level security;
alter table do_not_contact enable row level security;
alter table usage enable row level security;

create or replace function add_usage(uid uuid, d date, field text)
returns table (searches int, drafts int) language plpgsql security definer set search_path = public as $$
begin
  insert into usage as u (user_id, day, searches, drafts)
  values (uid, d, case when field = 'searches' then 1 else 0 end, case when field = 'drafts' then 1 else 0 end)
  on conflict (user_id, day) do update set
    searches = u.searches + case when field = 'searches' then 1 else 0 end,
    drafts = u.drafts + case when field = 'drafts' then 1 else 0 end;
  return query select u.searches, u.drafts from usage u where u.user_id = uid and u.day = d;
end $$;

create or replace function record_check_open(check_id text)
returns void language sql security definer set search_path = public as $$
  update checks set opens = opens + 1, last_opened_at = now() where id = check_id;
$$;

revoke execute on function add_usage(uuid, date, text) from anon, authenticated;
revoke execute on function record_check_open(text) from anon, authenticated;

-- Newer Supabase projects don't give the server's secret key access to new tables on their own.
-- Only the server gets access; browsers (anon, authenticated) get none.
grant usage on schema public to service_role;
grant select, insert, update, delete on profiles, playbooks, scouts, leads, checks, do_not_contact, usage to service_role;
grant execute on function add_usage(uuid, date, text) to service_role;
grant execute on function record_check_open(text) to service_role;
