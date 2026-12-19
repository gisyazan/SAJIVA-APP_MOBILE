// src/data/dummy.ts
// Catatan: Produk sudah langsung dari Supabase (`products` & `vendors`).
// Data di bawah dipakai sebagai pratinjau modul Pesanan/Tiket/Laporan sebelum tabel `orders` dibuat di Supabase.

export type { Produk } from "../lib/produk";

export const pendapatanMingguan = [
  { hari: "Sen", nilai: 450000 },
  { hari: "Sel", nilai: 620000 },
  { hari: "Rab", nilai: 380000 },
  { hari: "Kam", nilai: 710000 },
  { hari: "Jum", nilai: 890000 },
  { hari: "Sab", nilai: 1050000 },
  { hari: "Min", nilai: 600000 },
];

// Status disamakan 100% dengan sisi Pembeli (buyer/pesanan.html)
export type StatusPesanan =
  | "Menunggu Konfirmasi"
  | "Siap Diambil"
  | "Selesai"
  | "Dibatalkan";

export type Pesanan = {
  id: string;
  dbId?: number;
  createdAt?: string;
  savedAmount?: number;
  items?: Array<{ name: string; qty: number; price: number }>;
  pembeli: string;
  noHp?: string;
  produk: string;
  jumlah: number;
  total: number;
  tanggal: string;
  batasAmbil: string;
  status: StatusPesanan;
  kodeTiket: string;
  catatan?: string;
};

export const daftarPesanan: Pesanan[] = [
  {
    id: "#ORD-2408",
    pembeli: "Rani Nur Aeni",
    produk: "Paket Nasi Ayam Bakar",
    jumlah: 2,
    total: 24000,
    tanggal: "Hari ini, 16.40 WIB",
    batasAmbil: "18.00 - 20.00 WIB",
    status: "Siap Diambil",
    kodeTiket: "SJV-8492-XK",
  },
  {
    id: "#ORD-2409",
    pembeli: "Budi Santoso",
    produk: "Box Roti Manis (Isi 4)",
    jumlah: 1,
    total: 15000,
    tanggal: "Hari ini, 17.15 WIB",
    batasAmbil: "19.00 - 21.00 WIB",
    status: "Menunggu Konfirmasi",
    kodeTiket: "-",
  },
  {
    id: "#ORD-2391",
    pembeli: "Ayu Lestari",
    produk: "Bento Chicken Katsu",
    jumlah: 1,
    total: 14000,
    tanggal: "Kemarin, 19.10 WIB",
    batasAmbil: "19.00 - 20.30 WIB",
    status: "Selesai",
    kodeTiket: "SJV-3310-AB",
  },
  {
    id: "#ORD-2374",
    pembeli: "Bagas Prasetyo",
    produk: "Es Kopi Susu & Teh Lemon",
    jumlah: 2,
    total: 20000,
    tanggal: "2 Des 2026",
    batasAmbil: "17.00 - 20.00 WIB",
    status: "Selesai",
    kodeTiket: "SJV-7120-KS",
  },
  {
    id: "#ORD-2350",
    pembeli: "Citra Dewi",
    produk: "Donat Kentang Box (Isi 6)",
    jumlah: 1,
    total: 12500,
    tanggal: "30 Nov 2026",
    batasAmbil: "18.00 - 20.00 WIB",
    status: "Dibatalkan",
    kodeTiket: "-",
  },
];

export const pesananTerbaru = daftarPesanan.slice(0, 4).map((o) => ({
  id: o.id,
  pembeli: o.pembeli,
  total: o.total,
  status: o.status,
}));

export type StatusTiket = "Aktif" | "Sudah Digunakan" | "Kadaluarsa";

export type Tiket = {
  kodeTiket: string;
  idPesanan: string;
  dbId?: number;
  pembeli: string;
  produk: string;
  jumlah: number;
  totalBayar: number;
  batasAmbil: string;
  status: StatusTiket;
};

export const daftarTiket: Tiket[] = [
  {
    kodeTiket: "SJV-8492-XK",
    idPesanan: "#ORD-2408",
    pembeli: "Rani Nur Aeni",
    produk: "Paket Nasi Ayam Bakar",
    jumlah: 2,
    totalBayar: 24000,
    batasAmbil: "18.00 - 20.00 WIB",
    status: "Aktif",
  },
  {
    kodeTiket: "SJV-5104-MN",
    idPesanan: "#ORD-2410",
    pembeli: "Dimas Pratama",
    produk: "Paket Warteg Komplit",
    jumlah: 1,
    totalBayar: 12000,
    batasAmbil: "18.30 - 20.00 WIB",
    status: "Aktif",
  },
  {
    kodeTiket: "SJV-3310-AB",
    idPesanan: "#ORD-2391",
    pembeli: "Ayu Lestari",
    produk: "Bento Chicken Katsu",
    jumlah: 1,
    totalBayar: 14000,
    batasAmbil: "19.00 - 20.30 WIB",
    status: "Sudah Digunakan",
  },
  {
    kodeTiket: "SJV-7120-KS",
    idPesanan: "#ORD-2374",
    pembeli: "Bagas Prasetyo",
    produk: "Es Kopi Susu & Teh Lemon",
    jumlah: 2,
    totalBayar: 20000,
    batasAmbil: "17.00 - 20.00 WIB",
    status: "Sudah Digunakan",
  },
];

export type PenjualanProduk = {
  nama: string;
  terjual: number;
  pendapatan: number;
};

export const laporanProduk: PenjualanProduk[] = [
  { nama: "Paket Nasi Ayam Bakar", terjual: 42, pendapatan: 504000 },
  { nama: "Box Roti Manis (Isi 4)", terjual: 28, pendapatan: 420000 },
  { nama: "Bento Chicken Katsu", terjual: 25, pendapatan: 350000 },
  { nama: "Es Kopi Susu & Teh Lemon", terjual: 18, pendapatan: 180000 },
];

export const laporanBulanan = [
  { bulan: "Jul", nilai: 2100000 },
  { bulan: "Agu", nilai: 2450000 },
  { bulan: "Sep", nilai: 1980000 },
  { bulan: "Okt", nilai: 3120000 },
  { bulan: "Nov", nilai: 2870000 },
  { bulan: "Des", nilai: 4250000 },
];
