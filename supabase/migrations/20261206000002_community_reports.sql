-- Allow 'voice' channel in public.scans and create public.community_reports table

alter table public.scans
  drop constraint if exists scans_channel_check;

alter table public.scans
  add constraint scans_channel_check
  check (channel in ('message', 'website', 'email', 'offer', 'voice'));

create table if not exists public.community_reports (
  id uuid primary key default gen_random_uuid(),
  reporter_id uuid not null references auth.users(id) on delete cascade,
  scam_type text not null check (scam_type in ('kyc', 'upi', 'otp', 'job_fee', 'voice_call', 'phishing_link', 'other')),
  channel text not null check (channel in ('message', 'website', 'email', 'offer', 'voice')),
  indicator text not null check (char_length(indicator) between 3 and 240),
  summary text not null check (char_length(summary) between 5 and 600),
  region text default 'India' check (region is null or char_length(region) <= 80),
  created_at timestamptz not null default now()
);

create index if not exists community_reports_created_idx on public.community_reports (created_at desc);
create index if not exists community_reports_reporter_idx on public.community_reports (reporter_id);
create index if not exists community_reports_type_idx on public.community_reports (scam_type);

revoke all on public.community_reports from anon, public;
grant select on public.community_reports to anon, authenticated;
grant insert, delete on public.community_reports to authenticated;

alter table public.community_reports enable row level security;
alter table public.community_reports force row level security;

create policy community_reports_select_public on public.community_reports
  for select to anon, authenticated
  using (true);

create policy community_reports_insert_own on public.community_reports
  for insert to authenticated
  with check ((select auth.uid()) = reporter_id);

create policy community_reports_delete_own on public.community_reports
  for delete to authenticated
  using ((select auth.uid()) = reporter_id);
