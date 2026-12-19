import { useState, useEffect } from "react";
import { Link } from "react-router-dom";
import type { Produk } from "../lib/produk";
import { ambilVendorId, ambilProduk, updateProduk } from "../lib/produk";
import { useAuth } from "../lib/AuthContext";
import { useToast } from "../lib/toast";
import { formatRupiah } from "../lib/format";

export default function Inventory() {
  const { user } = useAuth();
  const { showToast } = useToast();
  const [produk, setProduk] = useState<Produk[]>([]);
  const [vendorId, setVendorId] = useState<string | null>(null);
  const [filter, setFilter] = useState<"semua" | "tersedia" | "habis">("semua");
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!user?.id) return;
    (async () => {
      setLoading(true);
      const vid = await ambilVendorId(user.id);
      setVendorId(vid);
      if (vid) {
        const list = await ambilProduk(vid);
        setProduk(list);
      }
      setLoading(false);
    })();
  }, [user?.id, user?.vendorId]);

  async function simpanStok(id: string, stokBaru: number) {
    const stok = Math.max(0, parseInt(String(stokBaru), 10) || 0);
    setProduk((prev) =>
      prev.map((p) =>
        p.id === id ? { ...p, stock: stok, is_available: stok > 0 } : p
      )
    );

    const res = await updateProduk(id, {
      stock: stok,
      is_available: stok > 0,
    });
    if (!res.ok) {
      showToast("Gagal menyimpan stok: " + res.error, "error");
    }
  }

  function ubahStok(id: string, delta: number) {
    const p = produk.find((x) => x.id === id);
    if (!p) return;
    simpanStok(id, p.stock + delta);
  }

  const produkTampil = produk.filter((p) => {
    if (filter === "tersedia") return p.is_available && p.stock > 0;
    if (filter === "habis") return !p.is_available || p.stock <= 0;
    return true;
  });

  const totalStok = produk.reduce((acc, p) => acc + p.stock, 0);
  const jumlahHabis = produk.filter((p) => !p.is_available || p.stock <= 0).length;

  return (
    <div className="space-y-5">
      <div>
        <h1 className="text-2xl font-extrabold text-ink">Atur Stok</h1>
        <p className="text-xs sm:text-sm text-ink-soft mt-1">
          Perbarui sisa porsi surplus harian secara real-time.
        </p>
      </div>

      <div className="grid grid-cols-3 gap-3 sm:gap-4">
        <div className="bg-white rounded-2xl p-4 sm:p-5 border border-neutral-soft">
          <p className="text-[11px] font-bold uppercase tracking-wide text-ink-soft">
            Total Porsi
          </p>
          <p className="text-xl sm:text-2xl font-extrabold text-ink mt-1">
            {totalStok}
          </p>
        </div>
        <div className="bg-white rounded-2xl p-4 sm:p-5 border border-neutral-soft">
          <p className="text-[11px] font-bold uppercase tracking-wide text-ink-soft">
            Jenis Menu
          </p>
          <p className="text-xl sm:text-2xl font-extrabold text-ink mt-1">
            {produk.length}
          </p>
        </div>
        <div className="bg-white rounded-2xl p-4 sm:p-5 border border-neutral-soft">
          <p className="text-[11px] font-bold uppercase tracking-wide text-ink-soft">
            Stok Habis
          </p>
          <p className="text-xl sm:text-2xl font-extrabold text-danger mt-1">
            {jumlahHabis}
          </p>
        </div>
      </div>

      <div className="flex flex-wrap gap-2">
        {(["semua", "tersedia", "habis"] as const).map((f) => (
          <button
            key={f}
            type="button"
            onClick={() => setFilter(f)}
            className={`px-4 py-2 rounded-full text-xs font-bold capitalize border transition ${
              filter === f
                ? "bg-primary text-white border-primary"
                : "bg-white text-ink-soft border-neutral-soft hover:border-primary hover:text-primary"
            }`}
          >
            {f}
          </button>
        ))}
      </div>

      {loading && (
        <div className="bg-white rounded-2xl border border-neutral-soft p-6 text-sm text-ink-soft">
          Memuat stok produk...
        </div>
      )}

      {!loading && !vendorId && (
        <div className="rounded-2xl bg-danger-soft border border-red-200 p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-sm text-danger">
          <span>Toko Anda belum terdaftar di tabel vendors.</span>
          <Link
            to="/settings"
            className="px-4 py-2 rounded-xl bg-primary text-white text-xs font-bold hover:bg-primary-dark transition shrink-0 text-center"
          >
            Buka Profil Toko
          </Link>
        </div>
      )}

      {!loading && vendorId && (
        <>
          <div className="space-y-3 md:hidden">
            {produkTampil.map((p) => (
              <div
                key={p.id}
                className="bg-white rounded-2xl border border-neutral-soft p-4 flex items-center justify-between gap-3"
              >
                <div className="min-w-0">
                  <p className="font-bold text-sm text-ink truncate">{p.name}</p>
                  <p className="text-xs text-ink-soft">
                    {p.categories?.name ?? "-"} · {formatRupiah(p.price)}
                  </p>
                </div>
                <div className="flex items-center gap-2 shrink-0">
                  <button
                    type="button"
                    onClick={() => ubahStok(p.id, -1)}
                    className="w-8 h-8 rounded-lg bg-cream border border-neutral-soft text-ink font-extrabold hover:border-primary"
                  >
                    −
                  </button>
                  <span className="min-w-7 text-center text-sm font-extrabold text-ink">
                    {p.stock}
                  </span>
                  <button
                    type="button"
                    onClick={() => ubahStok(p.id, 1)}
                    className="w-8 h-8 rounded-lg bg-cream border border-neutral-soft text-ink font-extrabold hover:border-primary"
                  >
                    +
                  </button>
                </div>
              </div>
            ))}
            {produkTampil.length === 0 && (
              <div className="bg-white rounded-2xl border border-neutral-soft p-6 text-center text-sm text-ink-soft">
                Tidak ada produk pada filter ini.
              </div>
            )}
          </div>

          <div className="hidden md:block bg-white rounded-2xl overflow-hidden border border-neutral-soft overflow-x-auto">
          <table className="w-full text-sm min-w-[580px]">
            <thead className="bg-cream text-ink-soft text-left text-xs font-bold uppercase tracking-wide border-b border-neutral-soft">
              <tr>
                <th className="px-5 py-3.5">Produk</th>
                <th className="px-4 py-3.5">Harga</th>
                <th className="px-4 py-3.5">Stok</th>
                <th className="px-4 py-3.5">Status</th>
                <th className="px-5 py-3.5 text-center">Ubah Cepat</th>
              </tr>
            </thead>
            <tbody>
              {produkTampil.map((p) => (
                <tr
                  key={p.id}
                  className="border-t border-cream hover:bg-cream/60"
                >
                  <td className="px-5 py-3.5">
                    <p className="font-bold text-ink">{p.name}</p>
                    <p className="text-xs text-ink-soft">
                      {p.categories?.name ?? "-"}
                    </p>
                  </td>
                  <td className="px-4 py-3.5 font-semibold text-ink-soft">
                    {formatRupiah(p.price)}
                  </td>
                  <td className="px-4 py-3.5">
                    <input
                      type="number"
                      min={0}
                      value={p.stock}
                      onChange={(e) => simpanStok(p.id, Number(e.target.value))}
                      className="w-20 border border-neutral-soft rounded-xl px-2 py-1.5 text-center font-bold focus:outline-none focus:border-primary"
                    />
                  </td>
                  <td className="px-4 py-3.5">
                    <span
                      className={`px-2.5 py-1 rounded-full text-[11px] font-bold border ${
                        p.is_available && p.stock > 0
                          ? "bg-cream border-neutral-soft text-ink"
                          : "bg-white border-neutral-soft text-ink-soft"
                      }`}
                    >
                      {p.is_available && p.stock > 0 ? "Tersedia" : "Habis"}
                    </span>
                  </td>
                  <td className="px-5 py-3.5">
                    <div className="flex items-center justify-center gap-2">
                      <button
                        type="button"
                        onClick={() => ubahStok(p.id, -1)}
                        className="w-8 h-8 rounded-lg bg-cream border border-neutral-soft text-ink font-extrabold hover:border-primary"
                      >
                        −
                      </button>
                      <button
                        type="button"
                        onClick={() => ubahStok(p.id, 1)}
                        className="w-8 h-8 rounded-lg bg-cream border border-neutral-soft text-ink font-extrabold hover:border-primary"
                      >
                        +
                      </button>
                    </div>
                  </td>
                </tr>
              ))}
              {produkTampil.length === 0 && (
                <tr>
                  <td
                    colSpan={5}
                    className="px-5 py-10 text-center text-ink-soft"
                  >
                    Tidak ada produk pada filter ini.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
        </>
      )}
    </div>
  );
}
