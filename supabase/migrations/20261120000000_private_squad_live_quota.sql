-- 1) Squad privat: laporan, reaksi, dan semangat hanya terlihat oleh anggota squad yang sama.
drop policy if exists "baca laporan" on public.reports;
create policy "baca laporan squad sendiri" on public.reports for select to authenticated
  using (
    auth.uid() = user_id
    or squad = (select p.squad from public.profiles p where p.id = auth.uid())
  );

-- Reaksi & semangat mengikuti laporan: kalau laporannya tidak terlihat, isinya juga tidak.
drop policy if exists "baca reaksi" on public.reactions;
create policy "baca reaksi" on public.reactions for select to authenticated
  using (exists (select 1 from public.reports r where r.id = report_id));
drop policy if exists "beri reaksi" on public.reactions;
create policy "beri reaksi" on public.reactions for insert to authenticated
  with check (auth.uid() = user_id and exists (select 1 from public.reports r where r.id = report_id));

drop policy if exists "baca semangat" on public.cheers;
create policy "baca semangat" on public.cheers for select to authenticated
  using (exists (select 1 from public.reports r where r.id = report_id));
drop policy if exists "kirim semangat" on public.cheers;
create policy "kirim semangat" on public.cheers for insert to authenticated
  with check (auth.uid() = user_id and exists (select 1 from public.reports r where r.id = report_id));

-- 2) Kuota Mode Telepon per akun per hari (tanggal WIB).
create table if not exists public.live_usage (
  user_id uuid not null references auth.users (id) on delete cascade,
  day date not null,
  calls integer not null default 0,
  primary key (user_id, day)
);
alter table public.live_usage enable row level security;
-- User hanya boleh melihat pemakaiannya sendiri. Tidak ada policy tulis:
-- satu-satunya jalan menambah pemakaian adalah lewat claim_live_call di bawah.
create policy "lihat kuota sendiri" on public.live_usage for select to authenticated
  using (auth.uid() = user_id);

-- Klaim satu panggilan. Mengembalikan sisa panggilan hari ini, atau -1 kalau jatah habis.
-- Dipanggil server (/api/ai/live-token) dengan JWT user. Kalau user memanggilnya langsung,
-- ia hanya menghabiskan jatahnya sendiri; token tetap hanya dibuat oleh server.
create or replace function public.claim_live_call(max_calls integer)
returns integer
language plpgsql
security definer
set search_path = ''
as $$
declare
  uid uuid := auth.uid();
  today date := (now() at time zone 'Asia/Jakarta')::date;
  used integer;
begin
  if uid is null then
    raise exception 'not authenticated';
  end if;
  insert into public.live_usage as u (user_id, day, calls)
  values (uid, today, 1)
  on conflict (user_id, day) do update set calls = u.calls + 1
    where u.calls < max_calls
  returning u.calls into used;
  if used is null then
    return -1;
  end if;
  return greatest(max_calls - used, 0);
end;
$$;

revoke all on function public.claim_live_call(integer) from public, anon;
grant execute on function public.claim_live_call(integer) to authenticated;
