create table if not exists public.sky_posts (
  id uuid primary key default gen_random_uuid(),
  created_at timestamptz not null default now(),
  region text not null check (region in ('서울','경기','인천','강원','충북','충남','세종','대전','경북','대구','울산','부산','경남','전북','전남','광주','제주')),
  hex text not null check (hex ~ '^#[0-9a-fA-F]{6}$'),
  name text not null check (char_length(name) <= 20),
  memo text check (memo is null or char_length(memo) <= 40)
);

create index if not exists sky_posts_created_idx on public.sky_posts (created_at desc);

alter table public.sky_posts enable row level security;

revoke all on table public.sky_posts from anon, authenticated;
grant select, insert on table public.sky_posts to anon;

create policy "anyone can read sky posts"
  on public.sky_posts for select
  to anon
  using (true);

create policy "anyone can add sky posts"
  on public.sky_posts for insert
  to anon
  with check (true);

alter publication supabase_realtime add table public.sky_posts;
