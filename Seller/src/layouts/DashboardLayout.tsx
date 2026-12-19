import { useState } from "react";
import { Outlet, Link } from "react-router-dom";
import Sidebar from "../components/Sidebar";
import Modal from "../components/Modal";
import { useAuth, getBuyerAppUrl } from "../lib/AuthContext";

export default function DashboardLayout() {
  const { user, logout } = useAuth();
  const [drawerOpen, setDrawerOpen] = useState(false);
  const [logoutModalOpen, setLogoutModalOpen] = useState(false);

  return (
    <div className="min-h-screen bg-neutral-bg flex flex-col">
      <header className="sticky top-0 z-30 h-[72px] bg-white border-b border-neutral-soft shadow-sm">
        <div className="max-w-[1280px] mx-auto px-4 sm:px-8 h-full flex items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={() => setDrawerOpen(true)}
              className="md:hidden w-9 h-9 rounded-xl border border-neutral-soft flex items-center justify-center text-ink hover:border-primary hover:text-primary"
              aria-label="Buka Menu Mitra"
            >
              <svg viewBox="0 0 24 24" className="w-5 h-5" fill="none" stroke="currentColor" strokeWidth={2} strokeLinecap="round">
                <path d="M4 7h16M4 12h16M4 17h16" />
              </svg>
            </button>
            <Link to="/" className="text-2xl font-extrabold tracking-tight text-ink">
              SAJIVA<span className="text-primary">.</span>
            </Link>
            <span className="hidden sm:inline-flex items-center px-2.5 py-0.5 rounded-full text-[11px] font-bold bg-primary-light text-primary">
              Mitra Toko
            </span>
          </div>

          <div className="flex items-center gap-3 sm:gap-4">
            <a
              href={getBuyerAppUrl("index.html")}
              className="text-xs sm:text-[13px] font-bold text-ink-soft hover:text-primary transition whitespace-nowrap"
            >
              Lihat Etalase →
            </a>
            <Link
              to="/settings"
              className="w-9 h-9 rounded-full bg-primary-light text-primary font-extrabold text-xs flex items-center justify-center shrink-0 overflow-hidden border border-neutral-soft hover:ring-2 hover:ring-primary/30 transition"
              title="Profil Toko"
            >
              {user?.logoUrl ? (
                <img
                  src={user.logoUrl}
                  alt={user.namaToko}
                  className="w-full h-full object-cover block"
                />
              ) : (
                user?.initials ?? "SJ"
              )}
            </Link>
          </div>
        </div>
      </header>

      <div className="max-w-[1280px] w-full mx-auto px-4 sm:px-8 py-6 grid grid-cols-1 md:grid-cols-[260px_1fr] gap-6 items-start flex-1">
        <Sidebar
          mobileOpen={drawerOpen}
          onClose={() => setDrawerOpen(false)}
          onRequestLogout={() => setLogoutModalOpen(true)}
        />

        <main className="min-w-0 space-y-5">
          {!user?.vendorId && (
            <div className="rounded-2xl bg-primary-light border border-[#F7DFD5] p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div>
                <p className="text-sm font-extrabold text-ink">
                  Lengkapi Profil Toko Anda
                </p>
                <p className="text-xs text-ink-soft mt-0.5">
                  Isi nama toko, alamat, jam buka, dan titik peta agar menu Anda tampil di beranda & katalog pembeli.
                </p>
              </div>
              <Link
                to="/settings"
                className="inline-flex items-center justify-center px-4 py-2 rounded-xl bg-primary text-white text-xs font-bold hover:bg-primary-dark transition shrink-0"
              >
                Atur Profil Toko →
              </Link>
            </div>
          )}

          <Outlet />
        </main>
      </div>

      <Modal
        open={logoutModalOpen}
        onClose={() => setLogoutModalOpen(false)}
        title="Keluar dari Akun?"
      >
        <p className="text-sm text-ink-soft leading-relaxed mb-5">
          Yakin ingin keluar dari akun Mitra SAJIVA? Anda perlu masuk kembali untuk mengelola produk dan pesanan toko.
        </p>
        <div className="flex justify-end gap-2.5">
          <button
            type="button"
            onClick={() => setLogoutModalOpen(false)}
            className="px-4 py-2 rounded-xl border border-neutral-soft text-xs font-bold text-ink hover:border-primary hover:text-primary transition"
          >
            Batal
          </button>
          <button
            type="button"
            onClick={() => logout()}
            className="px-4 py-2 rounded-xl bg-danger text-white text-xs font-bold hover:brightness-95 transition"
          >
            Ya, Keluar
          </button>
        </div>
      </Modal>
    </div>
  );
}
