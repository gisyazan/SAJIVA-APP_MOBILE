import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { type Pesanan, type StatusPesanan } from "../data/dummy";
import { useOrders } from "../lib/OrdersContext";
import { formatRupiah, warnaStatus } from "../lib/format";
import { useToast } from "../lib/toast";
import Modal from "../components/Modal";

const semuaStatus: StatusPesanan[] = [
  "Menunggu Konfirmasi",
  "Siap Diambil",
  "Selesai",
  "Dibatalkan",
];

export default function Orders() {
  const { pesanan, updateStatusPesanan, terimaSemuaPesanan } = useOrders();
  const { showToast } = useToast();
  const navigate = useNavigate();
  const [filter, setFilter] = useState<"Semua" | StatusPesanan>("Semua");
  const [terpilih, setTerpilih] = useState<Pesanan | null>(null);

  function ubahStatus(id: string, status: StatusPesanan) {
    const res = updateStatusPesanan(id, status);
    setTerpilih((prev) =>
      prev && prev.id === id
        ? { ...prev, status, kodeTiket: res.ticketCode || prev.kodeTiket }
        : prev
    );
    if (status === "Siap Diambil") {
      showToast("Pesanan disetujui! Kode & QR pengambilan telah dikirim ke pembeli.", "success");
    } else {
      showToast(`Status ${id} diperbarui menjadi "${status}".`, "success");
    }
  }

  const pesananTampil =
    filter === "Semua" ? pesanan : pesanan.filter((p) => p.status === filter);

  const tabCounts: Record<string, number> = {
    Semua: pesanan.length,
    "Menunggu Konfirmasi": pesanan.filter((p) => p.status === "Menunggu Konfirmasi").length,
    "Siap Diambil": pesanan.filter((p) => p.status === "Siap Diambil").length,
    Selesai: pesanan.filter((p) => p.status === "Selesai").length,
    Dibatalkan: pesanan.filter((p) => p.status === "Dibatalkan").length,
  };

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-extrabold text-ink">Pesanan Masuk</h1>
          <p className="text-xs sm:text-sm text-ink-soft mt-1">
            Konfirmasi pesanan masuk, terbitkan tiket pengambilan, dan terima bayar tunai di toko.
          </p>
        </div>
        {tabCounts["Menunggu Konfirmasi"] > 0 && (
          <button
            type="button"
            onClick={() => {
              const count = terimaSemuaPesanan();
              if (count > 0) showToast(`${count} pesanan berhasil disetujui!`, "success");
            }}
            className="px-3.5 py-2 rounded-xl bg-primary text-white text-xs font-bold hover:bg-primary-dark transition"
          >
            Terima Semua ({tabCounts["Menunggu Konfirmasi"]})
          </button>
        )}
      </div>

      <div className="flex flex-wrap gap-2">
        {(["Semua", ...semuaStatus] as const).map((s) => (
          <button
            key={s}
            type="button"
            onClick={() => setFilter(s as "Semua" | StatusPesanan)}
            className={`px-3.5 py-2 rounded-full text-xs font-bold border transition ${
              filter === s
                ? "bg-primary text-white border-primary"
                : "bg-white text-ink-soft border-neutral-soft hover:border-primary hover:text-primary"
            }`}
          >
            {s} ({tabCounts[s] ?? 0})
          </button>
        ))}
      </div>

      {/* Tampilan Kartu Mobile & Tablet/Laptop Kecil (tanpa scroll samping) */}
      <div className="space-y-3 xl:hidden">
        {pesananTampil.map((p) => (
          <div
            key={p.id}
            className="bg-white rounded-2xl border border-neutral-soft p-4 space-y-3"
          >
            <div className="flex items-start justify-between gap-2 pb-2.5 border-b border-cream">
              <div>
                <Link to={`/orders/${encodeURIComponent(p.id)}`} className="text-xs font-extrabold text-ink hover:text-primary">
                  {p.id}
                </Link>
                <p className="text-[11px] text-ink-soft">{p.pembeli} · {p.tanggal}</p>
              </div>
              <span
                className={`px-2.5 py-1 rounded-full text-[11px] font-bold whitespace-nowrap shrink-0 ${warnaStatus(p.status)}`}
              >
                {p.status}
              </span>
            </div>
            <div>
              <p className="text-sm font-extrabold text-ink">
                {p.produk} ×{p.jumlah}
              </p>
              <p className="text-xs text-ink-soft mt-0.5">
                Batas ambil: <strong>{p.batasAmbil}</strong> · Tunai:{" "}
                <strong className="text-primary">{formatRupiah(p.total)}</strong>
              </p>
              {p.status === "Selesai" && p.kodeTiket !== "-" && (
                <p className="text-xs font-extrabold text-primary mt-1">
                  Terverifikasi: {p.kodeTiket}
                </p>
              )}
            </div>
            <div className="flex gap-2">
              {p.status === "Menunggu Konfirmasi" && (
                <button
                  type="button"
                  onClick={() => ubahStatus(p.id, "Siap Diambil")}
                  className="flex-1 px-3 py-2.5 rounded-xl bg-primary text-white text-xs font-bold leading-tight whitespace-nowrap hover:bg-primary-dark transition"
                >
                  Setujui Pesanan
                </button>
              )}
              {p.status === "Siap Diambil" && (
                <button
                  type="button"
                  onClick={() => navigate("/tickets")}
                  className="flex-1 px-3 py-2.5 rounded-xl bg-primary text-white text-xs font-bold leading-tight whitespace-nowrap hover:bg-primary-dark transition"
                >
                  Scan QR / Verifikasi
                </button>
              )}
              <button
                type="button"
                onClick={() => navigate(`/orders/${encodeURIComponent(p.id)}`)}
                className="flex-1 px-3 py-2.5 rounded-xl border border-neutral-soft text-xs font-bold leading-tight whitespace-nowrap hover:border-primary"
              >
                Detail
              </button>
            </div>
          </div>
        ))}
        {pesananTampil.length === 0 && (
          <div className="bg-white rounded-2xl border border-neutral-soft p-6 text-center text-sm text-ink-soft">
            Tidak ada pesanan pada filter ini.
          </div>
        )}
      </div>

      {/* Tampilan Tabel Desktop Lebar */}
      <div className="hidden xl:block bg-white rounded-2xl overflow-hidden border-2 border-[#C4C0B8]">
        <table className="w-full text-sm border-collapse">
          <thead className="bg-cream text-ink-soft text-left text-xs font-bold uppercase tracking-wide">
            <tr>
              <th className="border border-[#C4C0B8] px-5 py-3.5">Pesanan</th>
              <th className="border border-[#C4C0B8] px-4 py-3.5">Pembeli</th>
              <th className="border border-[#C4C0B8] px-4 py-3.5">Menu</th>
              <th className="border border-[#C4C0B8] px-4 py-3.5">Kode Tiket</th>
              <th className="border border-[#C4C0B8] px-4 py-3.5">Tunai</th>
              <th className="border border-[#C4C0B8] px-4 py-3.5">Status</th>
              <th className="border border-[#C4C0B8] px-5 py-3.5 text-right">Aksi</th>
            </tr>
          </thead>
          <tbody>
            {pesananTampil.map((p) => (
              <tr key={p.id} className="hover:bg-cream/60">
                <td className="border border-[#C4C0B8] px-5 py-3.5">
                  <Link
                    to={`/orders/${encodeURIComponent(p.id)}`}
                    className="font-bold text-ink hover:text-primary hover:underline"
                  >
                    {p.id}
                  </Link>
                  <p className="text-[11px] text-ink-soft">{p.tanggal}</p>
                </td>
                <td className="border border-[#C4C0B8] px-4 py-3.5 text-ink-soft">{p.pembeli}</td>
                <td className="border border-[#C4C0B8] px-4 py-3.5 text-ink-soft">
                  {p.produk} <span className="font-bold">×{p.jumlah}</span>
                </td>
                <td className="border border-[#C4C0B8] px-4 py-3.5 font-semibold text-ink-soft">
                  {p.status === "Selesai" && p.kodeTiket !== "-"
                    ? p.kodeTiket
                    : p.status === "Siap Diambil"
                    ? "Dipegang pembeli"
                    : "-"}
                </td>
                <td className="border border-[#C4C0B8] px-4 py-3.5 font-bold text-ink">
                  {formatRupiah(p.total)}
                </td>
                <td className="border border-[#C4C0B8] px-4 py-3.5">
                  <span
                    className={`px-2.5 py-1 rounded-full text-[11px] font-bold whitespace-nowrap shrink-0 ${warnaStatus(p.status)}`}
                  >
                    {p.status}
                  </span>
                </td>
                <td className="border border-[#C4C0B8] px-5 py-3.5 text-right whitespace-nowrap space-x-2">
                  {p.status === "Menunggu Konfirmasi" && (
                    <button
                      type="button"
                      onClick={() => ubahStatus(p.id, "Siap Diambil")}
                      className="text-xs font-bold text-success hover:underline"
                    >
                      Setujui
                    </button>
                  )}
                  {p.status === "Siap Diambil" && (
                    <button
                      type="button"
                      onClick={() => navigate("/tickets")}
                      className="text-xs font-bold text-primary hover:underline"
                    >
                      Verifikasi
                    </button>
                  )}
                  <button
                    type="button"
                    onClick={() => setTerpilih(p)}
                    className="text-xs font-bold text-ink-soft hover:text-primary hover:underline"
                  >
                    Ringkas
                  </button>
                  <Link
                    to={`/orders/${encodeURIComponent(p.id)}`}
                    className="text-xs font-bold text-primary hover:underline"
                  >
                    Detail
                  </Link>
                </td>
              </tr>
            ))}
            {pesananTampil.length === 0 && (
              <tr>
                <td colSpan={7} className="border border-[#C4C0B8] px-5 py-10 text-center text-ink-soft">
                  Tidak ada pesanan pada filter ini.
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>

      <Modal open={!!terpilih} onClose={() => setTerpilih(null)} title="Ringkasan Pesanan">
        {terpilih && (
          <div className="space-y-4">
            <div className="grid grid-cols-2 gap-3 text-sm bg-cream rounded-xl p-4 border border-neutral-soft">
              <div>
                <p className="text-xs text-ink-soft">ID Pesanan</p>
                <p className="font-bold text-ink">{terpilih.id}</p>
              </div>
              <div>
                <p className="text-xs text-ink-soft">Pembeli</p>
                <p className="font-bold text-ink">{terpilih.pembeli}</p>
              </div>
              <div>
                <p className="text-xs text-ink-soft">Menu Surplus</p>
                <p className="font-bold text-ink">
                  {terpilih.produk} ×{terpilih.jumlah}
                </p>
              </div>
              <div>
                <p className="text-xs text-ink-soft">Batas Ambil</p>
                <p className="font-bold text-ink">{terpilih.batasAmbil}</p>
              </div>
              <div>
                <p className="text-xs text-ink-soft">Status Tiket</p>
                <p className="font-bold text-ink">
                  {terpilih.status === "Selesai" && terpilih.kodeTiket !== "-"
                    ? `Terverifikasi (${terpilih.kodeTiket})`
                    : terpilih.status === "Siap Diambil"
                    ? "Kode dipegang pembeli"
                    : "-"}
                </p>
              </div>
              <div>
                <p className="text-xs text-ink-soft">Bayar Tunai di Toko</p>
                <p className="font-extrabold text-primary">
                  {formatRupiah(terpilih.total)}
                </p>
              </div>
            </div>

            <div>
              <p className="text-xs font-bold text-ink mb-2">Ubah Status Pesanan</p>
              <div className="flex flex-wrap gap-2">
                {semuaStatus.map((s) => (
                  <button
                    key={s}
                    type="button"
                    onClick={() => ubahStatus(terpilih.id, s)}
                    className={`px-3 py-1.5 rounded-xl text-xs font-bold border transition ${
                      terpilih.status === s
                        ? "bg-primary text-white border-primary"
                        : "bg-white text-ink border-neutral-soft hover:border-primary"
                    }`}
                  >
                    {s}
                  </button>
                ))}
              </div>
            </div>
          </div>
        )}
      </Modal>
    </div>
  );
}
