import { useState, type ChangeEvent, type FormEvent } from "react";
import type { Produk, Kategori } from "../lib/produk";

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
};

type ProdukFormProps = {
  initial?: Produk | null;
  kategori: Kategori[];
  saving?: boolean;
  onSave: (data: ProdukFormValues) => Promise<void> | void;
  onCancel: () => void;
};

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
  const [imageUrl, setImageUrl] = useState(initial?.image_url ?? "");
  const [imageFile, setImageFile] = useState<File | null>(null);
  const [previewUrl, setPreviewUrl] = useState(initial?.image_url ?? "");
  const [formErr, setFormErr] = useState("");

  function handleFileChange(e: ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) return;
    if (file.size > 5 * 1024 * 1024) {
      setFormErr("Ukuran foto maksimal 5 MB.");
      return;
    }
    setFormErr("");
    setImageFile(file);
    setPreviewUrl(URL.createObjectURL(file));
  }

  function handleClearImage() {
    setImageFile(null);
    setImageUrl("");
    setPreviewUrl("");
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
    onSave({
      name: name.trim(),
      description: description.trim(),
      price: Number(price) || 0,
      original_price: Number(originalPrice) > (Number(price) || 0) ? Number(originalPrice) : null,
      stock: Math.max(0, parseInt(String(stock), 10) || 0),
      category_id: categoryId,
      pickup_deadline: pickupDeadline.trim(),
      image_url: imageUrl.trim() || null,
      imageFile,
    });
  }

  const inputClass =
    "w-full border border-neutral-soft rounded-xl px-3.5 py-2.5 text-sm bg-white text-ink focus:outline-none focus:border-primary focus:ring-2 focus:ring-primary/15";

  return (
    <form onSubmit={handleSubmit} className="space-y-4">
      <div>
        <label className="block text-xs font-bold text-ink mb-1.5">
          Foto Produk
        </label>
        <div className="flex items-start gap-3.5">
          <div className="w-28 aspect-4/3 rounded-xl overflow-hidden bg-[#EFEAE4] border border-neutral-soft shrink-0 flex items-center justify-center">
            {previewUrl ? (
              <img
                src={previewUrl}
                alt="Preview produk"
                className="w-full h-full object-cover block"
              />
            ) : (
              <span className="text-[11px] font-semibold text-ink-soft px-2 text-center">
                Belum ada foto
              </span>
            )}
          </div>
          <div className="flex-1 min-w-0 space-y-2">
            <label className="inline-flex items-center gap-2 px-3 py-2 rounded-xl border border-neutral-soft bg-cream text-xs font-bold text-ink hover:border-primary hover:text-primary cursor-pointer transition">
              <span>Pilih Foto (JPG/PNG/WebP)</span>
              <input
                type="file"
                accept="image/jpeg,image/png,image/webp"
                onChange={handleFileChange}
                className="sr-only"
              />
            </label>
            <input
              type="url"
              className={inputClass}
              value={imageUrl}
              onChange={(e) => {
                setImageFile(null);
                setImageUrl(e.target.value);
                setPreviewUrl(e.target.value);
              }}
              placeholder="Atau tempel URL gambar..."
            />
            {previewUrl && (
              <button
                type="button"
                onClick={handleClearImage}
                className="text-xs font-semibold text-danger hover:underline"
              >
                Hapus foto
              </button>
            )}
          </div>
        </div>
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
            Harga jual akhir di katalog pembeli.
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
        <select
          className={inputClass}
          value={categoryId ?? ""}
          onChange={(e) =>
            setCategoryId(e.target.value ? Number(e.target.value) : null)
          }
        >
          <option value="">— Pilih Kategori —</option>
          {kategori.map((k) => (
            <option key={k.id} value={k.id}>
              {k.name}
            </option>
          ))}
        </select>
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
