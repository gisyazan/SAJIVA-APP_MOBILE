import { useState, useEffect } from "react";
import { Link } from "react-router-dom";
import type { Produk, Kategori } from "../lib/produk";
import {
  ambilVendorId,
  ambilProduk,
  ambilKategori,
  tambahProduk,
  updateProduk,
  hapusProduk,
  uploadGambar,
} from "../lib/produk";
import { useAuth } from "../lib/AuthContext";
import { useToast } from "../lib/toast";
import { formatRupiah } from "../lib/format";
import Modal from "../components/Modal";
import ProdukForm, { type ProdukFormValues } from "../components/ProdukForm";

export default function Products() {
  const { user } = useAuth();
  const { showToast } = useToast();
  const [produk, setProduk] = useState<Produk[]>([]);
  const [kategori, setKategori] = useState<Kategori[]>([]);
  const [vendorId, setVendorId] = useState<string | null>(null);
  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState<Produk | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<Produk | null>(null);
  const [saving, setSaving] = useState(false);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState<"Semua" | "Aktif" | "Stok Habis">("Semua");

  useEffect(() => {
    if (!user?.id) return;
    (async () => {
      setLoading(true);
      const vid = await ambilVendorId(user.id);
      setVendorId(vid);
      if (vid) {
        const [list, kat] = await Promise.all([
          ambilProduk(vid),
          ambilKategori(),
        ]);
        setProduk(list);
        setKategori(kat);
      }
      setLoading(false);
    })();
  }, [user?.id, user?.vendorId]);

  async function refresh(vid: string) {
    const list = await ambilProduk(vid);
    setProduk(list);
  }

  function handleTambah() {
    setEditing(null);
    setModalOpen(true);
  }

  function handleEdit(p: Produk) {
    setEditing(p);
    setModalOpen(true);
  }

  async function handleSave(data: ProdukFormValues) {
    if (!vendorId || !user?.id) {
      showToast("Profil toko belum siap. Silakan atur Profil Toko dahulu.", "error");
      return;
    }

    setSaving(true);
    const uploadedUrls: string[] = [];
    for (const file of data.imageFiles) {
      const up = await uploadGambar("product-images", user.id, file);
      if (!up.ok) {
        setSaving(false);
        showToast("Gagal upload foto produk: " + up.error, "error");
        return;
      }
      if (up.url) uploadedUrls.push(up.url);
    }
    const finalImageUrls = [...data.existingImageUrls, ...uploadedUrls].slice(0, 5);
    const finalImageUrl = finalImageUrls[0] ?? null;

    const payload = {
      name: data.name,
      description: data.description,
      price: data.price,
      original_price: data.original_price,
      stock: data.stock,
      pickup_deadline: data.pickup_deadline || null,
      category_id: data.category_id,
      image_url: finalImageUrl,
      image_urls: finalImageUrls,
      is_available: data.stock > 0,
    };

    if (editing) {
      const res = await updateProduk(editing.id, payload);
      setSaving(false);
      if (!res.ok) {
        showToast("Gagal memperbarui produk: " + res.error, "error");
        return;
      }
      showToast("Produk berhasil diperbarui!", "success");
    } else {
      const res = await tambahProduk({
        vendor_id: vendorId,
        ...payload,
      });
      setSaving(false);
      if (!res.ok) {
        showToast("Gagal menambah produk: " + res.error, "error");
        return;
      }
      showToast("Produk baru berhasil ditambahkan ke etalase!", "success");
    }

    await refresh(vendorId);
    setModalOpen(false);
  }

  async function confirmDelete() {
    if (!deleteTarget) return;
    const res = await hapusProduk(deleteTarget.id);
    if (!res.ok) {
      showToast("Gagal menghapus produk: " + res.error, "error");
      return;
    }
    showToast(`Produk "${deleteTarget.name}" dihapus.`, "info");
    setDeleteTarget(null);
    if (vendorId) await refresh(vendorId);
  }

  const produkTampil = produk.filter((p) => {
    const q = search.trim().toLowerCase();
    const matchSearch =
      !q ||
      p.name.toLowerCase().includes(q) ||
      (p.description ?? "").toLowerCase().includes(q) ||
      (p.categories?.name ?? "").toLowerCase().includes(q);
    const isAktif = p.is_available && p.stock > 0;
    if (statusFilter === "Aktif" && !isAktif) return false;
    if (statusFilter === "Stok Habis" && isAktif) return false;
    return matchSearch;
  });

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-extrabold text-ink">Produk Surplus</h1>
          <p className="text-xs sm:text-sm text-ink-soft mt-1">
            Kelola makanan surplus yang langsung tampil di katalog Pembeli SAJIVA.
          </p>
        </div>
        <button
          type="button"
          onClick={handleTambah}
          disabled={!vendorId}
          className="px-4 py-2.5 rounded-xl bg-primary text-white text-xs sm:text-sm font-bold hover:bg-primary-dark transition disabled:opacity-50"
        >
          + Tambah Produk
        </button>
      </div>

      {loading && (
        <div className="bg-white rounded-2xl border border-neutral-soft p-6 text-sm text-ink-soft">
          Memuat produk toko...
        </div>
      )}

      {!loading && !vendorId && (
        <div className="rounded-2xl bg-danger-soft border border-red-200 p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-sm text-danger">
          <span>Toko Anda belum terdaftar di tabel vendors. Silakan lengkapi Profil Toko.</span>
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
          <div className="flex flex-col sm:flex-row gap-3 items-stretch sm:items-center justify-between">
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Cari menu di etalase..."
              className="w-full sm:max-w-xs border border-neutral-soft rounded-xl px-3.5 py-2 text-sm bg-white text-ink focus:outline-none focus:border-primary focus:ring-2 focus:ring-primary/15"
            />
            <div className="flex flex-wrap gap-2">
              {(["Semua", "Aktif", "Stok Habis"] as const).map((st) => (
                <button
                  key={st}
                  type="button"
                  onClick={() => setStatusFilter(st)}
                  className={`px-3.5 py-1.5 rounded-full text-xs font-bold border transition ${
                    statusFilter === st
                      ? "bg-primary text-white border-primary"
                      : "bg-white text-ink-soft border-neutral-soft hover:border-primary hover:text-primary"
                  }`}
                >
                  {st}
                </button>
              ))}
            </div>
          </div>

          <div className="space-y-3 xl:hidden">
            {produkTampil.length === 0 && (
              <div className="bg-white rounded-2xl border border-neutral-soft p-6 text-center text-sm text-ink-soft">
                Belum ada menu surplus yang cocok.
              </div>
            )}
            {produkTampil.map((p) => (
              <div
                key={p.id}
                className="bg-white rounded-2xl border border-neutral-soft p-3.5 space-y-3"
              >
                <div className="flex gap-3">
                  <div className="w-20 aspect-4/3 rounded-xl overflow-hidden bg-[#EFEAE4] border border-neutral-soft shrink-0 flex items-center justify-center">
                    {p.image_url ? (
                      <img
                        src={p.image_url}
                        alt={p.name}
                        className="w-full h-full object-cover block"
                      />
                    ) : (
                      <span className="text-[10px] font-bold text-ink-soft">Foto</span>
                    )}
                  </div>
                  <div className="min-w-0 flex-1">
                    <div className="flex items-start justify-between gap-2">
                      <p className="font-bold text-sm text-ink leading-snug">{p.name}</p>
                      <span
                        className={`px-2 py-0.5 rounded-full text-[10px] font-bold border shrink-0 ${
                          p.is_available && p.stock > 0
                            ? "bg-cream border-neutral-soft text-ink"
                            : "bg-white border-neutral-soft text-ink-soft"
                        }`}
                      >
                        {p.is_available && p.stock > 0 ? `Sisa ${p.stock}` : "Habis"}
                      </span>
                    </div>
                    <p className="text-[11px] text-ink-soft mt-0.5">
                      {p.categories?.name ?? "-"}
                    </p>
                    <div className="flex items-baseline gap-2 mt-1">
                      <p className="text-sm font-extrabold text-primary">
                        {formatRupiah(p.price)}
                      </p>
                      {p.original_price && p.original_price > p.price ? (
                        <span className="text-xs text-ink-soft line-through">
                          {formatRupiah(p.original_price)}
                        </span>
                      ) : null}
                    </div>
                  </div>
                </div>
                <div className="flex gap-2">
                  <button
                    type="button"
                    onClick={() => handleEdit(p)}
                    className="flex-1 py-2 rounded-xl border border-neutral-soft text-xs font-bold text-ink hover:border-primary"
                  >
                    Edit Menu
                  </button>
                  <button
                    type="button"
                    onClick={() => setDeleteTarget(p)}
                    className="px-4 py-2 rounded-xl border border-red-200 text-xs font-bold text-danger"
                  >
                    Hapus
                  </button>
                </div>
              </div>
            ))}
          </div>

          <div className="hidden xl:block bg-white rounded-2xl overflow-hidden border border-neutral-soft">
          <table className="w-full text-sm">
            <thead className="bg-cream text-ink-soft text-left text-xs font-bold uppercase tracking-wide border-b border-neutral-soft">
              <tr>
                <th className="px-5 py-3.5">Produk</th>
                <th className="px-4 py-3.5">Kategori</th>
                <th className="px-4 py-3.5">Harga Surplus</th>
                <th className="px-4 py-3.5">Stok</th>
                <th className="px-4 py-3.5">Status</th>
                <th className="px-5 py-3.5 text-right">Aksi</th>
              </tr>
            </thead>
            <tbody>
              {produkTampil.length === 0 && (
                <tr>
                  <td colSpan={6} className="px-5 py-10 text-center text-ink-soft">
                    Belum ada menu surplus yang cocok.
                  </td>
                </tr>
              )}
              {produkTampil.map((p) => (
                <tr
                  key={p.id}
                  className="border-t border-cream hover:bg-cream/60 transition"
                >
                  <td className="px-5 py-3.5">
                    <div className="flex items-center gap-3">
                      <div className="w-16 aspect-4/3 rounded-lg overflow-hidden bg-[#EFEAE4] border border-neutral-soft shrink-0 flex items-center justify-center">
                        {p.image_url ? (
                          <img
                            src={p.image_url}
                            alt={p.name}
                            className="w-full h-full object-cover block"
                          />
                        ) : (
                          <span className="text-[10px] font-bold text-ink-soft">
                            Foto
                          </span>
                        )}
                      </div>
                      <div className="min-w-0">
                        <p className="font-bold text-ink truncate">{p.name}</p>
                        <p className="text-xs text-ink-soft line-clamp-1">
                          {p.description || "Menu surplus layak konsumsi"}
                        </p>
                      </div>
                    </div>
                  </td>
                  <td className="px-4 py-3.5 text-xs font-semibold text-ink-soft">
                    {p.categories?.name ?? "-"}
                  </td>
                  <td className="px-4 py-3.5">
                    <div className="font-extrabold text-primary">
                      {formatRupiah(p.price)}
                    </div>
                    {p.original_price && p.original_price > p.price ? (
                      <div className="text-[11px] text-ink-soft line-through">
                        {formatRupiah(p.original_price)}
                      </div>
                    ) : null}
                  </td>
                  <td className="px-4 py-3.5 font-bold text-ink">{p.stock}</td>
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
                  <td className="px-5 py-3.5 text-right whitespace-nowrap space-x-3">
                    <button
                      type="button"
                      onClick={() => handleEdit(p)}
                      className="text-xs font-bold text-primary hover:underline"
                    >
                      Edit
                    </button>
                    <button
                      type="button"
                      onClick={() => setDeleteTarget(p)}
                      className="text-xs font-bold text-danger hover:underline"
                    >
                      Hapus
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        </>
      )}

      <Modal
        open={modalOpen}
        onClose={() => !saving && setModalOpen(false)}
        title={editing ? "Edit Produk Surplus" : "Tambah Produk Baru"}
        subtitle="Produk yang tersedia langsung muncul di katalog Pembeli SAJIVA"
      >
        <ProdukForm
          key={editing?.id ?? "new"}
          initial={editing}
          kategori={kategori}
          saving={saving}
          onSave={handleSave}
          onCancel={() => setModalOpen(false)}
        />
      </Modal>

      <Modal
        open={!!deleteTarget}
        onClose={() => setDeleteTarget(null)}
        title="Hapus Produk?"
      >
        <p className="text-sm text-ink-soft mb-5">
          Yakin ingin menghapus <strong>{deleteTarget?.name}</strong> dari etalase toko Anda?
        </p>
        <div className="flex justify-end gap-2.5">
          <button
            type="button"
            onClick={() => setDeleteTarget(null)}
            className="px-4 py-2 rounded-xl border border-neutral-soft text-xs font-bold text-ink hover:border-primary"
          >
            Batal
          </button>
          <button
            type="button"
            onClick={confirmDelete}
            className="px-4 py-2 rounded-xl bg-danger text-white text-xs font-bold hover:brightness-95"
          >
            Ya, Hapus
          </button>
        </div>
      </Modal>
    </div>
  );
}
