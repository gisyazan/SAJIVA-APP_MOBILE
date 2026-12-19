# SAJIVA

Platform marketplace makanan surplus untuk menghubungkan pembeli dengan mitra toko dan UMKM di sekitar lokasi pengguna.

## Struktur Proyek

- `buyer/` : Halaman pembeli memakai HTML, CSS, dan JavaScript murni, serta hasil build dashboard penjual di `buyer/seller/`.
- `Seller/` : Dashboard mitra penjual memakai React, TypeScript, Vite, dan Tailwind CSS.
- `supabase/` : Skrip migrasi SQL dan konfigurasi tabel database.

## Cara Menjalankan

1. Pasang dependensi Seller:
   ```bash
   npm run setup
   ```
2. Jalankan mode pengembangan Buyer dan Seller:
   ```bash
   npm run dev
   ```
3. Atau bangun hasil produksi dan jalankan server utama:
   ```bash
   npm run build
   npm start
   ```

Alamat akses lokal:
- Halaman Pembeli: `http://localhost:3000/`
- Dashboard Penjual: `http://localhost:3000/seller/`

## Pembaruan Terbaru

- Migrasi database `supabase/migrations/20261217000001_complete_schema_alignment.sql` menambahkan tabel `reviews` dan `reports`, kolom tambahan di `order`, `products`, dan `profiles`, serta trigger pengembalian stok otomatis saat pesanan dibatalkan.
- Autentikasi pembeli dan penjual disatukan di halaman login Buyer, sementara Seller terhubung penuh ke tabel `products`, `vendors`, `order`, `order_items`, dan `reviews`.

---

## Catatan Tim Sebelumnya

(10/12/2026 - Gielbran)
Migration 6, Migration 7, dan RLS hardening sudah dijalankan di Supabase (lolos `cek_rls`, `policies_test`, & `integration_test`).

Disclaimer Teknis:

- Nama Tabel Tetap `order` (atau mau diganti nanti): Query Supabase Client tetap `.from('order')` dan `.from('order_items')` (bukan `orders`). Untuk raw SQL, wajib pakai tanda kutip: `"order"`.
- RLS Ketat (Default Locked): Semua tabel public aktif ber-RLS dan `_backup_sellers` ditutup total dari API. Tabel baru tanpa policy otomatis terkunci sampai policy-nya dibuat.
- Status Pengujian: `api-test.mjs` dan uji manual UI Seller dilewati karena kendala VS Code lokal gabisa dibuka, coba di test.

Action Item Tim (Detail kontrak di `INTEGRASI-BACKEND.md`):

- **Agis (Seller):** Bug "Vendor tidak ditemukan" sudah diperbaiki di DB. Tolong tes alur daftar seller baru -> login -> tambah produk, serta pastikan upload foto memakai path `<user_id>/<nama-file>` dan koordinat toko tersimpan.
- **Daffa (Order & Stok):** Integrasi tabel `order` dan trigger `handle_new_user` (Opsi A — auto-create vendor) sudah diselaraskan. Cek kesesuaiannya dengan logic order & stok.
- **Rani (Buyer):** Sesuaikan metadata registrasi dan parameter RPC `search_products` dengan kontrak terbaru.
