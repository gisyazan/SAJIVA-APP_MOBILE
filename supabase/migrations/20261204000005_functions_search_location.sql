-- SAJIVA | Migration 5: database functions (RPC) untuk vendor, pencarian, lokasi

-- Daftar jadi penjual: naikkan role buyer -> seller + buat vendor (atomik)
create or replace function public.register_vendor(
  p_name        text,
  p_description text default null,
  p_phone       text default null,
  p_address     text default null,
  p_city        text default null,
  p_latitude    double precision default null,
  p_longitude   double precision default null
) returns public.vendors
language plpgsql security invoker set search_path = public as $$
declare
  v_vendor public.vendors;
begin
  if auth.uid() is null then
    raise exception 'Harus login' using errcode = '28000';
  end if;

  update public.profiles set role = 'seller'
   where id = auth.uid() and role = 'buyer';

  insert into public.vendors (owner_id, name, description, phone, address, city, latitude, longitude)
  values (auth.uid(), p_name, p_description, p_phone, p_address, p_city, p_latitude, p_longitude)
  returning * into v_vendor;

  return v_vendor;
end $$;

-- Cari makanan: keyword + kategori + lokasi/radius. RLS tetap berlaku (invoker).
create or replace function public.search_products(
  p_query         text default null,
  p_category_id   bigint default null,
  p_lat           double precision default null,
  p_lng           double precision default null,
  p_radius_m      integer default null,
  p_in_stock_only boolean default true,
  p_limit         integer default 20,
  p_offset        integer default 0
) returns table (
  id uuid, name text, description text, price numeric, stock integer, image_url text,
  category_id bigint, category_name text,
  vendor_id uuid, vendor_name text, vendor_city text,
  vendor_latitude double precision, vendor_longitude double precision, vendor_is_open boolean,
  distance_m double precision
)
language sql stable security invoker set search_path = public, extensions as $$
  with origin as (
    select case when p_lat is not null and p_lng is not null
                then st_setsrid(st_makepoint(p_lng, p_lat), 4326)::geography end as g
  )
  select p.id, p.name, p.description, p.price, p.stock, p.image_url,
         p.category_id, c.name,
         v.id, v.name, v.city, v.latitude, v.longitude, v.is_open,
         case when o.g is not null and v.location is not null
              then st_distance(v.location, o.g) end
  from public.products p
  join public.vendors v on v.id = p.vendor_id
  left join public.categories c on c.id = p.category_id
  cross join origin o
  where p.is_available
    and v.status = 'active'
    and (not p_in_stock_only or p.stock > 0)
    and (p_category_id is null or p.category_id = p_category_id)
    and (p_query is null or btrim(p_query) = ''
         or p.name ilike '%' || btrim(p_query) || '%'
         or p.description ilike '%' || btrim(p_query) || '%'
         or v.name ilike '%' || btrim(p_query) || '%'
         or similarity(p.name, p_query) > 0.3)
    and (p_radius_m is null or o.g is null
         or (v.location is not null and st_dwithin(v.location, o.g, p_radius_m)))
  order by
    case when p_query is not null and btrim(p_query) <> '' then similarity(p.name, p_query) end desc nulls last,
    case when o.g is not null and v.location is not null then st_distance(v.location, o.g) end asc nulls last,
    p.created_at desc
  limit least(greatest(p_limit, 1), 50) offset greatest(p_offset, 0);
$$;

-- Vendor terdekat
create or replace function public.nearby_vendors(
  p_lat double precision, p_lng double precision,
  p_radius_m integer default 5000, p_limit integer default 20
) returns table (
  id uuid, name text, description text, logo_url text, address text, city text,
  latitude double precision, longitude double precision, is_open boolean, distance_m double precision
)
language sql stable security invoker set search_path = public, extensions as $$
  select v.id, v.name, v.description, v.logo_url, v.address, v.city,
         v.latitude, v.longitude, v.is_open,
         st_distance(v.location, st_setsrid(st_makepoint(p_lng, p_lat), 4326)::geography)
  from public.vendors v
  where v.status = 'active' and v.location is not null
    and st_dwithin(v.location, st_setsrid(st_makepoint(p_lng, p_lat), 4326)::geography, p_radius_m)
  order by 10 asc
  limit least(greatest(p_limit, 1), 50);
$$;

grant execute on function public.register_vendor(text,text,text,text,text,double precision,double precision) to authenticated;
grant execute on function public.search_products(text,bigint,double precision,double precision,integer,boolean,integer,integer) to anon, authenticated;
grant execute on function public.nearby_vendors(double precision,double precision,integer,integer) to anon, authenticated;
