-- SAJIVA | Migration 1: extensions, enum, helper umum
create extension if not exists pgcrypto with schema extensions;
create extension if not exists postgis  with schema extensions;  -- lokasi / jarak
create extension if not exists pg_trgm  with schema extensions;  -- pencarian fuzzy

create type public.user_role     as enum ('buyer', 'seller', 'admin');
create type public.vendor_status as enum ('pending', 'active', 'suspended');

create or replace function public.set_updated_at()
returns trigger language plpgsql set search_path = '' as $$
begin
  new.updated_at := now();
  return new;
end $$;
