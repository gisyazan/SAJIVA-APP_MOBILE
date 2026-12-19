-- SAJIVA | Migration 2: tabel inti (profiles, vendors, categories, products)

-- 1) PROFILES (1:1 dengan auth.users) -------------------------------------
create table public.profiles (
  id          uuid primary key references auth.users(id) on delete cascade,
  full_name   text,
  phone       text,
  avatar_url  text,
  role        public.user_role not null default 'buyer',
  created_at  timestamptz not null default now(),
  updated_at  timestamptz not null default now()
);

-- 2) VENDORS (1 seller = 1 vendor) ----------------------------------------
create table public.vendors (
  id          uuid primary key default gen_random_uuid(),
  owner_id    uuid not null unique references public.profiles(id) on delete cascade,
  name        text not null check (char_length(name) between 2 and 100),
  description text,
  logo_url    text,
  phone       text,
  address     text,
  city        text,
  latitude    double precision check (latitude  between -90  and 90),
  longitude   double precision check (longitude between -180 and 180),
  location    extensions.geography(Point, 4326),   -- diisi otomatis oleh trigger
  open_time   time,
  close_time  time,
  is_open     boolean not null default true,
  status      public.vendor_status not null default 'active',
  created_at  timestamptz not null default now(),
  updated_at  timestamptz not null default now()
);

-- 3) CATEGORIES -----------------------------------------------------------
create table public.categories (
  id          bigint generated always as identity primary key,
  name        text not null unique,
  slug        text not null unique,
  created_at  timestamptz not null default now()
);

-- 4) PRODUCTS (katalog makanan + stok) ------------------------------------
create table public.products (
  id           uuid primary key default gen_random_uuid(),
  vendor_id    uuid not null references public.vendors(id) on delete cascade,
  category_id  bigint references public.categories(id) on delete set null,
  name         text not null check (char_length(name) between 2 and 150),
  description  text,
  price        numeric(12,2) not null check (price >= 0),
  stock        integer not null default 0 check (stock >= 0),   -- stok tidak boleh negatif
  image_url    text,
  is_available boolean not null default true,
  created_at   timestamptz not null default now(),
  updated_at   timestamptz not null default now()
);

-- Index
create index products_vendor_idx   on public.products (vendor_id);
create index products_category_idx on public.products (category_id);
create index products_name_trgm    on public.products using gin (name extensions.gin_trgm_ops);
create index vendors_location_gist on public.vendors  using gist (location);
create index vendors_status_idx    on public.vendors (status);

-- updated_at
create trigger trg_profiles_updated   before update on public.profiles   for each row execute function public.set_updated_at();
create trigger trg_vendors_updated    before update on public.vendors    for each row execute function public.set_updated_at();
create trigger trg_products_updated   before update on public.products   for each row execute function public.set_updated_at();

-- 5) HELPER AUTH (dipakai RLS) --------------------------------------------
create or replace function public.is_admin()
returns boolean language sql stable security definer set search_path = '' as $$
  select exists (select 1 from public.profiles where id = auth.uid() and role = 'admin');
$$;

create or replace function public.is_seller()
returns boolean language sql stable security definer set search_path = '' as $$
  select exists (select 1 from public.profiles where id = auth.uid() and role in ('seller','admin'));
$$;

create or replace function public.owns_vendor(p_vendor_id uuid)
returns boolean language sql stable security definer set search_path = '' as $$
  select exists (select 1 from public.vendors where id = p_vendor_id and owner_id = auth.uid());
$$;

-- 6) TRIGGER AUTH ---------------------------------------------------------
-- Buat profile otomatis saat register. Role dari metadata hanya boleh buyer/seller.
create or replace function public.handle_new_user()
returns trigger language plpgsql security definer set search_path = '' as $$
declare
  v_role public.user_role := 'buyer';
begin
  if new.raw_user_meta_data ->> 'role' = 'seller' then
    v_role := 'seller';
  end if;

  insert into public.profiles (id, full_name, phone, role)
  values (
    new.id,
    coalesce(new.raw_user_meta_data ->> 'full_name', split_part(new.email, '@', 1)),
    new.raw_user_meta_data ->> 'phone',
    v_role
  );
  return new;
end $$;

create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function public.handle_new_user();

-- Cegah user biasa menaikkan dirinya jadi admin
create or replace function public.protect_profile_role()
returns trigger language plpgsql set search_path = '' as $$
begin
  if new.role is distinct from old.role
     and new.role = 'admin'
     and auth.uid() is not null
     and not public.is_admin() then
    raise exception 'Tidak boleh mengubah role menjadi admin' using errcode = '42501';
  end if;
  return new;
end $$;

create trigger trg_profiles_protect_role
  before update on public.profiles
  for each row execute function public.protect_profile_role();

-- Vendor: isi kolom location dari lat/lng; owner tidak boleh ubah status/owner
create or replace function public.vendor_before_write()
returns trigger language plpgsql set search_path = '' as $$
begin
  if new.latitude is not null and new.longitude is not null then
    new.location := extensions.st_setsrid(extensions.st_makepoint(new.longitude, new.latitude), 4326)::extensions.geography;
  else
    new.location := null;
  end if;

  if tg_op = 'UPDATE' and auth.uid() is not null and not public.is_admin() then
    if new.status is distinct from old.status or new.owner_id is distinct from old.owner_id then
      raise exception 'Hanya admin yang boleh mengubah status/owner vendor' using errcode = '42501';
    end if;
  end if;
  return new;
end $$;

create trigger trg_vendors_before_write
  before insert or update on public.vendors
  for each row execute function public.vendor_before_write();
