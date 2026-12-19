-- SAJIVA | Migration 6: perbaikan integrasi dengan frontend Seller & Buyer
-- Masalah yang diperbaiki:
--  1. Register seller (metadata nama_toko) tidak membuat vendor -> Seller dashboard
--     menampilkan "Vendor tidak ditemukan". Sekarang vendor dibuat otomatis oleh trigger.
--  2. Frontend buyer memakai profiles.upsert() -> butuh policy INSERT (sebelumnya tidak ada).
--  3. Pastikan GRANT ke role anon/authenticated (aman, RLS tetap membatasi baris).

-- 1) handle_new_user: buat profile + (untuk seller) vendor ---------------------
create or replace function public.handle_new_user()
returns trigger language plpgsql security definer set search_path = '' as $$
declare
  v_meta  jsonb := coalesce(new.raw_user_meta_data, '{}'::jsonb);
  v_role  public.user_role := 'buyer';
  v_store text;
begin
  if v_meta ->> 'role' = 'seller' then
    v_role := 'seller';
  end if;

  insert into public.profiles (id, full_name, phone, role)
  values (
    new.id,
    coalesce(nullif(btrim(v_meta ->> 'full_name'), ''), split_part(new.email, '@', 1)),
    nullif(btrim(v_meta ->> 'phone'), ''),
    v_role
  );

  -- Nama toko boleh dikirim dengan salah satu key: nama_toko / store_name / storeName
  v_store := nullif(btrim(coalesce(v_meta ->> 'nama_toko', v_meta ->> 'store_name', v_meta ->> 'storeName', '')), '');

  if v_role = 'seller' and v_store is not null and char_length(v_store) >= 2 then
    begin
      insert into public.vendors (owner_id, name, phone, address, city)
      values (
        new.id,
        left(v_store, 100),
        nullif(btrim(v_meta ->> 'phone'), ''),
        nullif(btrim(v_meta ->> 'address'), ''),
        nullif(btrim(v_meta ->> 'city'), '')
      );
    exception when others then
      -- Jangan gagalkan pendaftaran hanya karena vendor gagal dibuat
      raise warning 'handle_new_user: gagal membuat vendor untuk %: %', new.id, sqlerrm;
    end;
  end if;

  return new;
end $$;

-- Backfill: seller yang sudah terlanjur daftar tapi belum punya vendor
insert into public.vendors (owner_id, name, phone)
select u.id,
       left(btrim(coalesce(u.raw_user_meta_data ->> 'nama_toko', u.raw_user_meta_data ->> 'store_name', u.raw_user_meta_data ->> 'storeName')), 100),
       p.phone
from auth.users u
join public.profiles p on p.id = u.id
where p.role = 'seller'
  and not exists (select 1 from public.vendors v where v.owner_id = u.id)
  and char_length(btrim(coalesce(u.raw_user_meta_data ->> 'nama_toko', u.raw_user_meta_data ->> 'store_name', u.raw_user_meta_data ->> 'storeName', ''))) >= 2;

-- 2) Policy INSERT profiles (dibutuhkan oleh upsert di buyer/js/auth.js) ---------
drop policy if exists profiles_insert on public.profiles;
create policy profiles_insert on public.profiles for insert to authenticated
  with check (id = auth.uid() and role in ('buyer', 'seller'));

-- 3) Grants (idempotent). Keamanan data tetap dijaga RLS ----------------------------
grant usage on schema public to anon, authenticated;
grant select on all tables in schema public to anon;
grant select, insert, update, delete on all tables in schema public to authenticated;
grant usage, select on all sequences in schema public to authenticated;
