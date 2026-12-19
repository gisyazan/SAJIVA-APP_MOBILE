import { useEffect, useRef, useState, type FormEvent } from "react";
import { useSearchParams } from "react-router-dom";
import { Html5QrcodeScanner, Html5QrcodeScanType } from "html5-qrcode";
import { type Tiket } from "../data/dummy";
import { useOrders } from "../lib/OrdersContext";
import { formatRupiah } from "../lib/format";
import { useToast } from "../lib/toast";

const SCANNER_ID = "sajiva-qr-reader";

export default function Scanner() {
  const { tiket: daftarTiketState, validasiTiket } = useOrders();
  const { showToast } = useToast();
  const [searchParams, setSearchParams] = useSearchParams();

  const [kodeInput, setKodeInput] = useState(() => searchParams.get("code") ?? "");
  const [cameraOpen, setCameraOpen] = useState(false);
  const [cameraError, setCameraError] = useState("");
  const scannerRef = useRef<Html5QrcodeScanner | null>(null);

  const [hasil, setHasil] = useState<{
    status: "sukses" | "gagal" | "info";
    pesan: string;
    tiket?: Tiket;
  } | null>(null);

  useEffect(() => {
    const codeParam = searchParams.get("code");
    if (codeParam) {
      setKodeInput(codeParam.toUpperCase());
    }
  }, [searchParams]);

  async function prosesValidasi(rawKode: string) {
    const res = await validasiTiket(rawKode);
    setHasil(res);
    if (res.status === "sukses") {
      showToast(`Tiket ${res.tiket?.kodeTiket || ""} berhasil diverifikasi!`, "success");
    }
  }

  useEffect(() => {
    if (!cameraOpen) {
      const s = scannerRef.current;
      scannerRef.current = null;
      if (s) {
        s.clear().catch(() => {});
      }
      return;
    }

    let cancelled = false;
    const timer = setTimeout(() => {
      const el = document.getElementById(SCANNER_ID);
      if (!el || cancelled || scannerRef.current) return;

      const config = {
        fps: 10,
        qrbox: (w: number, h: number) => {
          const ukuran = Math.max(160, Math.floor(Math.min(w, h) * 0.72));
          return { width: ukuran, height: ukuran };
        },
        rememberLastUsedCamera: true,
        supportedScanTypes: [Html5QrcodeScanType.SCAN_TYPE_CAMERA],
      };

      try {
        const scanner = new Html5QrcodeScanner(SCANNER_ID, config, false);
        scannerRef.current = scanner;
        scanner.render(
          (decodedText) => {
            if (!cancelled) {
              const clean = decodedText.trim().toUpperCase();
              setKodeInput(clean);
              prosesValidasi(clean);
              setCameraOpen(false);
            }
          },
          (errorMessage) => {
            if (cancelled) return;
            if (
              errorMessage.includes("permission") ||
              errorMessage.includes("denied")
            ) {
              setCameraError(
                "Izin kamera ditolak. Berikan akses kamera di browser atau ketik kode SJV- secara manual."
              );
            } else if (
              errorMessage.includes("NotFoundError") ||
              errorMessage.includes("IndexSizeError")
            ) {
              setCameraError("Kamera tidak ditemukan pada perangkat ini.");
            }
          }
        );
      } catch {
        setCameraError("Gagal memulai pemindai kamera QR.");
      }
    }, 100);

    return () => {
      cancelled = true;
      clearTimeout(timer);
      const s = scannerRef.current;
      scannerRef.current = null;
      if (s) {
        s.clear().catch(() => {});
      }
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [cameraOpen]);

  function handleSubmit(e: FormEvent) {
    e.preventDefault();
    setCameraError("");
    prosesValidasi(kodeInput);
    setKodeInput("");
    if (searchParams.has("code")) setSearchParams({});
  }

  const alertTone =
    hasil?.status === "sukses"
      ? "bg-success-soft text-success border-green-200"
      : hasil?.status === "gagal"
      ? "bg-danger-soft text-danger border-red-200"
      : "bg-primary-light text-primary border-[#F7DFD5]";

  return (
    <div className="space-y-5">
      <div>
        <h1 className="text-2xl font-extrabold text-ink">
          Verifikasi QR &amp; Kode Tiket
        </h1>
        <p className="text-xs sm:text-sm text-ink-soft mt-1">
          Pindai QR Code atau ketik kode unik berawalan <strong>SJV-</strong> dari halaman Pesanan pembeli saat serah terima di toko.
        </p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 items-start">
        <div className="bg-white rounded-2xl border border-neutral-soft p-5 sm:p-6 space-y-4">
          <div className="rounded-xl bg-cream border border-neutral-soft p-4">
            <p className="text-xs font-bold uppercase tracking-wide text-primary">
              Pemindai QR &amp; Validasi Manual
            </p>
            <p className="text-xs text-ink-soft mt-1 leading-relaxed">
              Scan QR Code pada tiket pembeli atau ketik kode <strong>SJV-</strong>, lalu terima pembayaran tunai langsung di tempat tanpa biaya admin.
            </p>
          </div>

          <form onSubmit={handleSubmit} className="space-y-3">
            <label className="block text-xs font-bold text-ink">
              Kode Tiket Pengambilan
            </label>
            <div className="flex flex-col sm:flex-row gap-2.5">
              <input
                type="text"
                value={kodeInput}
                onChange={(e) => setKodeInput(e.target.value.toUpperCase())}
                placeholder="SJV-XXXX-XX"
                className="flex-1 border border-neutral-soft rounded-xl px-4 py-3 text-sm font-bold tracking-wider uppercase bg-white text-ink focus:outline-none focus:border-primary focus:ring-2 focus:ring-primary/15"
              />
              <button
                type="submit"
                className="px-5 py-3 rounded-xl bg-primary text-white text-xs sm:text-sm font-bold hover:bg-primary-dark transition shrink-0"
              >
                Verifikasi Kode
              </button>
            </div>
          </form>

          <div className="relative flex items-center justify-center py-0.5">
            <div className="border-t border-neutral-soft w-full" />
            <span className="bg-white px-3 text-[11px] font-semibold text-ink-soft">
              atau
            </span>
            <div className="border-t border-neutral-soft w-full" />
          </div>

          <button
            type="button"
            onClick={() => {
              setCameraError("");
              setCameraOpen((prev) => !prev);
            }}
            className="w-full py-2.5 px-4 rounded-xl border border-neutral-soft bg-cream text-ink text-xs sm:text-sm font-bold hover:border-primary hover:text-primary transition flex items-center justify-center gap-2"
          >
            <svg viewBox="0 0 24 24" className="w-4 h-4" fill="none" stroke="currentColor" strokeWidth={1.9} strokeLinecap="round" strokeLinejoin="round">
              <path d="M3 7V5a2 2 0 0 1 2-2h2" />
              <path d="M17 3h2a2 2 0 0 1 2 2v2" />
              <path d="M21 17v2a2 2 0 0 1-2 2h-2" />
              <path d="M7 21H5a2 2 0 0 1-2-2v-2" />
              <rect x="7" y="7" width="4" height="4" rx="0.5" />
              <rect x="13" y="7" width="4" height="4" rx="0.5" />
              <rect x="7" y="13" width="4" height="4" rx="0.5" />
              <path d="M14 14h3v3" />
            </svg>
            <span>{cameraOpen ? "Tutup Pemindai QR Code" : "Buka Pemindai QR Code"}</span>
          </button>

          {cameraOpen && (
            <div className="rounded-xl border border-neutral-soft bg-cream p-3">
              <div id={SCANNER_ID} className="w-full overflow-hidden rounded-lg" />
              {cameraError && (
                <p className="text-xs font-semibold text-danger mt-2 text-center">
                  {cameraError}
                </p>
              )}
            </div>
          )}

          {hasil && (
            <div className={`rounded-xl border px-4 py-3.5 text-xs sm:text-sm font-bold space-y-2 ${alertTone}`}>
              <p>{hasil.pesan}</p>
              {hasil.tiket && (
                <div className="pt-2 border-t border-black/10 text-xs font-semibold text-ink space-y-1">
                  <div className="flex justify-between">
                    <span>Pembeli</span>
                    <strong>{hasil.tiket.pembeli}</strong>
                  </div>
                  <div className="flex justify-between">
                    <span>Pesanan</span>
                    <strong>
                      {hasil.tiket.produk} ×{hasil.tiket.jumlah}
                    </strong>
                  </div>
                  <div className="flex justify-between">
                    <span>Bayar Tunai di Toko</span>
                    <strong className="text-primary">
                      {formatRupiah(hasil.tiket.totalBayar)}
                    </strong>
                  </div>
                </div>
              )}
            </div>
          )}
        </div>

        <div className="bg-white rounded-2xl border border-neutral-soft p-5 sm:p-6">
          <div className="flex items-center justify-between mb-4">
            <h2 className="text-base font-extrabold text-ink">
              Daftar Pengambilan Toko
            </h2>
            <span className="text-[11px] font-semibold text-ink-soft">
              {daftarTiketState.length} Pesanan
            </span>
          </div>
          <div className="space-y-3">
            {daftarTiketState.map((t) => {
              const isVerified = t.status === "Sudah Digunakan";
              const isExpired = t.status === "Kadaluarsa";
              return (
                <div
                  key={t.kodeTiket}
                  className="p-3.5 rounded-xl bg-cream border border-neutral-soft flex flex-col sm:flex-row sm:items-center justify-between gap-2.5"
                >
                  <div className="min-w-0">
                    <div className="flex items-center gap-2 flex-wrap">
                      <span
                        className={`text-sm font-extrabold tracking-wide ${
                          isVerified ? "line-through text-ink-soft" : "text-ink"
                        }`}
                      >
                        {isVerified ? t.kodeTiket : t.idPesanan}
                      </span>
                      {isVerified ? (
                        <span className="text-[11px] font-semibold text-ink-soft">
                          {t.idPesanan}
                        </span>
                      ) : (
                        <span className="text-[11px] font-semibold text-ink-soft">
                          · Kode dipegang pembeli
                        </span>
                      )}
                    </div>
                    <p className="text-xs text-ink-soft mt-0.5">
                      {t.pembeli} · {t.produk} ×{t.jumlah}
                    </p>
                    <p className="text-[11px] font-bold text-primary mt-0.5">
                      {formatRupiah(t.totalBayar)} · Ambil {t.batasAmbil}
                    </p>
                  </div>

                  <div className="flex items-center gap-2 shrink-0">
                    <span
                      className={`px-2.5 py-1 rounded-full text-[11px] font-bold border ${
                        t.status === "Aktif"
                          ? "bg-primary-light border-[#F7DFD5] text-primary"
                          : isExpired
                          ? "bg-white border-neutral-soft text-ink-soft"
                          : "bg-white border-neutral-soft text-ink"
                      }`}
                    >
                      {t.status === "Aktif" ? "Menunggu Scan / Kode" : t.status}
                    </span>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      </div>
    </div>
  );
}
