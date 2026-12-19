// src/lib/AuthContext.tsx
import {
  createContext,
  useContext,
  useState,
  useEffect,
  useCallback,
  type ReactNode,
} from "react";
import { supabase } from "./supabaseClient";

export type SellerUser = {
  id: string;
  vendorId: string | null;
  email: string;
  fullName: string;
  phone: string;
  namaToko: string;
  logoUrl: string | null;
  initials: string;
  role: string;
};

type AuthContextType = {
  user: SellerUser | null;
  loading: boolean;
  logout: () => Promise<void>;
  refreshUser: () => Promise<void>;
};

const AuthContext = createContext<AuthContextType | null>(null);

export function getBuyerAppUrl(path = "login.html?role=seller"): string {
  const clean = path.replace(/^\/+/, "");
  if (typeof window !== "undefined") {
    const port = window.location.port;
    if (port === "5173" || port === "5174") {
      return `http://localhost:8123/buyer/${clean}`;
    }
    if (window.location.pathname.includes("/Seller/")) {
      const prefix = window.location.pathname.split("/Seller/")[0];
      return `${prefix}/buyer/${clean}`;
    }
  }
  return `../${clean}`;
}

function computeInitials(label: string): string {
  const clean = String(label || "").trim();
  if (!clean) return "SJ";
  return clean
    .split(/\s+/)
    .map((w) => w[0])
    .join("")
    .slice(0, 2)
    .toUpperCase();
}

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<SellerUser | null>(null);
  const [loading, setLoading] = useState(true);

  const ambilUser = useCallback(
    async (
      userId: string,
      email: string,
      metadata: Record<string, unknown> = {}
    ): Promise<SellerUser> => {
      const [{ data: profil }, { data: vendor }] = await Promise.all([
        supabase
          .from("profiles")
          .select("full_name, phone, role")
          .eq("id", userId)
          .maybeSingle(),
        supabase
          .from("vendors")
          .select("id, name, logo_url")
          .eq("owner_id", userId)
          .maybeSingle(),
      ]);

      const fullName =
        profil?.full_name ||
        String(metadata?.full_name || "") ||
        email.split("@")[0] ||
        "Mitra SAJIVA";

      const namaToko =
        vendor?.name ||
        String(metadata?.store_name || metadata?.nama_toko || "") ||
        fullName;

      const role = profil?.role || String(metadata?.role || "buyer");

      return {
        id: userId,
        vendorId: vendor?.id ?? null,
        email,
        fullName,
        phone: profil?.phone || String(metadata?.phone || ""),
        namaToko,
        logoUrl: vendor?.logo_url ?? null,
        initials: computeInitials(namaToko),
        role,
      };
    },
    []
  );

  const refreshUser = useCallback(async () => {
    const { data } = await supabase.auth.getSession();
    const session = data.session;
    if (session?.user) {
      const u = await ambilUser(
        session.user.id,
        session.user.email ?? "",
        session.user.user_metadata
      );
      setUser(u);
    } else {
      setUser(null);
    }
  }, [ambilUser]);

  useEffect(() => {
    supabase.auth.getSession().then(async ({ data }) => {
      const session = data.session;
      if (session?.user) {
        const u = await ambilUser(
          session.user.id,
          session.user.email ?? "",
          session.user.user_metadata
        );
        setUser(u);
      }
      setLoading(false);
    });

    const { data: listener } = supabase.auth.onAuthStateChange(
      async (_event, session) => {
        if (session?.user) {
          const u = await ambilUser(
            session.user.id,
            session.user.email ?? "",
            session.user.user_metadata
          );
          setUser(u);
        } else {
          setUser(null);
        }
      }
    );

    return () => listener.subscription.unsubscribe();
  }, [ambilUser]);

  async function logout() {
    await supabase.auth.signOut();
    try {
      localStorage.removeItem("sajiva_logged_in");
      localStorage.removeItem("sajiva_user");
    } catch {
      // Abaikan jika storage tidak tersedia
    }
    setUser(null);
    window.location.href = getBuyerAppUrl("login.html?role=seller");
  }

  return (
    <AuthContext.Provider value={{ user, loading, logout, refreshUser }}>
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error("useAuth harus dipakai di dalam AuthProvider");
  return ctx;
}
