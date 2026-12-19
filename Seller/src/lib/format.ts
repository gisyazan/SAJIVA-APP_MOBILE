import type { StatusPesanan } from "../data/dummy";

export function formatRupiah(angka: number): string {
  return "Rp " + Number(angka || 0).toLocaleString("id-ID");
}

export function warnaStatus(status: StatusPesanan): string {
  switch (status) {
    case "Menunggu Konfirmasi":
    case "Siap Diambil":
      return "bg-primary-light text-primary";
    case "Selesai":
      return "bg-cream text-ink border border-neutral-soft";
    case "Dibatalkan":
      return "bg-danger-soft text-danger";
    default:
      return "bg-cream text-ink-soft";
  }
}
