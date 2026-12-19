import { NavLink } from "react-router-dom";
import { useAuth } from "../lib/AuthContext";

const menu = [
  {
    to: "/",
    label: "Dashboard",
    icon: (
      <svg viewBox="0 0 24 24" className="w-[18px] h-[18px]" fill="none" stroke="currentColor" strokeWidth={1.75} strokeLinecap="round" strokeLinejoin="round">
        <rect x="3" y="3" width="7" height="9" rx="1.5" />
        <rect x="14" y="3" width="7" height="5" rx="1.5" />
        <rect x="14" y="12" width="7" height="9" rx="1.5" />
        <rect x="3" y="16" width="7" height="5" rx="1.5" />
      </svg>
    ),
  },
  {
    to: "/products",
    label: "Menu Surplus",
    icon: (
      <svg viewBox="0 0 24 24" className="w-[18px] h-[18px]" fill="none" stroke="currentColor" strokeWidth={1.75} strokeLinecap="round" strokeLinejoin="round">
        <path d="M4 13h16a8 8 0 0 1-16 0Z" />
        <path d="M8.5 20h7" />
        <path d="M9 9c0-1.1.8-1.6.8-2.6" />
        <path d="M12 9c0-1.1.8-1.6.8-2.6" />
        <path d="M15 9c0-1.1.8-1.6.8-2.6" />
      </svg>
    ),
  },
  {
    to: "/inventory",
    label: "Atur Stok",
    icon: (
      <svg viewBox="0 0 24 24" className="w-[18px] h-[18px]" fill="none" stroke="currentColor" strokeWidth={1.75} strokeLinecap="round" strokeLinejoin="round">
        <path d="m7.5 4.27 9 5.15" />
        <path d="M21 8a2 2 0 0 0-1-1.73l-7-4a2 2 0 0 0-2 0l-7 4A2 2 0 0 0 3 8v8a2 2 0 0 0 1 1.73l7 4a2 2 0 0 0 2 0l7-4A2 2 0 0 0 21 16Z" />
        <path d="m3.3 7 8.7 5 8.7-5" />
        <path d="M12 22V12" />
      </svg>
    ),
  },
  {
    to: "/orders",
    label: "Pesanan Masuk",
    icon: (
      <svg viewBox="0 0 24 24" className="w-[18px] h-[18px]" fill="none" stroke="currentColor" strokeWidth={1.75} strokeLinecap="round" strokeLinejoin="round">
        <path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8Z" />
        <path d="M14 2v6h6" />
        <path d="M8 13h8" />
        <path d="M8 17h5" />
      </svg>
    ),
  },
  {
    to: "/tickets",
    label: "Scan QR & Tiket",
    icon: (
      <svg viewBox="0 0 24 24" className="w-[18px] h-[18px]" fill="none" stroke="currentColor" strokeWidth={1.75} strokeLinecap="round" strokeLinejoin="round">
        <path d="M3 7V5a2 2 0 0 1 2-2h2" />
        <path d="M17 3h2a2 2 0 0 1 2 2v2" />
        <path d="M21 17v2a2 2 0 0 1-2 2h-2" />
        <path d="M7 21H5a2 2 0 0 1-2-2v-2" />
        <rect x="7" y="7" width="4" height="4" rx="0.5" />
        <rect x="13" y="7" width="4" height="4" rx="0.5" />
        <rect x="7" y="13" width="4" height="4" rx="0.5" />
        <path d="M14 14h3v3" />
      </svg>
    ),
  },
  {
    to: "/reports",
    label: "Laporan",
    icon: (
      <svg viewBox="0 0 24 24" className="w-[18px] h-[18px]" fill="none" stroke="currentColor" strokeWidth={1.75} strokeLinecap="round" strokeLinejoin="round">
        <path d="M3 3v18h18" />
        <path d="m19 9-5 5-4-4-3 3" />
      </svg>
    ),
  },
  {
    to: "/settings",
    label: "Profil Toko",
    icon: (
      <svg viewBox="0 0 24 24" className="w-[18px] h-[18px]" fill="none" stroke="currentColor" strokeWidth={1.75} strokeLinecap="round" strokeLinejoin="round">
        <path d="M4 9l1.5-4.2h13L20 9" />
        <path d="M4 9a2 2 0 0 0 4 0 2 2 0 0 0 4 0 2 2 0 0 0 4 0 2 2 0 0 0 4 0" />
        <path d="M5.5 11.2V19h13v-7.8" />
        <path d="M10 19v-4.5h4V19" />
      </svg>
    ),
  },
  {
    to: "/account",
    label: "Pengaturan Akun",
    icon: (
      <svg viewBox="0 0 24 24" className="w-[18px] h-[18px]" fill="none" stroke="currentColor" strokeWidth={1.75} strokeLinecap="round" strokeLinejoin="round">
        <circle cx="12" cy="8" r="4" />
        <path d="M5 20a7 7 0 0 1 14 0" />
      </svg>
    ),
  },
];

