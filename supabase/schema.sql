-- ════════════════════════════════════════════════════════════════
--  FosholShetu — Supabase schema
--  Run this ONCE in Supabase » SQL Editor » New query » Run.
--  Each collection is a generic document table: id + created_at + data(jsonb).
--  The app reads/writes these through lib/store.js; demo data is seeded
--  automatically by the app on first load (no seed rows needed here).
-- ════════════════════════════════════════════════════════════════

-- ── Tables ──
create table if not exists public.users         ( id text primary key, created_at bigint, data jsonb not null default '{}' );
create table if not exists public.vehicles      ( id text primary key, created_at bigint, data jsonb not null default '{}' );
create table if not exists public.batches       ( id text primary key, created_at bigint, data jsonb not null default '{}' );
create table if not exists public.trips         ( id text primary key, created_at bigint, data jsonb not null default '{}' );
create table if not exists public.return_offers ( id text primary key, created_at bigint, data jsonb not null default '{}' );
create table if not exists public.messages      ( id text primary key, created_at bigint, data jsonb not null default '{}' );

-- ── Unique phone & NID (enforced at the database, across all devices) ──
create unique index if not exists users_phone_uniq on public.users ((data->>'phone'));
create unique index if not exists users_nid_uniq   on public.users ((data->>'nid'))
  where (data->>'nid') is not null and (data->>'nid') <> '';

-- Helpful lookup indexes
create index if not exists trips_status_idx   on public.trips   ((data->>'status'));
create index if not exists vehicles_type_idx  on public.vehicles ((data->>'type'));
create index if not exists messages_trip_idx  on public.messages ((data->>'tripId'));

-- ── Full old-row on delete, so Realtime DELETE events carry the id ──
alter table public.users         replica identity full;
alter table public.vehicles      replica identity full;
alter table public.batches       replica identity full;
alter table public.trips         replica identity full;
alter table public.return_offers replica identity full;
alter table public.messages      replica identity full;

-- ── Grants ──
-- New Supabase projects do NOT auto-grant table privileges to the anon /
-- authenticated roles, so RLS policies alone are not enough. Grant them here.
grant usage on schema public to anon, authenticated;
grant select, insert, update, delete on all tables in schema public to anon, authenticated;
alter default privileges in schema public
  grant select, insert, update, delete on tables to anon, authenticated;

-- ── Row Level Security ──
-- This is a public demo with no Supabase Auth; the anon (public) key is
-- allowed to read and write every table. Tighten these policies before a
-- real production launch (e.g. move auth to Supabase Auth and scope rows).
do $$
declare t text;
begin
  foreach t in array array['users','vehicles','batches','trips','return_offers','messages']
  loop
    execute format('alter table public.%I enable row level security;', t);
    execute format('drop policy if exists "public_all" on public.%I;', t);
    execute format(
      'create policy "public_all" on public.%I for all to anon, authenticated using (true) with check (true);',
      t
    );
  end loop;
end $$;

-- ── Realtime: broadcast changes on every table ──
do $$
declare t text;
begin
  foreach t in array array['users','vehicles','batches','trips','return_offers','messages']
  loop
    begin
      execute format('alter publication supabase_realtime add table public.%I;', t);
    exception when duplicate_object then
      null; -- already in the publication
    end;
  end loop;
end $$;
