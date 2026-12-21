import CategorySelect from "./CategorySelect";
import { useState, type ChangeEvent, type FormEvent } from "react";
import type { Produk, Kategori } from "../lib/produk";

const MAX_PHOTOS = 5;

type PhotoItem =
  | { kind: "existing"; url: string; preview: string }
  | { kind: "new"; file: File; preview: string };

export type ProdukFormValues = {
  name: string;
  description: string;
  price: number;
  original_price: number | null;
  stock: number;
  category_id: number | null;
  pickup_deadline: string;
  image_url: string | null;
  imageFile: File | null;
  existingImageUrls: string[];
  imageFiles: File[];
};

type ProdukFormProps = {
  initial?: Produk | null;
  kategori: Kategori[];
  saving?: boolean;
  onSave: (data: ProdukFormValues) => Promise<void> | void;
  onCancel: () => void;
};

function buildInitialPhotos(initial?: Produk | null): PhotoItem[] {
  const fromArray = Array.isArray(initial?.image_urls)
    ? initial!.image_urls.filter((u) => typeof u === "string" && u.trim().length > 0)
    : [];
  if (fromArray.length > 0) {
    return fromArray.slice(0, MAX_PHOTOS).map((u) => ({ kind: "existing", url: u, preview: u }));
  }
  if (initial?.image_url) {
    return [{ kind: "existing", url: initial.image_url, preview: initial.image_url }];
  }
  return [];
}

