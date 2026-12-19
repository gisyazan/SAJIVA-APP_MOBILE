import { useEffect, useState, type ChangeEvent, type FormEvent } from "react";
import { useAuth } from "../lib/AuthContext";
import { ambilVendor, simpanVendor, uploadGambar } from "../lib/produk";
import { useToast } from "../lib/toast";

export default function StoreSettings() {
  const { user, refreshUser } = useAuth();
  const { showToast } = useToast();

  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);

  const [name, setName] = useState("");
  const [description, setDescription] = useState("");
  const [phone, setPhone] = useState("");
  const [address, setAddress] = useState("");
  const [city, setCity] = useState("Bandung");
  const [openTime, setOpenTime] = useState("08:00");
  const [closeTime, setCloseTime] = useState("20:00");
  const [coords, setCoords] = useState<{ lat: number; lng: number }>({
    lat: -6.9308,
    lng: 107.7168,
  });
  const [mapQuery, setMapQuery] = useState("");
  const [pinnedLabel, setPinnedLabel] = useState("");
  const [searchingAddress, setSearchingAddress] = useState(false);
  const [isOpen, setIsOpen] = useState(true);
  const [logoUrl, setLogoUrl] = useState("");
  const [logoFile, setLogoFile] = useState<File | null>(null);

  useEffect(() => {
    if (!user?.id) return;
    (async () => {
      setLoading(true);
      const v = await ambilVendor(user.id);
      if (v) {
        setName(v.name || "");
        setDescription(v.description || "");
        setPhone(v.phone || "");
        setAddress(v.address || "");
        setCity(v.city || "Bandung");
        setOpenTime(v.open_time ? String(v.open_time).slice(0, 5) : "08:00");
        setCloseTime(v.close_time ? String(v.close_time).slice(0, 5) : "20:00");
        if (v.latitude != null && v.longitude != null) {
          setCoords({ lat: Number(v.latitude), lng: Number(v.longitude) });
        }
        setIsOpen(v.is_open !== false);
        setLogoUrl(v.logo_url || user.logoUrl || "");
      } else {
        setName(user.namaToko || "");
        if (user.logoUrl) setLogoUrl(user.logoUrl);
      }
      setLoading(false);
    })();
  }, [user?.id, user?.namaToko, user?.logoUrl]);

  async function reverseGeocodePoint(lat: number, lng: number) {
    try {
      const url = `https://nominatim.openstreetmap.org/reverse?format=json&lat=${lat}&lon=${lng}&zoom=17&addressdetails=1`;
      const res = await fetch(url, { headers: { "Accept-Language": "id" } });
      const data = await res.json();
      const addr = data?.address || {};
      const road = [addr.road, addr.house_number].filter(Boolean).join(" ");
      const area = addr.suburb || addr.village || addr.neighbourhood || addr.city_district || "";
      const cityHit = addr.city || addr.town || addr.county || "";
      const formatted = [road, area, cityHit].filter(Boolean).join(", ") || data?.display_name || "";
      if (formatted) {
        setPinnedLabel(formatted);
        setAddress((prev) => (prev.trim() ? prev : [road, area].filter(Boolean).join(", ")));
        if (cityHit) setCity((prev) => (prev.trim() ? prev : cityHit));
      }
    } catch {
      // Abaikan jika reverse geocode gagal
    }
  }

  function handleUseGps() {
    if (!navigator.geolocation) {
      showToast("Browser tidak mendukung deteksi GPS.", "error");
      return;
    }
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        const lat = pos.coords.latitude;
        const lng = pos.coords.longitude;
        setCoords({ lat, lng });
        setMapQuery("");
        reverseGeocodePoint(lat, lng);
        showToast("Lokasi GPS berhasil diterapkan di Google Maps.", "success");
      },
      () => {
        showToast("Gagal mengakses GPS. Pastikan izin lokasi aktif.", "error");
      }
    );
  }

  async function handleSearchMapLocation() {
    const query = mapQuery.trim() || [address.trim(), city.trim()].filter(Boolean).join(", ");
    if (!query) {
      showToast("Ketik nama jalan atau isi alamat terlebih dahulu.", "error");
      return;
    }
    setSearchingAddress(true);
    try {
      const url = `https://nominatim.openstreetmap.org/search?format=json&limit=1&countrycodes=id&addressdetails=1&q=${encodeURIComponent(query)}`;
      const res = await fetch(url, { headers: { "Accept-Language": "id" } });
      const data = await res.json();
      if (Array.isArray(data) && data.length > 0) {
        const hit = data[0];
        const lat = Number(hit.lat);
        const lng = Number(hit.lon);
        setCoords({ lat, lng });
        const addr = hit.address || {};
        const road = [addr.road, addr.house_number].filter(Boolean).join(" ");
        const area = addr.suburb || addr.village || addr.neighbourhood || addr.city_district || "";
        const cityHit = addr.city || addr.town || addr.county || "";
        const label = [road, area, cityHit].filter(Boolean).join(", ") || hit.display_name || query;
        setPinnedLabel(label);
        if (!address.trim() && (road || area)) {
          setAddress([road, area].filter(Boolean).join(", "));
        }
        if (cityHit) setCity(cityHit);
        showToast("Lokasi ditemukan di Google Maps.", "success");
      } else {
        setPinnedLabel(query);
        showToast("Menampilkan lokasi di Google Maps.", "info");
      }
    } catch {
      showToast("Gagal mencari lokasi. Periksa koneksi internet Anda.", "error");
    } finally {
      setSearchingAddress(false);
    }
  }

  function handleLogoChange(e: ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) return;
    if (file.size > 2 * 1024 * 1024) {
      showToast("Ukuran logo maksimal 2 MB.", "error");
      return;
    }
    setLogoFile(file);
    setLogoUrl(URL.createObjectURL(file));
  }

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    if (!user?.id) return;
    if (name.trim().length < 2) {
      showToast("Nama toko wajib diisi (minimal 2 karakter).", "error");
      return;
    }

    setSaving(true);
    let finalLogoUrl: string | undefined = undefined;
    if (logoFile) {
      const up = await uploadGambar("vendor-logos", user.id, logoFile);
      if (!up.ok) {
        setSaving(false);
        showToast("Gagal upload logo: " + up.error, "error");
        return;
      }
      finalLogoUrl = up.url;
    } else if (logoUrl && !logoUrl.startsWith("blob:")) {
      finalLogoUrl = logoUrl;
    }

    const res = await simpanVendor(user.id, {
      name,
      description,
      phone,
      address,
      city,
      latitude: Number.isFinite(coords.lat) ? coords.lat : null,
      longitude: Number.isFinite(coords.lng) ? coords.lng : null,
      open_time: openTime.length === 5 ? `${openTime}:00` : openTime,
      close_time: closeTime.length === 5 ? `${closeTime}:00` : closeTime,
      is_open: isOpen,
      ...(finalLogoUrl !== undefined ? { logo_url: finalLogoUrl } : {}),
    });

    setSaving(false);
    if (!res.ok) {
      showToast(res.error || "Gagal menyimpan profil toko.", "error");
      return;
    }

    setLogoFile(null);
    await refreshUser();
    showToast("Profil toko berhasil disimpan.", "success");
  }

  const inputClass =
    "w-full border border-neutral-soft rounded-xl px-3.5 py-2.5 text-sm bg-white text-ink focus:outline-none focus:border-primary focus:ring-2 focus:ring-primary/15";

  const gmapsQuery = pinnedLabel && mapQuery.trim() === pinnedLabel
    ? pinnedLabel
    : `${coords.lat},${coords.lng}`;

  return (
    <div className="space-y-5">
      <div>
        <h1 className="text-2xl font-extrabold text-ink">Profil Toko</h1>
        <p className="text-xs sm:text-sm text-ink-soft mt-1">
          Kelola identitas, alamat, lokasi peta, dan jam operasional toko Anda.
        </p>
      </div>

      {loading ? (
        <div className="bg-white rounded-2xl border border-neutral-soft p-6 text-sm text-ink-soft">
          Memuat data toko...
        </div>
      ) : (
        <form
          onSubmit={handleSubmit}
          className="bg-white rounded-2xl border border-neutral-soft p-5 sm:p-6 space-y-5"
        >
          <div className="flex flex-col sm:flex-row sm:items-center gap-4 pb-5 border-b border-cream">
            <div className="w-20 h-20 rounded-2xl bg-[#EFEAE4] border border-neutral-soft overflow-hidden shrink-0 flex items-center justify-center">
              {logoUrl ? (
                <img
                  src={logoUrl}
                  alt="Logo toko"
                  className="w-full h-full object-cover block"
                />
              ) : (
                <span className="text-xl font-extrabold text-primary">
                  {user?.initials ?? "SJ"}
                </span>
              )}
            </div>
            <div className="space-y-2">
              <p className="text-xs font-bold text-ink">Foto / Logo Toko</p>
              <label className="inline-flex items-center px-3.5 py-2 rounded-xl border border-neutral-soft bg-cream text-xs font-bold text-ink hover:border-primary hover:text-primary cursor-pointer transition">
                <span>Upload Logo</span>
                <input
                  type="file"
                  accept="image/jpeg,image/png,image/webp"
                  onChange={handleLogoChange}
                  className="sr-only"
                />
              </label>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-bold text-ink mb-1.5">
                Nama Toko
              </label>
              <input
                className={inputClass}
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="Warung Bu Sri"
              />
            </div>
            <div>
              <label className="block text-xs font-bold text-ink mb-1.5">
                Nomor WhatsApp / HP Toko
              </label>
              <input
                className={inputClass}
                value={phone}
                onChange={(e) => setPhone(e.target.value)}
                placeholder="0812-3456-7890"
              />
            </div>
          </div>

          <div>
            <label className="block text-xs font-bold text-ink mb-1.5">
              Deskripsi Singkat Toko
            </label>
            <textarea
              className={inputClass}
              rows={2}
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="Masakan rumahan hangat & porsi surplus harian"
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-bold text-ink mb-1.5">
                Alamat Lengkap
              </label>
              <input
                className={inputClass}
                value={address}
                onChange={(e) => setAddress(e.target.value)}
                placeholder="Jl. Pendidikan No. 14, Cibiru"
              />
            </div>
            <div>
              <label className="block text-xs font-bold text-ink mb-1.5">
                Kota / Wilayah
              </label>
              <input
                className={inputClass}
                value={city}
                onChange={(e) => setCity(e.target.value)}
                placeholder="Bandung"
              />
            </div>
          </div>

          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-bold text-ink mb-1.5">
                Jam Buka
              </label>
              <input
                type="time"
                className={inputClass}
                value={openTime}
                onChange={(e) => setOpenTime(e.target.value)}
              />
            </div>
            <div>
              <label className="block text-xs font-bold text-ink mb-1.5">
                Jam Tutup
              </label>
              <input
                type="time"
                className={inputClass}
                value={closeTime}
                onChange={(e) => setCloseTime(e.target.value)}
              />
            </div>
          </div>

          <div className="rounded-2xl bg-cream border border-neutral-soft p-4 space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <p className="text-xs font-bold text-ink">Lokasi di Google Maps</p>
              <a
                href={`https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(gmapsQuery)}`}
                target="_blank"
                rel="noopener noreferrer"
                className="text-xs font-bold text-primary hover:underline"
              >
                Buka di Google Maps ↗
              </a>
            </div>

            <div className="flex flex-col sm:flex-row gap-2">
              <input
                type="text"
                className={`${inputClass} flex-1`}
                value={mapQuery}
                onChange={(e) => setMapQuery(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === "Enter") {
                    e.preventDefault();
                    handleSearchMapLocation();
                  }
                }}
                placeholder="Cari alamat, nama jalan, atau area di Google Maps..."
              />
              <div className="flex gap-2 shrink-0">
                <button
                  type="button"
                  onClick={handleSearchMapLocation}
                  disabled={searchingAddress}
                  className="px-4 py-2 rounded-xl bg-white border border-neutral-soft text-xs font-bold text-ink hover:border-primary hover:text-primary transition disabled:opacity-60"
                >
                  {searchingAddress ? "Mencari..." : "Cari"}
                </button>
                <button
                  type="button"
                  onClick={handleUseGps}
                  className="px-3.5 py-2 rounded-xl bg-primary-light text-primary text-xs font-bold hover:brightness-95 transition"
                >
                  Gunakan GPS
                </button>
              </div>
            </div>

            <div
              className="w-full rounded-xl overflow-hidden border border-neutral-soft bg-white"
              style={{ height: "250px" }}
            >
              <iframe
                title="Google Maps Lokasi Toko"
                src={`https://maps.google.com/maps?q=${encodeURIComponent(gmapsQuery)}&z=16&output=embed`}
                style={{ width: "100%", height: "100%", display: "block", border: 0 }}
                loading="lazy"
                referrerPolicy="no-referrer-when-downgrade"
                allowFullScreen
              />
            </div>

            {pinnedLabel && (
              <div className="flex flex-wrap items-center justify-between gap-2 bg-white border border-neutral-soft rounded-xl px-3.5 py-2.5 text-xs">
                <span className="text-ink-soft min-w-0 flex-1 truncate">
                  Lokasi dipilih: <strong className="text-ink">{pinnedLabel}</strong>
                </span>
                <button
                  type="button"
                  onClick={() => {
                    setAddress(pinnedLabel);
                    showToast("Alamat diisi dari lokasi peta.", "info");
                  }}
                  className="font-bold text-primary hover:underline shrink-0"
                >
                  Pakai ke Alamat Lengkap
                </button>
              </div>
            )}
          </div>

          <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
            <label className="inline-flex items-center gap-2 text-xs font-bold text-ink cursor-pointer">
              <input
                type="checkbox"
                checked={isOpen}
                onChange={(e) => setIsOpen(e.target.checked)}
                className="w-4 h-4 accent-primary"
              />
              <span>Toko Sedang Buka</span>
            </label>

            <button
              type="submit"
              disabled={saving}
              className="px-5 py-2.5 rounded-xl bg-primary text-white text-xs font-bold hover:bg-primary-dark transition disabled:opacity-60"
            >
              {saving ? "Menyimpan..." : "Simpan Profil Toko"}
            </button>
          </div>
        </form>
      )}
    </div>
  );
}
