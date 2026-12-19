-- SAJIVA | Cek status RLS semua tabel. Semua baris harus rls_aktif = true.
select c.relname as tabel,
       c.relrowsecurity as rls_aktif,
       (select count(*) from pg_policies p
         where p.schemaname = 'public' and p.tablename = c.relname) as jumlah_policy,
       has_table_privilege('anon', format('public.%I', c.relname), 'select') as anon_bisa_select
from pg_class c
join pg_namespace n on n.oid = c.relnamespace
where n.nspname = 'public' and c.relkind = 'r'
order by 1;
