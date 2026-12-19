import { Link, useNavigate, useParams } from "react-router-dom";
import { useOrders } from "../lib/OrdersContext";
import { formatRupiah, warnaStatus } from "../lib/format";
import { useToast } from "../lib/toast";

export default function OrderDetail() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const { pesanan, updateStatusPesanan } = useOrders();
  const { showToast } = useToast();

  const decodedId = id ? decodeURIComponent(id) : "";
  const order = pesanan.find(
    (p) => p.id === decodedId || p.id.replace("#", "") === decodedId
  );

  if (!order) {
    return (
      <div className="space-y-4">
        <Link
          to="/orders"
          className="inline-flex items-center gap-1.5 text-xs sm:text-sm font-bold text-ink-soft hover:text-primary transition"
        >
          ← Kembali ke Pesanan Masuk
        </Link>
        <div className="bg-white rounded-2xl border border-neutral-soft p-8 text-center text-sm text-ink-soft">
          Pesanan tidak ditemukan.
        </div>
      </div>
    );
  }

  function handleStatus(nextStatus: "Siap Diambil" | "Dibatalkan") {
    if (!order) return;
    updateStatusPesanan(order.id, nextStatus);
    if (nextStatus === "Siap Diambil") {
      showToast("Pesanan disetujui! Tiket & QR pengambilan telah dikirim ke pembeli.", "success");
    } else {
      showToast(`Pesanan ${order.id} dibatalkan.`, "info");
    }
  }

  return (
    <div className="space-y-5">
      <Link
        to="/orders"
        className="inline-flex items-center gap-1.5 text-xs sm:text-sm font-bold text-ink-soft hover:text-primary transition"
      >
        ← Kembali ke Pesanan Masuk
      </Link>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 items-start">
        <div className="lg:col-span-2 bg-white rounded-2xl border border-neutral-soft p-5 sm:p-6 space-y-5">
          <div className="flex flex-wrap items-center justify-between gap-3 pb-4 border-b border-cream">
            <div>
              <h1 className="text-xl font-extrabold text-ink">
                Pesanan {order.id}
              </h1>
              <p className="text-xs text-ink-soft mt-0.5">{order.tanggal}</p>
            </div>
            <span
              className={`px-3 py-1 rounded-full text-xs font-bold ${warnaStatus(
                order.status
              )}`}
            >
              {order.status}
            </span>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-sm">
            <div>
              <p className="text-xs text-ink-soft mb-0.5">Pembeli</p>
              <p className="font-bold text-ink">{order.pembeli}</p>
            </div>
            <div>
              <p className="text-xs text-ink-soft mb-0.5">No. HP / WhatsApp</p>
              <p className="font-bold text-ink">{order.noHp || "-"}</p>
            </div>
            <div>
              <p className="text-xs text-ink-soft mb-0.5">Batas Waktu Ambil</p>
              <p className="font-bold text-ink">{order.batasAmbil}</p>
            </div>
            <div>
              <p className="text-xs text-ink-soft mb-0.5">Metode Pembayaran</p>
              <span className="inline-flex px-2.5 py-0.5 rounded-full text-xs font-bold bg-cream text-ink border border-neutral-soft">
                Bayar Tunai di Toko
              </span>
            </div>
          </div>

          <div className="rounded-xl border border-neutral-soft bg-cream p-4 space-y-3">
            <div className="flex items-start justify-between gap-4">
              <div>
                <p className="font-extrabold text-ink text-sm">
                  {order.produk}
                </p>
                <p className="text-xs text-ink-soft mt-0.5">
                  Jumlah: {order.jumlah} porsi
                </p>
              </div>
              <p className="font-extrabold text-ink text-sm tabular-nums">
                {formatRupiah(order.total)}
              </p>
            </div>

            {order.catatan && order.catatan !== "-" && (
              <div className="pt-2.5 border-t border-neutral-soft text-xs text-ink-soft">
                <span className="font-bold text-ink">Catatan Pembeli:</span>{" "}
                {order.catatan}
              </div>
            )}

            <div className="pt-3 border-t border-neutral-soft flex items-center justify-between">
              <span className="text-xs sm:text-sm font-bold text-ink">
                Total Bayar di Tempat
              </span>
              <span className="text-base font-extrabold text-primary tabular-nums">
                {formatRupiah(order.total)}
              </span>
            </div>
          </div>
        </div>

        <div className="bg-white rounded-2xl border border-neutral-soft p-5 sm:p-6 space-y-4">
          <h2 className="text-sm font-extrabold text-ink">Tindakan Mitra</h2>

          {order.status === "Menunggu Konfirmasi" && (
            <>
              <div className="space-y-2.5">
                <button
                  type="button"
                  onClick={() => handleStatus("Siap Diambil")}
                  className="w-full py-2.5 px-4 rounded-xl bg-primary text-white text-xs sm:text-sm font-bold hover:bg-primary-dark transition"
                >
                  Setujui &amp; Terbitkan Kode SJV-
                </button>
                <button
                  type="button"
                  onClick={() => handleStatus("Dibatalkan")}
                  className="w-full py-2.5 px-4 rounded-xl border border-neutral-soft bg-white text-danger text-xs sm:text-sm font-bold hover:bg-danger-soft/50 transition"
                >
                  Tolak Pesanan
                </button>
              </div>
              <div className="rounded-xl bg-cream border border-neutral-soft p-3.5 text-xs text-ink-soft leading-relaxed">
                Saat pesanan disetujui, sistem menerbitkan kode tiket{" "}
                <strong className="text-ink">SJV-</strong> untuk diverifikasi
                ketika pembeli mengambil makanan di toko.
              </div>
            </>
          )}

          {order.status === "Siap Diambil" && (
            <>
              <div className="rounded-xl bg-cream border border-neutral-soft p-4 space-y-1">
                <p className="text-[11px] font-bold uppercase tracking-wide text-primary">
                  Menunggu Kedatangan Pembeli
                </p>
                <p className="text-xs text-ink-soft leading-relaxed">
                  QR Code dan kode tiket unik tersimpan di aplikasi Pembeli. Minta pembeli menunjukkannya saat pengambilan di toko.
                </p>
              </div>
              <button
                type="button"
                onClick={() => navigate("/tickets")}
                className="w-full py-2.5 px-4 rounded-xl bg-primary text-white text-xs sm:text-sm font-bold hover:bg-primary-dark transition"
              >
                Buka Scanner QR / Verifikasi →
              </button>
            </>
          )}

          {order.status !== "Menunggu Konfirmasi" &&
            order.status !== "Siap Diambil" && (
              <div className="rounded-xl bg-cream border border-neutral-soft p-4 text-xs text-ink-soft leading-relaxed space-y-1">
                <p>
                  Pesanan ini berstatus{" "}
                  <strong className="text-ink">{order.status}</strong>. Tidak ada
                  tindakan lanjutan yang diperlukan.
                </p>
                {order.status === "Selesai" && order.kodeTiket !== "-" && (
                  <p className="font-bold text-ink">
                    Kode terverifikasi: {order.kodeTiket}
                  </p>
                )}
              </div>
            )}
        </div>
      </div>
    </div>
  );
}
