-- SAJIVA | Migration 3: Row Level Security
alter table public.profiles   enable row level security;
alter table public.vendors    enable row level security;
alter table public.categories enable row level security;
alter table public.products   enable row level security;

-- PROFILES: hanya diri sendiri (atau admin). Insert lewat trigger, bukan client.
create policy profiles_select on public.profiles for select to authenticated
  using (id = auth.uid() or public.is_admin());
create policy profiles_update on public.profiles for update to authenticated
  using (id = auth.uid() or public.is_admin())
  with check (id = auth.uid() or public.is_admin());

-- CATEGORIES: publik baca, admin kelola
create policy categories_select on public.categories for select to anon, authenticated using (true);
create policy categories_admin  on public.categories for all    to authenticated
  using (public.is_admin()) with check (public.is_admin());

-- VENDORS
create policy vendors_select on public.vendors for select to anon, authenticated
  using (status = 'active' or owner_id = auth.uid() or public.is_admin());
create policy vendors_insert on public.vendors for insert to authenticated
  with check (owner_id = auth.uid() and public.is_seller());
create policy vendors_update on public.vendors for update to authenticated
  using (owner_id = auth.uid() or public.is_admin())
  with check (owner_id = auth.uid() or public.is_admin());
create policy vendors_delete on public.vendors for delete to authenticated
  using (owner_id = auth.uid() or public.is_admin());

-- PRODUCTS
create policy products_select on public.products for select to anon, authenticated
  using (
    (is_available and exists (select 1 from public.vendors v where v.id = vendor_id and v.status = 'active'))
    or public.owns_vendor(vendor_id)
    or public.is_admin()
  );
create policy products_insert on public.products for insert to authenticated
  with check (public.owns_vendor(vendor_id));
create policy products_update on public.products for update to authenticated
  using (public.owns_vendor(vendor_id) or public.is_admin())
  with check (public.owns_vendor(vendor_id) or public.is_admin());
create policy products_delete on public.products for delete to authenticated
  using (public.owns_vendor(vendor_id) or public.is_admin());
