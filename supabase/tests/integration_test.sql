-- SAJIVA | Uji migration 6. Jalankan di SQL Editor. Semua perubahan di-ROLLBACK.
begin;

insert into auth.users (id, email, raw_user_meta_data) values
  ('00000000-0000-0000-0000-0000000000c1','toko@test.local',  '{"role":"seller","full_name":"Pemilik","nama_toko":"Warung Sehat","phone":"0812"}'),
  ('00000000-0000-0000-0000-0000000000c2','pendek@test.local','{"role":"seller","nama_toko":"X"}'),
  ('00000000-0000-0000-0000-0000000000c3','buyer2@test.local','{"full_name":"Pembeli"}'),
  ('00000000-0000-0000-0000-0000000000c4','toko2@test.local', '{"role":"seller","store_name":"Dapur Bu Ani","address":"Jl. Braga","city":"Bandung"}');

do $$ begin
  assert (select name from public.vendors where owner_id = '00000000-0000-0000-0000-0000000000c1') = 'Warung Sehat', 'FAIL vendor nama_toko tidak dibuat';
  assert (select count(*) from public.vendors where owner_id = '00000000-0000-0000-0000-0000000000c2') = 0, 'FAIL nama toko 1 huruf seharusnya tidak membuat vendor';
  assert (select count(*) from public.profiles where id = '00000000-0000-0000-0000-0000000000c2') = 1, 'FAIL signup gagal karena vendor';
  assert (select count(*) from public.vendors where owner_id = '00000000-0000-0000-0000-0000000000c3') = 0, 'FAIL buyer tidak boleh punya vendor';
  assert (select city from public.vendors where owner_id = '00000000-0000-0000-0000-0000000000c4') = 'Bandung', 'FAIL key store_name/address/city';
  raise notice 'PASS vendor otomatis dibuat saat seller register';
end $$;

-- Buyer: upsert profile sendiri (pola yang dipakai buyer/js/auth.js)
select set_config('request.jwt.claims','{"sub":"00000000-0000-0000-0000-0000000000c3","role":"authenticated"}', true);
set local role authenticated;

do $$
begin
  insert into public.profiles (id, full_name, phone, role)
  values (auth.uid(), 'Nama Baru', '0899', 'buyer')
  on conflict (id) do update set full_name = excluded.full_name, phone = excluded.phone, role = excluded.role;
  assert (select full_name from public.profiles where id = auth.uid()) = 'Nama Baru', 'FAIL upsert profile';
  raise notice 'PASS upsert profile sendiri';

  begin
    insert into public.profiles (id, full_name, role) values (auth.uid(), 'Hack', 'admin')
    on conflict (id) do update set role = excluded.role;
    raise exception 'FAIL upsert jadi admin berhasil';
  exception when insufficient_privilege then
    raise notice 'PASS upsert role admin ditolak';
  end;

  begin
    insert into public.profiles (id, full_name, role) values ('00000000-0000-0000-0000-0000000000ff', 'Palsu', 'buyer');
    raise exception 'FAIL insert profile orang lain';
  exception when insufficient_privilege then
    raise notice 'PASS insert profile orang lain ditolak';
  end;
end $$;
reset role;

rollback;
