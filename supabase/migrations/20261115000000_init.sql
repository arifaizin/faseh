-- Skema Faseh untuk Supabase (Postgres). Jalankan sekali di SQL Editor proyek Supabase.
-- Auth: aktifkan Email (magic link) di Authentication > Providers.

create table if not exists public.profiles (
  id uuid primary key references auth.users (id) on delete cascade,
  name text not null default '',
  avatar text not null default '🦜',
  squad text not null default 'FASEH',
  xp integer not null default 0,
  streak integer not null default 0,
  state jsonb not null default '{}'::jsonb, -- snapshot progres (lihat snapshot() di src/lib/store.ts)
  updated_at timestamptz not null default now()
);

create table if not exists public.reports (
  id uuid primary key,
  user_id uuid not null references auth.users (id) on delete cascade,
  squad text not null default 'FASEH',
  day date not null,
  payload jsonb not null, -- isi lapor harian (tipe Report tanpa reactions/cheers)
  created_at timestamptz not null default now(),
  unique (user_id, day) -- satu laporan per orang per hari; kirim ulang = perbarui
);
create index if not exists reports_squad_created on public.reports (squad, created_at desc);

create table if not exists public.reactions (
  report_id uuid not null references public.reports (id) on delete cascade,
  user_id uuid not null references auth.users (id) on delete cascade,
  emoji text not null check (char_length(emoji) <= 8),
  primary key (report_id, user_id, emoji)
);

create table if not exists public.cheers (
  id bigint generated always as identity primary key,
  report_id uuid not null references public.reports (id) on delete cascade,
  user_id uuid not null references auth.users (id) on delete cascade,
  name text not null check (char_length(name) <= 30),
  text text not null check (char_length(text) <= 60), -- hanya kalimat preset dari app
  created_at timestamptz not null default now()
);

alter table public.profiles enable row level security;
alter table public.reports enable row level security;
alter table public.reactions enable row level security;
alter table public.cheers enable row level security;

-- Profil: hanya pemiliknya yang bisa baca & tulis (state berisi riwayat latihan pribadi).
create policy "profil milik sendiri" on public.profiles
  for all to authenticated using (auth.uid() = id) with check (auth.uid() = id);

-- Laporan: semua user login boleh baca (feed), hanya pemilik yang boleh tulis.
create policy "baca laporan" on public.reports for select to authenticated using (true);
create policy "tulis laporan sendiri" on public.reports
  for insert to authenticated with check (auth.uid() = user_id);
create policy "ubah laporan sendiri" on public.reports
  for update to authenticated using (auth.uid() = user_id) with check (auth.uid() = user_id);

create policy "baca reaksi" on public.reactions for select to authenticated using (true);
create policy "beri reaksi" on public.reactions
  for insert to authenticated with check (auth.uid() = user_id);
create policy "cabut reaksi" on public.reactions
  for delete to authenticated using (auth.uid() = user_id);

create policy "baca semangat" on public.cheers for select to authenticated using (true);
create policy "kirim semangat" on public.cheers
  for insert to authenticated with check (auth.uid() = user_id);
