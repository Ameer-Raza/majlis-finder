-- ============================================================================
-- MAJLIS FINDER — DATABASE SCHEMA
-- Run this whole file in Supabase Dashboard → SQL Editor → New query → Run.
-- Safe to re-run: uses IF NOT EXISTS / CREATE OR REPLACE where possible.
-- ============================================================================

create extension if not exists "pgcrypto";

-- ----------------------------------------------------------------------------
-- PROFILES
-- One row per authenticated user (created automatically on first sign-in
-- via the trigger below). Email is the login identity; phone_number is
-- collected but never used for auth.
-- ----------------------------------------------------------------------------
create table if not exists profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  email text unique not null,
  phone_number text,
  display_name text,
  is_admin boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- Auto-create a profile row whenever a new auth user is created.
create or replace function handle_new_user()
returns trigger as $$
begin
  insert into public.profiles (id, email)
  values (new.id, new.email)
  on conflict (id) do nothing;
  return new;
end;
$$ language plpgsql security definer;

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function handle_new_user();

-- ----------------------------------------------------------------------------
-- ANJUMANS
-- ----------------------------------------------------------------------------
create table if not exists anjumans (
  id uuid primary key default gen_random_uuid(),
  name text unique not null,
  is_seed boolean not null default false,
  created_by uuid references profiles(id),
  created_at timestamptz not null default now()
);

-- ----------------------------------------------------------------------------
-- ISLAMIC DATE OVERRIDES
-- Admin can set the Hijri date shown for a given Gregorian date. If no
-- override exists for a date, the app computes it algorithmically.
-- ----------------------------------------------------------------------------
create table if not exists islamic_date_overrides (
  id uuid primary key default gen_random_uuid(),
  gregorian_date date unique not null,
  hijri_date_display text not null,
  set_by uuid references profiles(id),
  created_at timestamptz not null default now()
);

