create extension if not exists "pgcrypto";

create table if not exists public.submissions (
  id uuid primary key default gen_random_uuid(),
  group_id text not null,
  group_number integer not null,
  team_name text not null,
  kills integer not null,
  position integer not null check (position between 1 and 25),
  image_url text not null,
  verified boolean not null default false,
  created_at timestamptz not null default now()
);

alter table public.submissions
  add column if not exists group_number integer;
