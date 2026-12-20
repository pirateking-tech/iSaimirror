create table if not exists public.admin_users (
  user_id uuid primary key references auth.users(id) on delete cascade,
  created_at timestamptz not null default now()
);

create table if not exists public.movies (
  id uuid primary key default gen_random_uuid(),
  title text not null,
  category text,
  poster_url text,
  stream_url text not null,
  description text,
  year integer,
  smartlink_url text,
  created_at timestamptz not null default now()
);

alter table public.admin_users enable row level security;
alter table public.movies enable row level security;

create policy "Public can view movies"
  on public.movies for select
  to anon, authenticated
  using (true);

create policy "Admins can insert movies"
  on public.movies for insert
  to authenticated
  with check (exists (select 1 from public.admin_users au where au.user_id = auth.uid()));

create policy "Admins can update movies"
  on public.movies for update
  to authenticated
  using (exists (select 1 from public.admin_users au where au.user_id = auth.uid()))
  with check (exists (select 1 from public.admin_users au where au.user_id = auth.uid()));

create policy "Admins can delete movies"
  on public.movies for delete
  to authenticated
  using (exists (select 1 from public.admin_users au where au.user_id = auth.uid()));