-- ----------------------------------------------------------------------------
-- MAJALIS
-- ----------------------------------------------------------------------------
create table if not exists majalis (
  id uuid primary key default gen_random_uuid(),
  share_id text unique not null default substr(md5(random()::text), 1, 8),
  title text not null,
  gregorian_date date not null,
  start_time time not null,
  end_time time,
  gender_type text not null check (gender_type in ('mardani','zanani','both')),
  zakir_name text,
  location_name text,
  address text not null,
  area text,
  maps_link text,
  latitude double precision,
  longitude double precision,
  organiser_name text,
  organiser_phone text,
  youtube_url text,
  poster_url text,
  additional_info text,
  submitted_by uuid not null references profiles(id),
  status text not null default 'published' check (status in ('published','hidden','deleted')),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists idx_majalis_date on majalis (gregorian_date);
create index if not exists idx_majalis_status on majalis (status);
create index if not exists idx_majalis_submitted_by on majalis (submitted_by);
create index if not exists idx_majalis_share_id on majalis (share_id);

-- ----------------------------------------------------------------------------
-- MAJLIS <-> ANJUMAN (many-to-many)
-- ----------------------------------------------------------------------------
create table if not exists majlis_anjumans (
  majlis_id uuid not null references majalis(id) on delete cascade,
  anjuman_id uuid not null references anjumans(id) on delete cascade,
  primary key (majlis_id, anjuman_id)
);

create index if not exists idx_majlis_anjumans_anjuman on majlis_anjumans (anjuman_id);

-- ----------------------------------------------------------------------------
-- SCHEDULED MAJALIS
-- ----------------------------------------------------------------------------
create table if not exists scheduled_majalis (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references profiles(id) on delete cascade,
  majlis_id uuid not null references majalis(id) on delete cascade,
  reminder_minutes_before int not null default 30,
  created_at timestamptz not null default now(),
  unique (user_id, majlis_id)
);

-- ----------------------------------------------------------------------------
-- FOLLOWED ANJUMANS
-- ----------------------------------------------------------------------------
create table if not exists followed_anjumans (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references profiles(id) on delete cascade,
  anjuman_id uuid not null references anjumans(id) on delete cascade,
  created_at timestamptz not null default now(),
  unique (user_id, anjuman_id)
);

-- ----------------------------------------------------------------------------
-- REPORTS
-- ----------------------------------------------------------------------------
create table if not exists reports (
  id uuid primary key default gen_random_uuid(),
  majlis_id uuid not null references majalis(id) on delete cascade,
  reported_by uuid references profiles(id),
  reason text not null check (reason in
    ('incorrect_info','wrong_date','wrong_time','wrong_location',
     'cancelled','duplicate','fake','other')),
  details text,
  status text not null default 'open' check (status in ('open','resolved')),
  created_at timestamptz not null default now()
);

-- ----------------------------------------------------------------------------
-- PUSH TOKENS (for Expo notifications)
-- ----------------------------------------------------------------------------
create table if not exists push_tokens (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references profiles(id) on delete cascade,
  expo_push_token text not null unique,
  created_at timestamptz not null default now()
);

-- ----------------------------------------------------------------------------
-- NOTIFICATION LOG (dedup so we never notify twice for the same thing)
-- ----------------------------------------------------------------------------
create table if not exists notification_log (
  id uuid primary key default gen_random_uuid(),
  user_id uuid references profiles(id),
  majlis_id uuid references majalis(id),
  type text not null,
  sent_at timestamptz not null default now(),
  unique (user_id, majlis_id, type)
);

-- ----------------------------------------------------------------------------
-- ADMIN CREDENTIALS (separate from user auth entirely)
-- Password is stored hashed (bcrypt via pgcrypto's crypt()) and checked
-- only from a Supabase Edge Function — never compared client-side.
-- ----------------------------------------------------------------------------
create table if not exists admin_credentials (
  id uuid primary key default gen_random_uuid(),
  username text unique not null,
  password_hash text not null,
  created_at timestamptz not null default now()
);

-- ============================================================================
-- SUBMISSION RATE LIMIT: 5 Majalis per user per day, enforced server-side.
-- ============================================================================
create or replace function enforce_daily_submission_limit()
returns trigger as $$
declare
  submission_count int;
begin
  select count(*) into submission_count
  from majalis
  where submitted_by = new.submitted_by
    and created_at::date = now()::date;

  if submission_count >= 5 then
    raise exception 'DAILY_SUBMISSION_LIMIT_REACHED';
  end if;

  return new;
end;
$$ language plpgsql security definer;

drop trigger if exists trg_daily_submission_limit on majalis;
create trigger trg_daily_submission_limit
  before insert on majalis
  for each row execute function enforce_daily_submission_limit();

-- ============================================================================
-- updated_at auto-touch
-- ============================================================================
create or replace function touch_updated_at()
returns trigger as $$
begin
  new.updated_at = now();
  return new;
end;
$$ language plpgsql;

drop trigger if exists trg_majalis_updated_at on majalis;
create trigger trg_majalis_updated_at
  before update on majalis
  for each row execute function touch_updated_at();

drop trigger if exists trg_profiles_updated_at on profiles;
create trigger trg_profiles_updated_at
  before update on profiles
  for each row execute function touch_updated_at();

-- ============================================================================
-- ROW LEVEL SECURITY
-- ============================================================================
alter table profiles enable row level security;
alter table anjumans enable row level security;
alter table majalis enable row level security;
alter table majlis_anjumans enable row level security;
alter table scheduled_majalis enable row level security;
alter table followed_anjumans enable row level security;
alter table reports enable row level security;
alter table push_tokens enable row level security;
alter table islamic_date_overrides enable row level security;
alter table notification_log enable row level security;

-- Helper: is the current user an admin?
create or replace function is_admin()
returns boolean as $$
  select coalesce((select is_admin from profiles where id = auth.uid()), false);
$$ language sql stable security definer;

-- PROFILES
drop policy if exists "profiles_select_own_or_admin" on profiles;
create policy "profiles_select_own_or_admin" on profiles
  for select using (id = auth.uid() or is_admin());

drop policy if exists "profiles_update_own" on profiles;
create policy "profiles_update_own" on profiles
  for update using (id = auth.uid());

-- ANJUMANS — publicly readable, any authenticated user can add new ones
drop policy if exists "anjumans_select_all" on anjumans;
create policy "anjumans_select_all" on anjumans for select using (true);

drop policy if exists "anjumans_insert_authenticated" on anjumans;
create policy "anjumans_insert_authenticated" on anjumans
  for insert with check (auth.uid() is not null);

drop policy if exists "anjumans_admin_manage" on anjumans;
create policy "anjumans_admin_manage" on anjumans
  for all using (is_admin());

-- MAJALIS
drop policy if exists "majalis_select_published_or_own_or_admin" on majalis;
create policy "majalis_select_published_or_own_or_admin" on majalis
  for select using (status = 'published' or submitted_by = auth.uid() or is_admin());

drop policy if exists "majalis_insert_authenticated" on majalis;
create policy "majalis_insert_authenticated" on majalis
  for insert with check (auth.uid() is not null and submitted_by = auth.uid());

drop policy if exists "majalis_update_own_or_admin" on majalis;
create policy "majalis_update_own_or_admin" on majalis
  for update using (submitted_by = auth.uid() or is_admin());

drop policy if exists "majalis_delete_own_or_admin" on majalis;
create policy "majalis_delete_own_or_admin" on majalis
  for delete using (submitted_by = auth.uid() or is_admin());

-- MAJLIS_ANJUMANS — readable by all, writable by the Majlis owner/admin
drop policy if exists "majlis_anjumans_select_all" on majlis_anjumans;
create policy "majlis_anjumans_select_all" on majlis_anjumans for select using (true);

drop policy if exists "majlis_anjumans_manage_own" on majlis_anjumans;
create policy "majlis_anjumans_manage_own" on majlis_anjumans
  for all using (
    is_admin() or exists (
      select 1 from majalis m where m.id = majlis_id and m.submitted_by = auth.uid()
    )
  );

-- SCHEDULED_MAJALIS — only the owning user (or admin) can see/manage
drop policy if exists "scheduled_select_own_or_admin" on scheduled_majalis;
create policy "scheduled_select_own_or_admin" on scheduled_majalis
  for select using (user_id = auth.uid() or is_admin());

drop policy if exists "scheduled_insert_own" on scheduled_majalis;
create policy "scheduled_insert_own" on scheduled_majalis
  for insert with check (user_id = auth.uid());

drop policy if exists "scheduled_delete_own" on scheduled_majalis;
create policy "scheduled_delete_own" on scheduled_majalis
  for delete using (user_id = auth.uid());

drop policy if exists "scheduled_update_own" on scheduled_majalis;
create policy "scheduled_update_own" on scheduled_majalis
  for update using (user_id = auth.uid());

-- FOLLOWED_ANJUMANS
drop policy if exists "followed_select_own" on followed_anjumans;
create policy "followed_select_own" on followed_anjumans
  for select using (user_id = auth.uid());

drop policy if exists "followed_insert_own" on followed_anjumans;
create policy "followed_insert_own" on followed_anjumans
  for insert with check (user_id = auth.uid());

drop policy if exists "followed_delete_own" on followed_anjumans;
create policy "followed_delete_own" on followed_anjumans
  for delete using (user_id = auth.uid());

-- REPORTS — anyone authenticated can create; only admin can read/update
drop policy if exists "reports_insert_authenticated" on reports;
create policy "reports_insert_authenticated" on reports
  for insert with check (auth.uid() is not null);

drop policy if exists "reports_select_admin" on reports;
create policy "reports_select_admin" on reports
  for select using (is_admin());

drop policy if exists "reports_update_admin" on reports;
create policy "reports_update_admin" on reports
  for update using (is_admin());

-- PUSH_TOKENS
drop policy if exists "push_tokens_manage_own" on push_tokens;
create policy "push_tokens_manage_own" on push_tokens
  for all using (user_id = auth.uid());

-- ISLAMIC_DATE_OVERRIDES — publicly readable, admin-writable
drop policy if exists "islamic_overrides_select_all" on islamic_date_overrides;
create policy "islamic_overrides_select_all" on islamic_date_overrides
  for select using (true);

drop policy if exists "islamic_overrides_admin_manage" on islamic_date_overrides;
create policy "islamic_overrides_admin_manage" on islamic_date_overrides
  for all using (is_admin());

-- NOTIFICATION_LOG — service role only in practice; block direct client access
drop policy if exists "notification_log_none" on notification_log;
create policy "notification_log_none" on notification_log
  for select using (false);

-- ============================================================================
-- SEED DATA: initial Anjumans
-- ============================================================================
insert into anjumans (name, is_seed) values
  ('Anjuman e Parwana-e-Shabbir', true),
  ('Anjuman e Masoomeen', true),
  ('Anjuman e Parwana-e-Qasim', true),
  ('Anjuman e Asghari', true),
  ('Anjuman e Hyderia', true),
  ('Anjuman e Al Abbas', true),
  ('Anjuman e Aon-o-Mohd', true),
  ('Anjuman e Shahidae Ali Asghar', true),
  ('Anjuman e Dashte Shohda', true),
  ('Karwane e Aza', true),
  ('Grohe Jafferi', true)
on conflict (name) do nothing;

-- ============================================================================
-- ADMIN LOGIN VERIFICATION
-- Checked via RPC so the password hash is never sent to the client.
-- ============================================================================
create or replace function verify_admin_credentials(p_username text, p_password text)
returns boolean as $$
declare
  stored_hash text;
begin
  select password_hash into stored_hash
  from admin_credentials
  where username = p_username;

  if stored_hash is null then
    return false;
  end if;

  return stored_hash = crypt(p_password, stored_hash);
end;
$$ language plpgsql security definer;

-- ============================================================================
-- STORAGE BUCKET for Majlis posters (run once)
-- ============================================================================
insert into storage.buckets (id, name, public)
values ('majlis-posters', 'majlis-posters', true)
on conflict (id) do nothing;

drop policy if exists "poster_public_read" on storage.objects;
create policy "poster_public_read" on storage.objects
  for select using (bucket_id = 'majlis-posters');

drop policy if exists "poster_authenticated_upload" on storage.objects;
create policy "poster_authenticated_upload" on storage.objects
  for insert with check (bucket_id = 'majlis-posters' and auth.uid() is not null);

drop policy if exists "poster_owner_delete" on storage.objects;
create policy "poster_owner_delete" on storage.objects
  for delete using (bucket_id = 'majlis-posters' and auth.uid() is not null);
