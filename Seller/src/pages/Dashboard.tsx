import { useEffect, useState, type FormEvent } from "react";
import { Link, useNavigate } from "react-router-dom";
import { useAuth } from "../lib/AuthContext";
import { useOrders } from "../lib/OrdersContext";
import { ambilVendorId, ambilProduk, type Produk } from "../lib/produk";
import { formatRupiah } from "../lib/format";
import { useToast } from "../lib/toast";
import StatCard from "../components/StatCard";

export default function Dashboard() {
  const { user } = useAuth();
  const { pesanan, reviews, updateStatusPesanan, terimaSemuaPesanan } = useOrders();
  const { showToast } = useToast();
  const navigate = useNavigate();

  const [produk, setProduk] = useState<Produk[]>([]);
  const [kodeCepat, setKodeCepat] = useState("");

  useEffect(() => {
    async function muat() {
      if (!user) return;
      const vendorId = await ambilVendorId(user.id);
      if (!vendorId) {
        setProduk([]);
        return;
      }
      const data = await ambilProduk(vendorId);
      setProduk(data);
    }
    muat();
  }, [user]);

  const totalProduk = produk.length;
  const produkTersedia = produk.filter((p) => p.is_available && p.stock > 0).length;
  const menungguKonfirmasi = pesanan.filter((p) => p.status === "Menunggu Konfirmasi");
  const siapDiambil = pesanan.filter((p) => p.status === "Siap Diambil");
  const pesananSelesai = pesanan.filter((p) => p.status === "Selesai").length;

  const HARI_ID = ["Min", "Sen", "Sel", "Rab", "Kam", "Jum", "Sab"];
  const pendapatanMingguan = Array.from({ length: 7 }, (_, idx) => {
    const d = new Date();
    d.setHours(0, 0, 0, 0);
    d.setDate(d.getDate() - (6 - idx));
    const key = `${d.getFullYear()}-${d.getMonth()}-${d.getDate()}`;
    return { key, hari: HARI_ID[d.getDay()], nilai: 0 };
  });
  const bucketMap = new Map(pendapatanMingguan.map((b) => [b.key, b]));
  for (const o of pesanan) {
    if (o.status !== "Selesai" || !o.createdAt) continue;
    const t = new Date(o.createdAt);
    if (Number.isNaN(t.getTime())) continue;
    const key = `${t.getFullYear()}-${t.getMonth()}-${t.getDate()}`;
    const bucket = bucketMap.get(key);
    if (bucket) bucket.nilai += Number(o.total) || 0;
  }
  const maxNilaiMingguan = Math.max(...pendapatanMingguan.map((d) => d.nilai), 1);
  const totalMingguan = pendapatanMingguan.reduce((s, d) => s + d.nilai, 0);
  const formatShortRp = (val: number) =>
    val >= 1_000_000
      ? `${(val / 1_000_000).toFixed(1).replace(".0", "").replace(".", ",")}jt`
      : val >= 1_000
      ? `${Math.round(val / 1_000)}rb`
      : val > 0
      ? String(val)
      : "";

  function handleValidasiCepat(e: FormEvent) {
    e.preventDefault();
    const kode = kodeCepat.trim().toUpperCase();
    if (!kode) {
      navigate("/tickets");
      return;
    }
    navigate(`/tickets?code=${encodeURIComponent(kode)}`);
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-extrabold text-ink">Dashboard Toko</h1>
          <p className="text-xs sm:text-sm text-ink-soft mt-1">
            Ringkasan etalase surplus {user?.namaToko || "toko Anda"} hari ini.
          </p>
        </div>
        <button
          type="button"
          onClick={() => navigate("/products")}
          className="px-4 py-2.5 rounded-xl bg-primary text-white text-xs sm:text-sm font-bold hover:bg-primary-dark transition"
        >
          + Kelola Menu Surplus
        </button>
      </div>

      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4">
        <StatCard
          title="Perlu Konfirmasi"
          value={menungguKonfirmasi.length}
          subtitle="Pesanan menunggu"
        />
        <StatCard
          title="Siap Diambil"
          value={siapDiambil.length}
          subtitle="Menunggu pembeli"
        />
        <StatCard
          title="Menu Tersedia"
          value={`${produkTersedia} / ${totalProduk}`}
          subtitle="Aktif di etalase"
        />
        <StatCard
          title="Pesanan Selesai"
          value={pesananSelesai}
          subtitle="Berhasil diserahkan"
        />
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 items-start">
        <div className="lg:col-span-2 bg-white rounded-2xl p-5 border border-neutral-soft">
          <div className="flex flex-wrap items-center justify-between gap-2 mb-4">
            <h3 className="font-extrabold text-ink">Pesanan Terbaru</h3>
            <div className="flex items-center gap-3">
              {menungguKonfirmasi.length > 0 && (
                <button
                  type="button"
                  onClick={() => {
                    const count = terimaSemuaPesanan();
                    if (count > 0) showToast(`${count} pesanan berhasil disetujui & kode tiket diterbitkan.`, "success");
                  }}
                  className="px-3 py-1 rounded-lg bg-primary-light text-primary text-xs font-bold hover:bg-primary hover:text-white transition"
                >
                  Terima Semua ({menungguKonfirmasi.length})
                </button>
              )}
              <Link to="/orders" className="text-xs font-bold text-primary hover:underline">
                Lihat Semua →
              </Link>
            </div>
          </div>
          <div className="space-y-3">
            {pesanan.slice(0, 5).map((o) => (
              <div
                key={o.id}
                className="flex flex-col sm:flex-row sm:items-center justify-between gap-2.5 p-3.5 rounded-xl bg-cream/50 border border-neutral-soft"
              >
                <div className="min-w-0">
                  <div className="flex items-center gap-2 flex-wrap">
                    <Link
                      to={`/orders/${encodeURIComponent(o.id)}`}
                      className="font-bold text-sm text-ink hover:text-primary"
                    >
                      {o.id}
                    </Link>
                    <span className="text-xs text-ink-soft">· {o.pembeli}</span>
                  </div>
                  <p className="text-xs text-ink-soft truncate">
                    {/\(\d+x\)/.test(o.produk) ? o.produk : `${o.produk} (${o.jumlah}x)`}
                  </p>
                </div>
                <div className="flex items-center gap-2 flex-wrap justify-between sm:justify-end shrink-0">
                  <span className="font-bold text-sm text-ink">{formatRupiah(o.total)}</span>
                  {o.status === "Menunggu Konfirmasi" ? (
                    <div className="flex items-center gap-1.5">
                      <button
                        type="button"
                        onClick={() => {
                          updateStatusPesanan(o.id, "Siap Diambil");
                          showToast("Pesanan disetujui! Tiket & QR pengambilan dikirim ke pembeli.", "success");
                        }}
                        className="px-3 py-1 rounded-lg bg-primary text-white text-xs font-bold hover:bg-primary-dark transition"
                      >
                        Terima
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          updateStatusPesanan(o.id, "Dibatalkan");
                          showToast(`Pesanan ${o.id} ditolak.`, "info");
                        }}
                        className="px-2.5 py-1 rounded-lg border border-neutral-soft bg-white text-ink-soft text-xs font-bold hover:border-danger hover:text-danger transition"
                      >
                        Tolak
                      </button>
                    </div>
                  ) : (
                    <span className="text-[11px] font-bold px-2.5 py-0.5 rounded-full bg-cream text-ink-soft">
                      {o.status}
                    </span>
                  )}
                </div>
              </div>
            ))}
          </div>
        </div>

        <div className="space-y-6">
          <div className="bg-white rounded-2xl p-5 border border-neutral-soft">
            <h3 className="font-extrabold text-ink mb-3">Scan QR / Cek Kode Tiket</h3>
            <form onSubmit={handleValidasiCepat} className="space-y-3">
              <input
                type="text"
                value={kodeCepat}
                onChange={(e) => setKodeCepat(e.target.value.toUpperCase())}
                placeholder="SJV-XXXX-XX"
                className="w-full border border-neutral-soft rounded-xl px-3.5 py-2.5 text-sm font-bold tracking-wider uppercase bg-white text-ink focus:outline-none focus:border-primary focus:ring-2 focus:ring-primary/15"
              />
              <button
                type="submit"
                className="w-full py-2.5 px-4 rounded-xl bg-primary text-white text-xs sm:text-sm font-bold hover:bg-primary-dark transition"
              >
                Buka Scanner / Cek Kode →
              </button>
            </form>
          </div>

          <div className="bg-white rounded-2xl p-5 border border-neutral-soft">
            <div className="flex items-center justify-between mb-3">
              <h3 className="font-extrabold text-ink">Rating & Ulasan</h3>
              <Link to="/reports" className="text-xs font-bold text-primary hover:underline">
                Detail →
              </Link>
            </div>
            <div className="flex items-baseline gap-2 mb-3">
              <span className="text-2xl font-extrabold text-ink">
                {reviews.length > 0
                  ? `${(reviews.reduce((a, r) => a + r.rating, 0) / reviews.length).toFixed(1)} ★`
                  : "Belum ada"}
              </span>
              <span className="text-xs text-ink-soft">
                · {reviews.length} ulasan pembeli
              </span>
            </div>
            {reviews.length === 0 ? (
              <p className="text-xs text-ink-soft leading-relaxed">
                Ulasan muncul otomatis setelah pembeli menilai pesanan yang sudah selesai.
              </p>
            ) : (
              <div className="space-y-2.5 pt-2 border-t border-cream">
                {reviews.slice(0, 2).map((rv) => (
                  <div key={rv.id} className="text-xs space-y-0.5">
                    <div className="flex items-center justify-between gap-2">
                      <span className="font-bold text-ink truncate">{rv.buyerName}</span>
                      <span className="font-bold text-primary shrink-0">{"★".repeat(rv.rating)}</span>
                    </div>
                    <p className="text-ink-soft line-clamp-2">{rv.comment || rv.productName}</p>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      </div>

      <div className="bg-white rounded-2xl p-5 border border-neutral-soft">
        <div className="flex items-center justify-between mb-4">
          <h3 className="font-extrabold text-ink">Pendapatan Mingguan</h3>
          <span className="text-[11px] font-semibold text-ink-soft">
            7 hari terakhir
          </span>
        </div>
        <div className="flex items-end gap-2.5 h-44">
          {pendapatanMingguan.map((d) => (
            <div key={d.key} className="flex-1 h-full flex flex-col justify-end items-center gap-1">
              <span className="text-[10px] font-bold text-ink-soft h-4">
                {formatShortRp(d.nilai)}
              </span>
              <div
                className={`w-full rounded-t-lg transition-all ${d.nilai > 0 ? "bg-primary" : "bg-cream"}`}
                style={{ height: `${d.nilai > 0 ? Math.max((d.nilai / maxNilaiMingguan) * 78, 10) : 6}%` }}
                title={formatRupiah(d.nilai)}
              />
              <span className="text-xs font-semibold text-ink-soft">{d.hari}</span>
            </div>
          ))}
        </div>
        {totalMingguan === 0 && (
          <p className="text-xs text-ink-soft text-center mt-3">
            Belum ada pesanan berstatus Selesai dalam 7 hari terakhir.
          </p>
        )}
      </div>
    </div>
  );
}
