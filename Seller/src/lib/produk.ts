// src/lib/produk.ts
import { supabase } from "./supabaseClient";

export type Produk = {
  id: string;
  vendor_id: string;
  category_id: number | null;
  name: string;
  description: string | null;
  price: number;
  original_price?: number | null;
  stock: number;
  pickup_deadline?: string | null;
  image_url: string | null;
  image_urls?: string[] | null;
  is_available: boolean;
  created_at: string;
  updated_at: string;
  categories?: { name: string } | null;
};

export type Kategori = {
  id: number;
  name: string;
  slug: string;
};

export type VendorProfile = {
  id: string;
  owner_id: string;
  name: string;
  description: string | null;
  logo_url: string | null;
  phone: string | null;
  address: string | null;
  city: string | null;
  latitude: number | null;
  longitude: number | null;
  open_time: string | null;
  close_time: string | null;
  is_open: boolean;
  status: string;
};

function clearBuyerCache() {
  try {
    sessionStorage.removeItem("sajiva_swr_cache_v1");
  } catch {
    // Abaikan jika storage diblokir
  }
}

export async function ambilVendorId(userId: string): Promise<string | null> {
  const { data, error } = await supabase
    .from("vendors")
    .select("id")
    .eq("owner_id", userId)
    .maybeSingle();

  if (error) {
    console.error("Gagal ambil vendor:", error);
    return null;
  }
  return data?.id ?? null;
}

export async function ambilVendor(userId: string): Promise<VendorProfile | null> {
  const { data, error } = await supabase
    .from("vendors")
    .select(
      "id, owner_id, name, description, logo_url, phone, address, city, latitude, longitude, open_time, close_time, is_open, status"
    )
    .eq("owner_id", userId)
    .maybeSingle();

  if (error) {
    console.error("Gagal ambil profil toko:", error);
    return null;
  }
  return (data as VendorProfile) ?? null;
}

export async function simpanVendor(
  userId: string,
  payload: {
    name: string;
    description: string;
    phone: string;
    address: string;
    city: string;
    latitude: number | null;
    longitude: number | null;
    open_time: string;
    close_time: string;
    is_open: boolean;
    logo_url?: string | null;
  }
): Promise<{ ok: boolean; vendor?: VendorProfile; error?: string }> {
  const existing = await ambilVendor(userId);
  const cleanName = payload.name.trim();
  if (cleanName.length < 2) {
    return { ok: false, error: "Nama toko minimal 2 karakter." };
  }

  const row = {
    name: cleanName,
    description: payload.description.trim() || null,
    phone: payload.phone.trim() || null,
    address: payload.address.trim() || null,
    city: payload.city.trim() || "Bandung",
    latitude: payload.latitude,
    longitude: payload.longitude,
    open_time: payload.open_time || "08:00:00",
    close_time: payload.close_time || "20:00:00",
    is_open: payload.is_open,
    ...(payload.logo_url !== undefined ? { logo_url: payload.logo_url } : {}),
  };

  if (existing) {
    const { data, error } = await supabase
      .from("vendors")
      .update(row)
      .eq("id", existing.id)
      .select("*")
      .single();
    if (error) return { ok: false, error: error.message };
    clearBuyerCache();
    return { ok: true, vendor: data as VendorProfile };
  }

  const { data, error } = await supabase
    .from("vendors")
    .insert({ owner_id: userId, status: "active", ...row })
    .select("*")
    .single();
  if (error) return { ok: false, error: error.message };
  clearBuyerCache();
  return { ok: true, vendor: data as VendorProfile };
}

export async function uploadGambar(
  bucket: "product-images" | "vendor-logos",
  userId: string,
  file: File
): Promise<{ ok: boolean; url?: string; error?: string }> {
  const safeName = file.name.replace(/[^a-zA-Z0-9._-]/g, "_");
  const filePath = `${userId}/${Date.now()}-${Math.random().toString(36).slice(2, 7)}-${safeName}`;
  const { error: uploadErr } = await supabase.storage
    .from(bucket)
    .upload(filePath, file, { upsert: true });

  if (uploadErr) {
    return { ok: false, error: uploadErr.message };
  }

  const { data } = supabase.storage.from(bucket).getPublicUrl(filePath);
  return { ok: true, url: data.publicUrl };
}

export async function ambilKategori(): Promise<Kategori[]> {
  const { data, error } = await supabase
    .from("categories")
    .select("id, name, slug")
    .order("id", { ascending: true });

  if (error) {
    console.error("Gagal ambil kategori:", error);
    return [];
  }
  return data ?? [];
}

export async function ambilProduk(vendorId: string): Promise<Produk[]> {
  const { data, error } = await supabase
    .from("products")
    .select("*, categories(name)")
    .eq("vendor_id", vendorId)
    .order("created_at", { ascending: false });

  if (error) {
    console.error("Gagal ambil produk:", error);
    return [];
  }
  return (data as Produk[]) ?? [];
}

export async function tambahProduk(
  input: Omit<Produk, "id" | "created_at" | "updated_at" | "categories">
): Promise<{ ok: boolean; error?: string }> {
  const { error } = await supabase.from("products").insert(input);
  if (error) return { ok: false, error: error.message };
  clearBuyerCache();
  return { ok: true };
}

export async function updateProduk(
  id: string,
  input: Partial<Omit<Produk, "id" | "created_at" | "categories">>
): Promise<{ ok: boolean; error?: string }> {
  const { error } = await supabase
    .from("products")
    .update({ ...input, updated_at: new Date().toISOString() })
    .eq("id", id);
  if (error) return { ok: false, error: error.message };
  clearBuyerCache();
  return { ok: true };
}

export async function hapusProduk(
  id: string
): Promise<{ ok: boolean; error?: string }> {
  const { error } = await supabase.from("products").delete().eq("id", id);
  if (error) return { ok: false, error: error.message };
  clearBuyerCache();
  return { ok: true };
}
