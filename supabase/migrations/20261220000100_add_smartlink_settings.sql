create table if not exists public.site_monetization (
  id integer primary key default 1 check (id = 1),
  smartlink_url text,
  updated_at timestamptz not null default now()
);

insert into public.site_monetization (id)
values (1)
on conflict (id) do nothing;

alter table public.site_monetization enable row level security;

create policy "Public can read monetization settings"
  on public.site_monetization for select
  to anon, authenticated
  using (true);

create policy "Admins can insert monetization settings"
  on public.site_monetization for insert
  to authenticated
  with check (exists (select 1 from public.admin_users au where au.user_id = auth.uid()));

create policy "Admins can update monetization settings"
  on public.site_monetization for update
  to authenticated
  using (exists (select 1 from public.admin_users au where au.user_id = auth.uid()))
  with check (exists (select 1 from public.admin_users au where au.user_id = auth.uid()));
