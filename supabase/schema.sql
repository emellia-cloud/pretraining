-- Run this once in Supabase: SQL Editor > New query > paste > Run.

-- One row per agent (keyed by their sign-in user id)
create table if not exists public.responses (
  user_id uuid primary key references auth.users(id) on delete cascade,
  data jsonb not null,
  updated_at timestamptz not null default now()
);

-- Page settings, e.g. the editable scenarios (key = 'scenarios')
create table if not exists public.config (
  key text primary key,
  data jsonb not null,
  updated_at timestamptz not null default now()
);

-- People who can see the team report and edit scenarios
create table if not exists public.admins (
  user_id uuid primary key references auth.users(id) on delete cascade
);

create or replace function public.is_admin()
returns boolean
language sql stable security definer set search_path = public
as $$ select exists (select 1 from public.admins where user_id = auth.uid()) $$;

alter table public.responses enable row level security;
alter table public.config    enable row level security;
alter table public.admins    enable row level security;  -- no policies: only is_admin() can read it

-- responses: agents read/write only their own row; admins read all
create policy "own or admin read"  on public.responses for select using (user_id = auth.uid() or public.is_admin());
create policy "insert own"         on public.responses for insert with check (user_id = auth.uid());
create policy "update own"         on public.responses for update using (user_id = auth.uid()) with check (user_id = auth.uid());
create policy "admin delete"       on public.responses for delete using (public.is_admin());

-- config: everyone can read, only admins can change
create policy "read config"        on public.config for select using (true);
create policy "admin insert config" on public.config for insert with check (public.is_admin());
create policy "admin update config" on public.config for update using (public.is_admin()) with check (public.is_admin());
create policy "admin delete config" on public.config for delete using (public.is_admin());

-- AFTER you have signed in once on the site, make yourself an admin (use your email):
-- insert into public.admins (user_id) select id from auth.users where email = 'you@ryzewith.com';
