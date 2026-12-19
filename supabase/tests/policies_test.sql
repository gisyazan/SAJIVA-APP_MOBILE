-- SAJIVA | Uji RLS & function. Jalankan di Supabase SQL Editor (role postgres).
-- Semua perubahan di-ROLLBACK di akhir. Hasil: NOTICE "PASS ..." atau error "FAIL ...".
begin;

insert into auth.users (id, email, raw_user_meta_data) values
  ('00000000-0000-0000-0000-0000000000a1','sellerA@test.local','{"role":"seller","full_name":"Seller A"}'),
  ('00000000-0000-0000-0000-0000000000a2','sellerB@test.local','{"role":"seller","full_name":"Seller B"}'),
  ('00000000-0000-0000-0000-0000000000b1','buyer@test.local',  '{"full_name":"Buyer"}');

do $$ begin
  assert (select count(*) from public.profiles where id::text like '00000000-0000-0000-0000-0000000000%') = 3, 'FAIL trigger profile';
  assert (select role from public.profiles where id = '00000000-0000-0000-0000-0000000000b1') = 'buyer', 'FAIL default role';
  raise notice 'PASS profile otomatis dibuat saat register';
end $$;

-- ===== Seller A =====
select set_config('request.jwt.claims','{"sub":"00000000-0000-0000-0000-0000000000a1","role":"authenticated"}', true);
set local role authenticated;

do $$
declare v public.vendors; n int;
begin
  v := public.register_vendor('Warung Uji99', 'Enak', '0812', 'Jl. Dago', 'Bandung', -6.9175, 107.6191);
  assert v.location is not null, 'FAIL location tidak terisi';
  insert into public.products (vendor_id, category_id, name, price, stock)
  values (v.id, null, 'Nasi Goreng Uji99', 15000, 10);
  raise notice 'PASS seller membuat vendor + produk';

  begin
    update public.profiles set role = 'admin' where id = auth.uid();
    raise exception 'FAIL escalate admin berhasil';
  exception when insufficient_privilege then
    raise notice 'PASS seller tidak bisa jadi admin';
  end;

  begin
    update public.vendors set status = 'suspended' where id = v.id;
    raise exception 'FAIL owner ubah status';
  exception when insufficient_privilege then
    raise notice 'PASS owner tidak bisa ubah status vendor';
  end;

  begin
    insert into public.products (vendor_id, name, price, stock) values (v.id, 'Stok minus', 1000, -1);
    raise exception 'FAIL stok negatif lolos';
  exception when check_violation then
    raise notice 'PASS stok negatif ditolak';
  end;
end $$;
reset role;

-- ===== Buyer =====
select set_config('request.jwt.claims','{"sub":"00000000-0000-0000-0000-0000000000b1","role":"authenticated"}', true);
set local role authenticated;

do $$
declare n int; vid uuid;
begin
  select id into vid from public.vendors limit 1;
  assert vid is not null, 'FAIL buyer tidak bisa lihat vendor aktif';

  update public.products set price = 1 where vendor_id = vid;
  get diagnostics n = row_count;
  assert n = 0, 'FAIL buyer mengubah produk orang lain';
  raise notice 'PASS buyer tidak bisa update produk';

  begin
    insert into public.products (vendor_id, name, price, stock) values (vid, 'Hack', 1, 1);
    raise exception 'FAIL buyer insert produk';
  exception when insufficient_privilege then
    raise notice 'PASS buyer tidak bisa insert produk';
  end;

  begin
    insert into public.vendors (owner_id, name) values (auth.uid(), 'Vendor Palsu');
    raise exception 'FAIL buyer insert vendor';
  exception when insufficient_privilege then
    raise notice 'PASS buyer tidak bisa buat vendor langsung';
  end;

  assert (select count(*) from public.profiles) = 1, 'FAIL buyer melihat profile orang lain';
  raise notice 'PASS buyer hanya lihat profile sendiri';

  assert (select count(*) from public.search_products('uji99')) = 1, 'FAIL search keyword';
  assert (select distance_m from public.search_products('uji99', null, -6.9, 107.6, 20000)) is not null, 'FAIL search lokasi';
  assert (select count(*) from public.search_products('uji99', null, 0, 0, 1000)) = 0, 'FAIL filter radius';
  assert (select count(*) from public.nearby_vendors(-6.9175, 107.6191, 1000) where name = 'Warung Uji99') = 1, 'FAIL nearby_vendors';
  raise notice 'PASS search_products & nearby_vendors';

  begin
    insert into storage.objects (bucket_id, name, owner) values ('product-images', auth.uid()::text || '/x.png', auth.uid());
    raise exception 'FAIL buyer upload product-images';
  exception when insufficient_privilege then
    raise notice 'PASS buyer tidak bisa upload ke product-images';
  end;
end $$;
reset role;

-- ===== Seller B (bukan pemilik) =====
select set_config('request.jwt.claims','{"sub":"00000000-0000-0000-0000-0000000000a2","role":"authenticated"}', true);
set local role authenticated;

do $$
declare n int;
begin
  delete from public.products;
  get diagnostics n = row_count;
  assert n = 0, 'FAIL seller B menghapus produk seller A';
  raise notice 'PASS seller lain tidak bisa hapus produk';

  begin
    insert into storage.objects (bucket_id, name, owner)
    values ('product-images', '00000000-0000-0000-0000-0000000000a1/x.png', auth.uid());
    raise exception 'FAIL upload ke folder user lain';
  exception when insufficient_privilege then
    raise notice 'PASS tidak bisa upload ke folder user lain';
  end;

  insert into storage.objects (bucket_id, name, owner)
  values ('product-images', auth.uid()::text || '/ok.png', auth.uid());
  raise notice 'PASS seller upload ke folder sendiri';
end $$;
reset role;

-- ===== Anon =====
set local role anon;
select set_config('request.jwt.claims','{"role":"anon"}', true);
do $$ begin
  assert (select count(*) from public.profiles) = 0, 'FAIL anon melihat profiles';
  assert (select count(*) from public.products where name = 'Nasi Goreng Uji99') = 1, 'FAIL anon tidak bisa lihat katalog';
  raise notice 'PASS anon: katalog terbuka, profiles tertutup';
end $$;
reset role;

rollback;
