-- ScamShield Supabase schema: profiles, scans, threat_indicators, feedback
-- Enforces Supabase Auth + Row Level Security, "don't save my scans", and pg_cron auto-deletion.

create extension if not exists pgcrypto;
create extension if not exists pg_cron;

create schema if not exists private;

-- 1. Profiles table
create table if not exists public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  display_name text,
  preferred_language text not null default 'en' check (preferred_language in ('en', 'hi', 'mr')),
  dont_save_scans boolean not null default false,
  retention_days integer not null default 30 check (retention_days in (1, 7, 30, 90)),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- 2. Scans table
create table if not exists public.scans (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  channel text not null check (channel in ('message', 'website', 'email', 'offer')),
  input_preview text not null check (char_length(input_preview) <= 2000),
  score integer not null check (score >= 0 and score <= 100),
  level text not null check (level in ('safe', 'warning', 'danger')),
  category text not null,
  explanation_summary text,
  language text not null default 'en' check (language in ('en', 'hi', 'mr')),
  signals jsonb not null default '[]'::jsonb,
  expires_at timestamptz,
  created_at timestamptz not null default now()
);

create index if not exists scans_user_created_idx on public.scans (user_id, created_at desc);
create index if not exists scans_expires_at_idx on public.scans (expires_at);

-- 3. Threat indicators table
create table if not exists public.threat_indicators (
  id uuid primary key default gen_random_uuid(),
  scan_id uuid not null references public.scans(id) on delete cascade,
  user_id uuid not null references auth.users(id) on delete cascade,
  indicator_type text not null check (indicator_type in ('reason', 'url', 'signal')),
  tag text not null,
  severity text not null check (severity in ('high', 'warn', 'safe')),
  detail text not null,
  created_at timestamptz not null default now()
);

create index if not exists threat_indicators_scan_id_idx on public.threat_indicators (scan_id);
create index if not exists threat_indicators_user_id_idx on public.threat_indicators (user_id);

-- 4. Feedback table
create table if not exists public.feedback (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  scan_id uuid references public.scans(id) on delete set null,
  verdict text not null check (verdict in ('accurate', 'false_positive', 'missed_scam')),
  comment text check (comment is null or char_length(comment) <= 1000),
  created_at timestamptz not null default now()
);

create index if not exists feedback_user_id_idx on public.feedback (user_id);
create index if not exists feedback_scan_id_idx on public.feedback (scan_id);

-- Private trigger helpers (not exposed in public schema)
create or replace function private.set_updated_at()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  new.updated_at := now();
  return new;
end;
$$;

create or replace function private.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  insert into public.profiles (id, display_name)
  values (
    new.id,
    coalesce(
      nullif(trim(new.raw_user_meta_data ->> 'display_name'), ''),
      nullif(split_part(coalesce(new.email, ''), '@', 1), ''),
      'User'
    )
  )
  on conflict (id) do nothing;
  return new;
end;
$$;

create or replace function private.enforce_scan_privacy_and_ttl()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_dont_save boolean := false;
  v_retention_days integer := 30;
begin
  select p.dont_save_scans, p.retention_days
  into v_dont_save, v_retention_days
  from public.profiles p
  where p.id = new.user_id;

  if coalesce(v_dont_save, false) then
    raise exception 'Scan persistence is disabled by user privacy setting (dont_save_scans=true)'
      using errcode = '42501';
  end if;

  if new.expires_at is null then
    new.expires_at := now() + make_interval(days => coalesce(v_retention_days, 30));
  end if;

  return new;
end;
$$;

create or replace function private.purge_expired_scans()
returns integer
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_deleted integer := 0;
begin
  delete from public.scans
  where id in (
    select id
    from public.scans
    where expires_at <= now()
    limit 5000
  );
  get diagnostics v_deleted = row_count;
  return v_deleted;
end;
$$;

revoke execute on function private.set_updated_at() from public, anon, authenticated;
revoke execute on function private.handle_new_user() from public, anon, authenticated;
revoke execute on function private.enforce_scan_privacy_and_ttl() from public, anon, authenticated;
revoke execute on function private.purge_expired_scans() from public, anon, authenticated;

drop trigger if exists profiles_set_updated_at on public.profiles;
create trigger profiles_set_updated_at
  before update on public.profiles
  for each row execute function private.set_updated_at();

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function private.handle_new_user();

drop trigger if exists scans_enforce_privacy_and_ttl on public.scans;
create trigger scans_enforce_privacy_and_ttl
  before insert on public.scans
  for each row execute function private.enforce_scan_privacy_and_ttl();

-- Explicit privileges (authenticated only; anon has zero table access)
revoke all on public.profiles from anon, public;
revoke all on public.scans from anon, public;
revoke all on public.threat_indicators from anon, public;
revoke all on public.feedback from anon, public;

grant select, insert, update on public.profiles to authenticated;
grant select, insert, delete on public.scans to authenticated;
grant select, insert, delete on public.threat_indicators to authenticated;
grant select, insert, update, delete on public.feedback to authenticated;

-- Enable & force Row Level Security on all 4 tables
alter table public.profiles enable row level security;
alter table public.profiles force row level security;

alter table public.scans enable row level security;
alter table public.scans force row level security;

alter table public.threat_indicators enable row level security;
alter table public.threat_indicators force row level security;

alter table public.feedback enable row level security;
alter table public.feedback force row level security;

-- Profiles policies
create policy profiles_select_own on public.profiles
  for select to authenticated
  using ((select auth.uid()) = id);

create policy profiles_insert_own on public.profiles
  for insert to authenticated
  with check ((select auth.uid()) = id);

create policy profiles_update_own on public.profiles
  for update to authenticated
  using ((select auth.uid()) = id)
  with check ((select auth.uid()) = id);

-- Scans policies
create policy scans_select_own on public.scans
  for select to authenticated
  using ((select auth.uid()) = user_id);

create policy scans_insert_own on public.scans
  for insert to authenticated
  with check ((select auth.uid()) = user_id);

create policy scans_delete_own on public.scans
  for delete to authenticated
  using ((select auth.uid()) = user_id);

-- Threat indicators policies
create policy threat_indicators_select_own on public.threat_indicators
  for select to authenticated
  using ((select auth.uid()) = user_id);

create policy threat_indicators_insert_own on public.threat_indicators
  for insert to authenticated
  with check (
    (select auth.uid()) = user_id
    and exists (
      select 1 from public.scans s
      where s.id = scan_id and s.user_id = (select auth.uid())
    )
  );

create policy threat_indicators_delete_own on public.threat_indicators
  for delete to authenticated
  using ((select auth.uid()) = user_id);

-- Feedback policies
create policy feedback_select_own on public.feedback
  for select to authenticated
  using ((select auth.uid()) = user_id);

create policy feedback_insert_own on public.feedback
  for insert to authenticated
  with check (
    (select auth.uid()) = user_id
    and (
      scan_id is null
      or exists (
        select 1 from public.scans s
        where s.id = scan_id and s.user_id = (select auth.uid())
      )
    )
  );

create policy feedback_update_own on public.feedback
  for update to authenticated
  using ((select auth.uid()) = user_id)
  with check (
    (select auth.uid()) = user_id
    and (
      scan_id is null
      or exists (
        select 1 from public.scans s
        where s.id = scan_id and s.user_id = (select auth.uid())
      )
    )
  );

create policy feedback_delete_own on public.feedback
  for delete to authenticated
  using ((select auth.uid()) = user_id);

-- Automatic deletion job via pg_cron (runs hourly)
select cron.schedule(
  'purge-expired-scans',
  '0 * * * *',
  $$ select private.purge_expired_scans(); $$
);
