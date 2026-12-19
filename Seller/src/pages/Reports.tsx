import { useMemo, useState } from "react";
import { laporanBulanan, laporanProduk } from "../data/dummy";
import { useOrders } from "../lib/OrdersContext";
import { formatRupiah } from "../lib/format";

function formatChartShort(val: number): string {
  if (val >= 1_000_000) {
    return `${(val / 1_000_000).toFixed(1).replace(".0", "").replace(".", ",")}jt`;
  }
  if (val >= 1_000) {
    return `${Math.round(val / 1_000)}rb`;
  }
  return String(val);
}

const BULAN_ID = ["Jan", "Feb", "Mar", "Apr", "Mei", "Jun", "Jul", "Agu", "Sep", "Okt", "Nov", "Des"];

export default function Reports() {
  const { pesanan, reviews, hasLiveOrders } = useOrders();
  const [periode, setPeriode] = useState<"7hari" | "30hari" | "semua">("30hari");

  const { activeProduk, activeBulanan } = useMemo(() => {
    if (!hasLiveOrders) {
      return {
        activeProduk: laporanProduk,
        activeBulanan: laporanBulanan,
      };
    }

    const now = Date.now();
    const daysMs = periode === "7hari" ? 7 * 86400000 : periode === "30hari" ? 30 * 86400000 : Infinity;

    const selesaiOrders = pesanan.filter((o) => {
      if (o.status !== "Selesai") return false;
      if (daysMs === Infinity || !o.createdAt) return true;
      const t = new Date(o.createdAt).getTime();
      return Number.isNaN(t) ? true : now - t <= daysMs;
    });

    const prodMap = new Map<string, { nama: string; terjual: number; pendapatan: number }>();
    for (const o of selesaiOrders) {
      if (Array.isArray(o.items) && o.items.length > 0) {
        for (const it of o.items) {
          const nama = it.name || "Menu Surplus";
          const cur = prodMap.get(nama) || { nama, terjual: 0, pendapatan: 0 };
          cur.terjual += Number(it.qty) || 1;
          cur.pendapatan += (Number(it.price) || 0) * (Number(it.qty) || 1);
          prodMap.set(nama, cur);
        }
      } else {
        const nama = o.produk || "Paket Surplus";
        const cur = prodMap.get(nama) || { nama, terjual: 0, pendapatan: 0 };
        cur.terjual += Number(o.jumlah) || 1;
        cur.pendapatan += Number(o.total) || 0;
        prodMap.set(nama, cur);
      }
    }

    const monthBuckets: Array<{ key: string; bulan: string; nilai: number }> = [];
    const baseDate = new Date();
    for (let i = 5; i >= 0; i -= 1) {
      const d = new Date(baseDate.getFullYear(), baseDate.getMonth() - i, 1);
      monthBuckets.push({
        key: `${d.getFullYear()}-${d.getMonth()}`,
        bulan: BULAN_ID[d.getMonth()],
        nilai: 0,
      });
    }

    for (const o of pesanan) {
      if (o.status !== "Selesai") continue;
      const dt = o.createdAt ? new Date(o.createdAt) : new Date();
      if (Number.isNaN(dt.getTime())) continue;
      const k = `${dt.getFullYear()}-${dt.getMonth()}`;
      const bucket = monthBuckets.find((b) => b.key === k);
      if (bucket) bucket.nilai += Number(o.total) || 0;
    }

    return {
      activeProduk: Array.from(prodMap.values()).sort((a, b) => b.terjual - a.terjual),
      activeBulanan: monthBuckets.map(({ bulan, nilai }) => ({ bulan, nilai })),
    };
  }, [hasLiveOrders, periode, pesanan]);

  const totalPendapatan = activeProduk.reduce((a, p) => a + p.pendapatan, 0);
  const totalTerjual = activeProduk.reduce((a, p) => a + p.terjual, 0);
  const pendapatanTertinggi = Math.max(1, ...activeBulanan.map((b) => b.nilai));
  const maxTerjual = Math.max(1, totalTerjual);
  const produkTerlaris = activeProduk[0];

  const avgRating =
    reviews.length > 0
      ? (reviews.reduce((acc, r) => acc + r.rating, 0) / reviews.length).toFixed(1)
      : null;

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-extrabold text-ink">Laporan Penjualan</h1>
          <p className="text-xs sm:text-sm text-ink-soft mt-1">
            Ringkasan performa penjualan dan porsi surplus terselamatkan.
          </p>
        </div>
        <div className="flex gap-2">
          {(
            [
              ["7hari", "7 Hari"],
              ["30hari", "30 Hari"],
              ["semua", "Semua"],
            ] as const
          ).map(([val, label]) => (
            <button
              key={val}
              type="button"
              onClick={() => setPeriode(val)}
              className={`px-3.5 py-2 rounded-full text-xs font-bold border transition ${
                periode === val
                  ? "bg-primary text-white border-primary"
                  : "bg-white text-ink-soft border-neutral-soft hover:border-primary hover:text-primary"
              }`}
            >
              {label}
            </button>
          ))}
        </div>
      </div>

      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4 [&>*]:min-w-0 [&>*]:p-3.5 sm:[&>*]:p-5">
        <div className="bg-white rounded-2xl p-5 border border-neutral-soft">
          <p className="text-[11px] sm:text-xs font-bold uppercase tracking-wide text-ink-soft">
            Total Pendapatan
          </p>
          <p className="text-[17px] sm:text-2xl font-extrabold text-primary leading-snug mt-1 break-words">
            {formatRupiah(totalPendapatan)}
          </p>
        </div>
        <div className="bg-white rounded-2xl p-5 border border-neutral-soft">
          <p className="text-[11px] sm:text-xs font-bold uppercase tracking-wide text-ink-soft">
            Porsi Terselamatkan
          </p>
          <p className="text-[17px] sm:text-2xl font-extrabold text-ink leading-snug mt-1 break-words">
            {totalTerjual} Porsi
          </p>
        </div>
        <div className="bg-white rounded-2xl p-5 border border-neutral-soft">
          <p className="text-[11px] sm:text-xs font-bold uppercase tracking-wide text-ink-soft">
            Menu Terlaris
          </p>
          <p className="text-[17px] sm:text-2xl font-extrabold text-ink leading-snug mt-1 break-words">
            {produkTerlaris ? produkTerlaris.nama : "Belum ada transaksi"}
          </p>
        </div>
        <div className="bg-white rounded-2xl p-5 border border-neutral-soft">
          <p className="text-[11px] sm:text-xs font-bold uppercase tracking-wide text-ink-soft">
            Rating Toko
          </p>
          <p className="text-[17px] sm:text-2xl font-extrabold text-ink leading-snug mt-1 break-words">
            {avgRating ? `${avgRating} ★` : "Belum ada"}
          </p>
          <p className="text-xs text-ink-soft mt-0.5">
            {reviews.length > 0 ? `${reviews.length} ulasan pembeli` : "Menunggu ulasan pertama"}
          </p>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <div className="bg-white rounded-2xl p-4 sm:p-5 border border-neutral-soft overflow-hidden">
          <h3 className="font-extrabold text-ink mb-4">Pendapatan Bulanan</h3>
          <div className="flex items-end gap-1.5 sm:gap-3 h-44">
            {activeBulanan.map((b) => (
              <div key={b.bulan} className="flex-1 min-w-0 h-full flex flex-col justify-end items-center gap-1.5">
                <span className="text-[10px] sm:text-[11px] font-semibold text-ink-soft truncate max-w-full">
                  {formatChartShort(b.nilai)}
                </span>
                <div
                  className="w-full max-w-[44px] bg-primary rounded-t-lg"
                  style={{ height: `${Math.max(b.nilai > 0 ? 8 : 2, (b.nilai / pendapatanTertinggi) * 100)}%` }}
                />
                <span className="text-[11px] sm:text-xs font-semibold text-ink-soft">{b.bulan}</span>
              </div>
            ))}
          </div>
        </div>

        <div className="bg-white rounded-2xl p-5 border border-neutral-soft">
          <h3 className="font-extrabold text-ink mb-4">Penjualan per Produk</h3>
          {activeProduk.length === 0 ? (
            <p className="text-sm text-ink-soft py-8 text-center">
              Belum ada pesanan selesai pada periode ini.
            </p>
          ) : (
            <div className="space-y-4">
              {activeProduk.map((p) => {
                const persen = (p.terjual / maxTerjual) * 100;
                return (
                  <div key={p.nama}>
                    <div className="flex justify-between text-xs sm:text-sm font-semibold mb-1.5">
                      <span className="text-ink truncate pr-2">{p.nama}</span>
                      <span className="text-ink-soft shrink-0">{p.terjual} terjual</span>
                    </div>
                    <div className="w-full bg-cream rounded-full h-2.5">
                      <div
                        className="bg-primary h-2.5 rounded-full"
                        style={{ width: `${persen}%` }}
                      />
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      </div>

      <div className="bg-white rounded-2xl overflow-hidden border border-neutral-soft">
        <div className="px-5 py-4 border-b border-neutral-soft">
          <h3 className="font-extrabold text-ink">Detail Penjualan Produk</h3>
        </div>
        {activeProduk.length === 0 ? (
          <div className="px-5 py-8 text-center text-sm text-ink-soft">
            Pesanan yang sudah selesai divalidasi akan tercatat otomatis di sini.
          </div>
        ) : (
          <>
            <div className="divide-y divide-cream md:hidden">
              {activeProduk.map((p) => (
                <div key={p.nama} className="px-4 py-3.5 flex items-center justify-between gap-3">
                  <div className="min-w-0">
                    <p className="font-bold text-sm text-ink truncate">{p.nama}</p>
                    <p className="text-xs text-ink-soft mt-0.5">{p.terjual} pcs terjual</p>
                  </div>
                  <p className="font-extrabold text-sm text-primary shrink-0">
                    {formatRupiah(p.pendapatan)}
                  </p>
                </div>
              ))}
              <div className="px-4 py-3.5 bg-cream flex items-center justify-between">
                <span className="font-extrabold text-sm text-ink">Total · {totalTerjual} pcs</span>
                <span className="font-extrabold text-sm text-primary">{formatRupiah(totalPendapatan)}</span>
              </div>
            </div>
            <div className="hidden md:block overflow-x-auto">
              <table className="w-full text-sm">
                <thead className="bg-cream text-ink-soft text-left text-xs font-bold uppercase tracking-wide border-b border-neutral-soft">
                  <tr>
                    <th className="px-5 py-3.5">Produk</th>
                    <th className="px-4 py-3.5">Terjual</th>
                    <th className="px-5 py-3.5">Pendapatan</th>
                  </tr>
                </thead>
                <tbody>
                  {activeProduk.map((p) => (
                    <tr key={p.nama} className="border-t border-cream hover:bg-cream/60">
                      <td className="px-5 py-3.5 font-bold text-ink">{p.nama}</td>
                      <td className="px-4 py-3.5 text-ink-soft">{p.terjual} pcs</td>
                      <td className="px-5 py-3.5 font-bold text-primary">
                        {formatRupiah(p.pendapatan)}
                      </td>
                    </tr>
                  ))}
                </tbody>
                <tfoot className="bg-cream border-t border-neutral-soft">
                  <tr>
                    <td className="px-5 py-3.5 font-extrabold text-ink">Total</td>
                    <td className="px-4 py-3.5 font-extrabold text-ink">{totalTerjual} pcs</td>
                    <td className="px-5 py-3.5 font-extrabold text-primary">
                      {formatRupiah(totalPendapatan)}
                    </td>
                  </tr>
                </tfoot>
              </table>
            </div>
          </>
        )}
      </div>

      <div className="bg-white rounded-2xl overflow-hidden border border-neutral-soft">
        <div className="px-5 py-4 border-b border-neutral-soft flex items-center justify-between">
          <h3 className="font-extrabold text-ink">Ulasan & Rating Pembeli</h3>
          <span className="text-xs font-bold text-ink-soft">
            {avgRating ? `${avgRating} ★ · ${reviews.length} ulasan` : "0 ulasan"}
          </span>
        </div>
        {reviews.length === 0 ? (
          <div className="px-5 py-8 text-center text-sm text-ink-soft">
            Belum ada ulasan pembeli untuk toko ini. Ulasan akan muncul setelah pembeli menyelesaikan pesanan dan mengirim penilaian.
          </div>
        ) : (
          <div className="divide-y divide-cream">
            {reviews.slice(0, 10).map((rv) => (
              <div key={rv.id} className="px-5 py-4 space-y-1">
                <div className="flex items-center justify-between gap-2">
                  <p className="font-bold text-sm text-ink">{rv.buyerName}</p>
                  <span className="text-xs font-bold text-primary">{"★".repeat(rv.rating)}</span>
                </div>
                <p className="text-xs text-ink-soft">
                  {rv.productName}
                  {rv.createdAt
                    ? ` · ${new Date(rv.createdAt).toLocaleDateString("id-ID", {
                        day: "2-digit",
                        month: "short",
                        year: "numeric",
                      })}`
                    : ""}
                </p>
                {rv.comment && <p className="text-sm text-ink mt-1">{rv.comment}</p>}
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
