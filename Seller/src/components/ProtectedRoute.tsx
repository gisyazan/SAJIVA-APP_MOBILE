import { useEffect, type ReactNode } from "react";
import { useAuth, getBuyerAppUrl } from "../lib/AuthContext";

export default function ProtectedRoute({ children }: { children: ReactNode }) {
  const { user, loading, logout } = useAuth();

  useEffect(() => {
    if (!loading && !user) {
      window.location.href = getBuyerAppUrl("login.html?role=seller");
    }
  }, [loading, user]);

  if (loading || !user) {
    return (
      <div className="min-h-screen bg-surface flex items-center justify-center p-4">
        <div className="bg-white border border-neutral-soft rounded-2xl p-8 max-w-sm w-full text-center shadow-sm">
          <div className="text-2xl font-extrabold tracking-tight text-ink mb-2">
            SAJIVA<span className="text-primary">.</span>
          </div>
          <p className="text-sm text-ink-soft mb-4">
            {loading
              ? "Memeriksa sesi Mitra Toko..."
              : "Mengalihkan ke halaman Masuk Mitra SAJIVA..."}
          </p>
          {!loading && !user && (
            <a
              href={getBuyerAppUrl("login.html?role=seller")}
              className="inline-flex items-center justify-center px-4 py-2.5 rounded-xl bg-primary text-white text-sm font-bold hover:bg-primary-dark transition"
            >
              Masuk sebagai Mitra Toko
            </a>
          )}
        </div>
      </div>
    );
  }

  if (user.role !== "seller" && user.role !== "admin") {
    return (
      <div className="min-h-screen bg-surface flex items-center justify-center p-4">
        <div className="bg-white border border-neutral-soft rounded-2xl p-8 max-w-md w-full text-center shadow-sm space-y-4">
          <div className="text-2xl font-extrabold tracking-tight text-ink">
            SAJIVA<span className="text-primary">.</span>
          </div>
          <h2 className="text-lg font-extrabold text-ink">
            Halaman Khusus Mitra Toko
          </h2>
          <p className="text-sm text-ink-soft leading-relaxed">
            Akun <strong>{user.email}</strong> terdaftar sebagai{" "}
            <strong>Pembeli</strong>. Silakan masuk menggunakan akun Penjual
            atau daftar mitra toko baru di SAJIVA.
          </p>
          <div className="flex flex-col sm:flex-row gap-2.5 pt-2">
            <a
              href={getBuyerAppUrl("index.html")}
              className="flex-1 inline-flex items-center justify-center px-4 py-2.5 rounded-xl border border-neutral-soft text-ink text-sm font-bold hover:border-primary hover:text-primary transition"
            >
              Ke Beranda Pembeli
            </a>
            <button
              type="button"
              onClick={() => logout()}
              className="flex-1 inline-flex items-center justify-center px-4 py-2.5 rounded-xl bg-primary text-white text-sm font-bold hover:bg-primary-dark transition"
            >
              Masuk Akun Penjual
            </button>
          </div>
        </div>
      </div>
    );
  }

  return <>{children}</>;
}
