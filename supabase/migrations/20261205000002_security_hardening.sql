-- SAJIVA | Migration 7: pengamanan tabel tanpa RLS
-- Latar belakang: migration 6 memberi GRANT ke anon untuk semua tabel di schema public.
-- Tabel yang dibuat di luar migration (mis. _backup_sellers, order) bisa saja belum ber-RLS,
-- sehingga terbuka lewat API. Migration ini menutupnya. Aman dijalankan berulang.

-- 1) Aktifkan RLS di SEMUA tabel public yang belum aktif.
--    Tabel tanpa policy = terkunci total sampai policy dibuat (aman secara default).
do $$
declare r record;
begin
  for r in
    select c.relname
    from pg_class c
    join pg_namespace n on n.oid = c.relnamespace
    where n.nspname = 'public' and c.relkind = 'r' and not c.relrowsecurity
  loop
    execute format('alter table public.%I enable row level security', r.relname);
    raise notice 'RLS diaktifkan untuk: %', r.relname;
  end loop;
end $$;

-- 2) Tabel backup berisi email: cabut semua akses dari API.
do $$
begin
  if to_regclass('public._backup_sellers') is not null then
    execute 'revoke all on public._backup_sellers from anon, authenticated';
  end if;
end $$;