export default function ProdukForm({
  initial,
  kategori,
  saving = false,
  onSave,
  onCancel,
}: ProdukFormProps) {
  const [name, setName] = useState(initial?.name ?? "");
  const [description, setDescription] = useState(initial?.description ?? "");
  const [price, setPrice] = useState(initial?.price ?? 0);
  const [originalPrice, setOriginalPrice] = useState(initial?.original_price ?? 0);
  const [stock, setStock] = useState(initial?.stock ?? 0);
  const [pickupDeadline, setPickupDeadline] = useState(initial?.pickup_deadline ?? "");
  const [categoryId, setCategoryId] = useState<number | null>(
    initial?.category_id ?? null
  );
  const [photos, setPhotos] = useState<PhotoItem[]>(() => buildInitialPhotos(initial));
  const [urlDraft, setUrlDraft] = useState("");
  const [formErr, setFormErr] = useState("");

  function handleFileChange(e: ChangeEvent<HTMLInputElement>) {
    const selected = Array.from(e.target.files ?? []);
    e.target.value = "";
    if (!selected.length) return;

    const remaining = MAX_PHOTOS - photos.length;
    if (remaining <= 0) {
      setFormErr(`Maksimal ${MAX_PHOTOS} foto per produk.`);
      return;
    }

    const toAdd: PhotoItem[] = [];
    for (const file of selected) {
      if (toAdd.length >= remaining) {
        setFormErr(`Maksimal ${MAX_PHOTOS} foto per produk. Sebagian file tidak ditambahkan.`);
        break;
      }
      if (file.size > 5 * 1024 * 1024) {
        setFormErr("Ukuran setiap foto maksimal 5 MB.");
        continue;
      }
      toAdd.push({ kind: "new", file, preview: URL.createObjectURL(file) });
    }

    if (toAdd.length > 0) {
      if (selected.length <= remaining) setFormErr("");
      setPhotos((prev) => [...prev, ...toAdd].slice(0, MAX_PHOTOS));
    }
  }

  function handleAddUrl() {
    const clean = urlDraft.trim();
    if (!clean) return;
    if (photos.length >= MAX_PHOTOS) {
      setFormErr(`Maksimal ${MAX_PHOTOS} foto per produk.`);
      return;
    }
    if (!/^https?:\/\/.+/i.test(clean)) {
      setFormErr("URL foto harus diawali http:// atau https://");
      return;
    }
    setFormErr("");
    setPhotos((prev) => [...prev, { kind: "existing", url: clean, preview: clean }]);
    setUrlDraft("");
  }

  function handleRemovePhoto(idx: number) {
    setPhotos((prev) => prev.filter((_, i) => i !== idx));
    setFormErr("");
  }

  function handleSubmit(e: FormEvent) {
    e.preventDefault();
    setFormErr("");
    if (name.trim().length < 2) {
      setFormErr("Nama produk minimal 2 karakter.");
      return;
    }
    if (Number(price) < 0 || Number(stock) < 0 || Number(originalPrice) < 0) {
      setFormErr("Harga dan stok tidak boleh negatif.");
      return;
    }
    if (Number(originalPrice) > 0 && Number(originalPrice) < Number(price)) {
      setFormErr("Harga normal tidak boleh lebih rendah dari harga surplus.");
      return;
    }

    const existingImageUrls = photos
      .filter((p): p is { kind: "existing"; url: string; preview: string } => p.kind === "existing")
      .map((p) => p.url);
    const imageFiles = photos
      .filter((p): p is { kind: "new"; file: File; preview: string } => p.kind === "new")
      .map((p) => p.file);

    onSave({
      name: name.trim(),
      description: description.trim(),
      price: Number(price) || 0,
      original_price: Number(originalPrice) > (Number(price) || 0) ? Number(originalPrice) : null,
      stock: Math.max(0, parseInt(String(stock), 10) || 0),
      category_id: categoryId,
      pickup_deadline: pickupDeadline.trim(),
      image_url: existingImageUrls[0] ?? null,
      imageFile: imageFiles[0] ?? null,
      existingImageUrls,
      imageFiles,
    });
  }

  const inputClass =
    "w-full border border-neutral-soft rounded-xl px-3.5 py-2.5 text-sm bg-white text-ink focus:outline-none focus:border-primary focus:ring-2 focus:ring-primary/15";

  return (
    <form onSubmit={handleSubmit} className="space-y-4">
      <div>
        <div className="flex items-center justify-between mb-1.5">
          <label className="block text-xs font-bold text-ink">
            Foto Produk (1–{MAX_PHOTOS} foto)
          </label>
          <span className="text-[11px] font-bold text-ink-soft">
            {photos.length}/{MAX_PHOTOS} foto
          </span>
        </div>

        <div className="grid grid-cols-3 sm:grid-cols-5 gap-2 mb-2.5">
          {photos.map((p, idx) => (
            <div
              key={`${p.preview}-${idx}`}
              className="relative aspect-square rounded-xl overflow-hidden bg-[#EFEAE4] border border-neutral-soft"
            >
              <img
                src={p.preview}
                alt={`Foto ${idx + 1}`}
                className="w-full h-full object-cover block"
              />
              {idx === 0 && (
                <span className="absolute bottom-1 left-1 px-1.5 py-0.5 rounded bg-primary text-white text-[9px] font-bold">
                  Utama
                </span>
              )}
              <button
                type="button"
                onClick={() => handleRemovePhoto(idx)}
                aria-label={`Hapus foto ${idx + 1}`}
                className="absolute top-1 right-1 w-5 h-5 rounded-full bg-black/70 text-white text-xs font-bold flex items-center justify-center hover:bg-danger transition"
              >
                ×
              </button>
            </div>
          ))}

          {photos.length < MAX_PHOTOS && (
            <label className="aspect-square rounded-xl border-2 border-dashed border-neutral-soft bg-cream/60 flex flex-col items-center justify-center gap-1 cursor-pointer hover:border-primary hover:text-primary text-ink-soft transition">
              <span className="text-lg font-bold leading-none">+</span>
              <span className="text-[10px] font-bold">Tambah</span>
              <input
                type="file"
                accept="image/jpeg,image/png,image/webp"
                multiple
                onChange={handleFileChange}
                className="sr-only"
              />
            </label>
          )}
        </div>

        <div className="flex gap-2">
          <input
            type="url"
            className={inputClass}
            value={urlDraft}
            onChange={(e) => setUrlDraft(e.target.value)}
            placeholder="Atau tempel URL foto lalu klik Tambah..."
            disabled={photos.length >= MAX_PHOTOS}
          />
          <button
            type="button"
            onClick={handleAddUrl}
            disabled={photos.length >= MAX_PHOTOS || !urlDraft.trim()}
            className="px-3.5 py-2 rounded-xl border border-neutral-soft bg-cream text-xs font-bold text-ink hover:border-primary hover:text-primary disabled:opacity-50 shrink-0 transition"
          >
            Tambah
          </button>
        </div>
        <p className="text-[11px] text-ink-soft mt-1">
          JPG/PNG/WebP maks. 5 MB per foto. Foto pertama otomatis menjadi foto utama.
        </p>
      </div>

      <div>
        <label className="block text-xs font-bold text-ink mb-1.5">
          Nama Makanan
        </label>
        <input
          className={inputClass}
          value={name}
          onChange={(e) => setName(e.target.value)}
          placeholder="mis. Paket Nasi Ayam Bakar"
        />
      </div>

      <div>
        <label className="block text-xs font-bold text-ink mb-1.5">
          Deskripsi
        </label>
        <textarea
          className={inputClass}
          rows={2}
          value={description ?? ""}
          onChange={(e) => setDescription(e.target.value)}
          placeholder="Jelaskan isi porsi & kondisi makanan"
        />
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
        <div>
          <label className="block text-xs font-bold text-ink mb-1.5">
            Harga Surplus
          </label>
          <input
            type="number"
            min={0}
            className={inputClass}
            value={price}
            onChange={(e) => setPrice(Number(e.target.value))}
          />
          <p className="text-[11px] text-ink-soft mt-1">
            Harga setelah diskon surplus.
          </p>
        </div>
        <div>
          <label className="block text-xs font-bold text-ink mb-1.5">
            Harga Normal
          </label>
          <input
            type="number"
            min={0}
            className={inputClass}
            value={originalPrice}
            onChange={(e) => setOriginalPrice(Number(e.target.value))}
            placeholder="Opsional, untuk harga coret"
          />
          <p className="text-[11px] text-ink-soft mt-1">
            Kosongkan jika tidak menampilkan diskon.
          </p>
        </div>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
        <div>
          <label className="block text-xs font-bold text-ink mb-1.5">
            Stok Porsi
          </label>
          <input
            type="number"
            min={0}
            className={inputClass}
            value={stock}
            onChange={(e) => setStock(Number(e.target.value))}
          />
        </div>
        <div>
          <label className="block text-xs font-bold text-ink mb-1.5">
            Batas Waktu Ambil
          </label>
          <input
            type="text"
            className={inputClass}
            value={pickupDeadline}
            onChange={(e) => setPickupDeadline(e.target.value)}
            placeholder="Misal: 18.00 - 21.00 WIB"
          />
        </div>
      </div>

      <div>
        <label className="block text-xs font-bold text-ink mb-1.5">
          Kategori
        </label>
        <CategorySelect options={kategori} value={categoryId} onChange={setCategoryId} />
      </div>

      {formErr && (
        <div className="rounded-xl bg-danger-soft border border-red-200 px-3.5 py-2.5 text-xs font-semibold text-danger">
          {formErr}
        </div>
      )}

      <div className="flex justify-end gap-2.5 pt-2">
        <button
          type="button"
          onClick={onCancel}
          disabled={saving}
          className="px-4 py-2.5 rounded-xl border border-neutral-soft text-xs font-bold text-ink hover:border-primary hover:text-primary transition"
        >
          Batal
        </button>
        <button
          type="submit"
          disabled={saving}
          className="px-5 py-2.5 rounded-xl bg-primary text-white text-xs font-bold hover:bg-primary-dark transition disabled:opacity-60"
        >
          {saving ? "Menyimpan..." : "Simpan Produk"}
        </button>
      </div>
    </form>
  );
}
