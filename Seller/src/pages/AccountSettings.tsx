import { useEffect, useState, type FormEvent } from "react";
import { useAuth } from "../lib/AuthContext";
import { supabase } from "../lib/supabaseClient";
import { useToast } from "../lib/toast";

export default function AccountSettings() {
  const { user, refreshUser } = useAuth();
  const { showToast } = useToast();

  const [fullName, setFullName] = useState("");
  const [phone, setPhone] = useState("");
  const [passwordBaru, setPasswordBaru] = useState("");
  const [konfirmasiPassword, setKonfirmasiPassword] = useState("");
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (!user) return;
    setFullName(user.fullName || "");
    setPhone(user.phone || "");
  }, [user]);

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    if (!user?.id) return;

    const cleanName = fullName.trim();
    if (cleanName.length < 2) {
      showToast("Nama pemilik minimal 2 karakter.", "error");
      return;
    }

    if (passwordBaru || konfirmasiPassword) {
      if (passwordBaru.length < 8) {
        showToast("Password baru minimal 8 karakter.", "error");
        return;
      }
      if (passwordBaru !== konfirmasiPassword) {
        showToast("Konfirmasi password tidak cocok.", "error");
        return;
      }
    }

    setSaving(true);
    const { error: profErr } = await supabase
      .from("profiles")
      .update({
        full_name: cleanName,
        phone: phone.trim() || null,
      })
      .eq("id", user.id);

    if (profErr) {
      setSaving(false);
      showToast("Gagal memperbarui profil: " + profErr.message, "error");
      return;
    }

    if (passwordBaru) {
      const { error: pwErr } = await supabase.auth.updateUser({
        password: passwordBaru,
      });
      if (pwErr) {
        setSaving(false);
        showToast("Profil disimpan, tapi gagal ubah password: " + pwErr.message, "error");
        return;
      }
      setPasswordBaru("");
      setKonfirmasiPassword("");
    }

    setSaving(false);
    await refreshUser();
    showToast("Pengaturan akun mitra berhasil disimpan.", "success");
  }

  const inputClass =
    "w-full border border-neutral-soft rounded-xl px-3.5 py-2.5 text-sm bg-white text-ink focus:outline-none focus:border-primary focus:ring-2 focus:ring-primary/15";

  return (
    <div className="space-y-5">
      <div>
        <h1 className="text-2xl font-extrabold text-ink">Pengaturan Akun</h1>
        <p className="text-xs sm:text-sm text-ink-soft mt-1">
          Kelola data pemilik akun dan kata sandi akses Mitra SAJIVA.
        </p>
      </div>

      <form
        onSubmit={handleSubmit}
        className="bg-white rounded-2xl border border-neutral-soft p-5 sm:p-6 space-y-5 max-w-3xl"
      >
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div>
            <label className="block text-xs font-bold text-ink mb-1.5">
              Nama Pemilik Toko
            </label>
            <input
              type="text"
              value={fullName}
              onChange={(e) => setFullName(e.target.value)}
              placeholder="Nama lengkap pemilik"
              className={inputClass}
              required
            />
          </div>

          <div>
            <label className="block text-xs font-bold text-ink mb-1.5">
              Nomor HP / WhatsApp Pemilik
            </label>
            <input
              type="text"
              value={phone}
              onChange={(e) => setPhone(e.target.value)}
              placeholder="0812-3456-7890"
              className={inputClass}
            />
          </div>
        </div>

        <div>
          <label className="block text-xs font-bold text-ink mb-1.5">
            Email Terdaftar
          </label>
          <input
            type="email"
            value={user?.email ?? ""}
            readOnly
            className="w-full border border-neutral-soft rounded-xl px-3.5 py-2.5 text-sm bg-cream text-ink-soft cursor-not-allowed"
          />
        </div>

        <div className="pt-4 border-t border-cream space-y-3">
          <h2 className="text-sm font-extrabold text-ink">Ubah Password</h2>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-bold text-ink mb-1.5">
                Password Baru
              </label>
              <input
                type="password"
                value={passwordBaru}
                onChange={(e) => setPasswordBaru(e.target.value)}
                placeholder="Min. 8 karakter"
                className={inputClass}
              />
            </div>
            <div>
              <label className="block text-xs font-bold text-ink mb-1.5">
                Konfirmasi Password Baru
              </label>
              <input
                type="password"
                value={konfirmasiPassword}
                onChange={(e) => setKonfirmasiPassword(e.target.value)}
                placeholder="Ulangi password baru"
                className={inputClass}
              />
            </div>
          </div>
        </div>

        <div className="flex justify-end pt-2">
          <button
            type="submit"
            disabled={saving}
            className="px-5 py-2.5 rounded-xl bg-primary text-white text-xs sm:text-sm font-bold hover:bg-primary-dark transition disabled:opacity-60"
          >
            {saving ? "Menyimpan..." : "Simpan Pengaturan"}
          </button>
        </div>
      </form>
    </div>
  );
}