type SidebarProps = {
  mobileOpen: boolean;
  onClose: () => void;
  onRequestLogout: () => void;
};

export default function Sidebar({
  mobileOpen,
  onClose,
  onRequestLogout,
}: SidebarProps) {
  const { user } = useAuth();

  return (
    <>
      {mobileOpen && (
        <div
          className="fixed inset-0 z-40 bg-ink/55 md:hidden"
          onClick={onClose}
        />
      )}

      <aside
        className={`bg-white border border-neutral-soft flex flex-col ${
          mobileOpen
            ? "fixed inset-y-0 left-0 z-50 w-[280px] max-w-[82vw] rounded-r-2xl p-5 shadow-2xl overflow-y-auto translate-x-0"
            : "hidden md:flex md:sticky md:top-24 md:rounded-2xl md:p-5"
        }`}
      >
        <div className="flex items-center justify-between pb-3 mb-4 border-b border-neutral-soft md:hidden">
          <span className="text-base font-extrabold text-ink">Menu Mitra Toko</span>
          <button
            type="button"
            onClick={onClose}
            className="w-8 h-8 rounded-full text-ink-soft hover:bg-cream flex items-center justify-center font-bold"
            aria-label="Tutup Menu"
          >
            ✕
          </button>
        </div>

        <div className="flex flex-col items-center text-center pb-4 border-b border-cream">
          {user?.logoUrl ? (
            <img
              src={user.logoUrl}
              alt={user.namaToko || "Logo Toko"}
              className="w-16 h-16 rounded-full object-cover border border-neutral-soft mb-3"
            />
          ) : (
            <div className="w-16 h-16 rounded-full bg-primary-light text-primary font-extrabold text-xl flex items-center justify-center mb-3">
              {user?.initials ?? "SJ"}
            </div>
          )}
          <h2 className="text-base font-extrabold text-ink leading-snug">
            {user?.namaToko || "Mitra Toko"}
          </h2>
          <span className="mt-1 inline-block text-[11px] font-bold text-primary bg-primary-light px-2.5 py-0.5 rounded-full">
            Mitra Penjual
          </span>
          <p className="text-xs text-ink-soft mt-1.5 break-all">
            {user?.email}
          </p>
        </div>

        <nav className="mt-4 space-y-1 flex-1">
          {menu.map((item) => (
            <NavLink
              key={item.to}
              to={item.to}
              end={item.to === "/"}
              onClick={onClose}
              className={({ isActive }) =>
                `flex items-center gap-3 px-3.5 py-2.5 rounded-xl text-[13px] transition ${
                  isActive
                    ? "bg-primary-light text-primary font-bold"
                    : "text-ink-soft font-semibold hover:bg-cream hover:text-ink"
                }`
              }
            >
              <span className="shrink-0">{item.icon}</span>
              <span>{item.label}</span>
            </NavLink>
          ))}

          <button
            type="button"
            onClick={() => {
              onClose();
              onRequestLogout();
            }}
            className="w-full flex items-center gap-3 px-3.5 py-2.5 rounded-xl text-[13px] font-semibold text-danger hover:bg-danger-soft/60 transition mt-2"
          >
            <svg viewBox="0 0 24 24" className="w-[18px] h-[18px]" fill="none" stroke="currentColor" strokeWidth={1.75} strokeLinecap="round" strokeLinejoin="round">
              <path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4" />
              <polyline points="16 17 21 12 16 7" />
              <line x1="21" y1="12" x2="9" y2="12" />
            </svg>
            <span>Keluar Akun</span>
          </button>
        </nav>
      </aside>
    </>
  );
}
