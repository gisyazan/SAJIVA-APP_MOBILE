import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useRef,
  useState,
  type ReactNode,
} from "react";
import {
  daftarPesanan,
  daftarTiket,
  type Pesanan,
  type StatusPesanan,
  type Tiket,
} from "../data/dummy";
import { useAuth } from "./AuthContext";
import { supabase } from "./supabaseClient";

export type SellerReview = {
  id: string;
  buyerName: string;
  productName: string;
  rating: number;
  comment: string;
  createdAt: string;
};

type ValidationResult = {
  status: "sukses" | "gagal" | "info";
  pesan: string;
  tiket?: Tiket;
};

type OrdersContextType = {
  pesanan: Pesanan[];
  tiket: Tiket[];
  reviews: SellerReview[];
  hasLiveOrders: boolean;
  updateStatusPesanan: (id: string, status: StatusPesanan) => { ok: boolean; ticketCode?: string };
  terimaSemuaPesanan: () => number;
  validasiTiket: (kode: string) => Promise<ValidationResult>;
  refreshOrders: () => Promise<void>;
};

const OrdersContext = createContext<OrdersContextType | null>(null);

const STORAGE_BUYER_ORDERS_KEY = "sajiva_orders";
const STORAGE_SELLER_OVERRIDES_KEY = "sajiva_seller_order_overrides_v1";
const BUYER_SWR_CACHE_KEY = "sajiva_swr_cache_v1";

type OrderOverride = {
  status: StatusPesanan;
  kodeTiket?: string;
};

function clearBuyerCatalogCache() {
  try {
    sessionStorage.removeItem(BUYER_SWR_CACHE_KEY);
  } catch {
    // Ignore storage errors
  }
}

function readSellerOverrides(): Record<string, OrderOverride> {
  try {
    const raw = localStorage.getItem(STORAGE_SELLER_OVERRIDES_KEY);
    if (!raw) return {};
    const parsed = JSON.parse(raw);
    return parsed && typeof parsed === "object" ? parsed : {};
  } catch {
    return {};
  }
}

function writeSellerOverride(id: string, status: StatusPesanan, kodeTiket?: string) {
  try {
    const current = readSellerOverrides();
    current[id] = {
      status,
      ...(kodeTiket && kodeTiket !== "-" ? { kodeTiket } : {}),
    };
    localStorage.setItem(STORAGE_SELLER_OVERRIDES_KEY, JSON.stringify(current));
  } catch {
    // Ignore storage errors
  }
}

function applySellerOverrides(list: Pesanan[]): Pesanan[] {
  const overrides = readSellerOverrides();
  return list.map((p) => {
    if (p.dbId) return p;
    const ov = overrides[p.id];
    if (!ov) return p;
    return {
      ...p,
      status: ov.status,
      kodeTiket: ov.kodeTiket || p.kodeTiket,
    };
  });
}

type BuyerOrderRaw = {
  id: string;
  dbId?: number;
  store?: string;
  foodName?: string;
  qty?: number;
  total?: number;
  pickupTime?: string;
  ticketCode?: string;
  status?: string;
  notes?: string;
  cancelReason?: string;
  date?: string;
  buyerName?: string;
  buyerPhone?: string;
  items?: Array<{ foodId?: string; foodName?: string; qty?: number; priceSurplus?: number }>;
};

type SupabaseOrderItemRow = {
  id: number;
  product_id: string | null;
  product_name: string | null;
  quantity: number;
  price_at_purchase: number;
  subtotal: number;
  products?: { name?: string | null } | null;
};

type SupabaseOrderRow = {
  id: number;
  created_at: string;
  user_id: string | null;
  vendor_id: string | null;
  order_code: string | null;
  ticket_code: string | null;
  total_price: number;
  saved_amount: number | null;
  pickup_time: string | null;
  buyer_name: string | null;
  buyer_phone: string | null;
  status: string;
  note: string | null;
  cancel_reason: string | null;
  order_items?: SupabaseOrderItemRow[] | null;
};

function isLocalNodeApiEnabled(): boolean {
  try {
    return (
      typeof window !== "undefined" &&
      (window.location.port === "3000" || sessionStorage.getItem("sajiva_local_api") === "1")
    );
  } catch {
    return false;
  }
}

export function generateSjvTicket(): string {
  const num = Math.floor(1000 + Math.random() * 9000);
  const letters = "ABCDEFGHJKLMNPQRSTUVWXYZ";
  const suffix =
    letters[Math.floor(Math.random() * letters.length)] +
    letters[Math.floor(Math.random() * letters.length)];
  return `SJV-${num}-${suffix}`;
}

function normalizeStatus(status?: string): StatusPesanan {
  switch (status) {
    case "Siap Diambil":
      return "Siap Diambil";
    case "Selesai":
      return "Selesai";
    case "Dibatalkan":
    case "Ditolak":
    case "Batal":
    case "Kedaluwarsa":
      return "Dibatalkan";
    default:
      return "Menunggu Konfirmasi";
  }
}

function formatTanggalOrder(iso?: string): string {
  if (!iso) return "Baru saja";
  try {
    const dt = new Date(iso);
    if (Number.isNaN(dt.getTime())) return "Baru saja";
    return dt.toLocaleString("id-ID", {
      day: "2-digit",
      month: "short",
      hour: "2-digit",
      minute: "2-digit",
    }) + " WIB";
  } catch {
    return "Baru saja";
  }
}

function convertSupabaseOrder(r: SupabaseOrderRow): Pesanan {
  const rawItems = Array.isArray(r.order_items) ? r.order_items : [];
  const items = rawItems.map((it) => ({
    name: it.product_name || it.products?.name || "Menu Surplus",
    qty: Number(it.quantity) || 1,
    price: Number(it.price_at_purchase) || 0,
  }));
  const itemDesc =
    items.length > 0
      ? items.map((it) => `${it.name} (${it.qty}x)`).join(", ")
      : "Paket Surplus";
  const totalQty = items.reduce((s, it) => s + it.qty, 0) || 1;
  const rawPickup = (r.pickup_time || "").trim();
  const batasAmbil = rawPickup
    ? /wib/i.test(rawPickup)
      ? rawPickup
      : `${rawPickup} WIB`
    : "Hari ini";

  return {
    id: r.order_code || `#ORD-${r.id}`,
    dbId: Number(r.id),
    createdAt: r.created_at,
    savedAmount: Number(r.saved_amount || 0),
    items,
    pembeli: r.buyer_name || "Pembeli SAJIVA",
    noHp: r.buyer_phone || "-",
    produk: itemDesc,
    jumlah: totalQty,
    total: Number(r.total_price || 0),
    tanggal: formatTanggalOrder(r.created_at),
    batasAmbil,
    status: normalizeStatus(r.status),
    kodeTiket: r.ticket_code && r.ticket_code !== "-" ? String(r.ticket_code) : "-",
    catatan: r.note || r.cancel_reason || "",
  };
}

function readBuyerOrdersFromStorage(): BuyerOrderRaw[] {
  try {
    const raw = localStorage.getItem(STORAGE_BUYER_ORDERS_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

function orderBelongsToSeller(o: BuyerOrderRaw, sellerStoreName?: string): boolean {
  if (!sellerStoreName || !o.store) return true;
  const a = sellerStoreName.trim().toLowerCase();
  const b = o.store.trim().toLowerCase();
  return a === b || b.includes(a) || a.includes(b);
}

function convertBuyerOrder(o: BuyerOrderRaw): Pesanan {
  const items = Array.isArray(o.items)
    ? o.items.map((it) => ({
        name: it.foodName || "Menu Surplus",
        qty: Number(it.qty || 1),
        price: Number(it.priceSurplus || 0),
      }))
    : undefined;
  const itemDesc =
    items && items.length > 0
      ? items.map((it) => `${it.name} (${it.qty}x)`).join(", ")
      : o.foodName || "Paket Surplus";

  return {
    id: String(o.id || "#ORD-0000"),
    ...(o.dbId ? { dbId: Number(o.dbId) } : {}),
    ...(items ? { items } : {}),
    pembeli: o.buyerName || "Pembeli SAJIVA",
    noHp: o.buyerPhone || "-",
    produk: itemDesc,
    jumlah: Number(o.qty || 1),
    total: Number(o.total || 0),
    tanggal: o.date || "Baru saja",
    batasAmbil: o.pickupTime
      ? /wib/i.test(o.pickupTime)
        ? o.pickupTime
        : `${o.pickupTime} WIB`
      : "Hari ini",
    status: normalizeStatus(o.status),
    kodeTiket: o.ticketCode && o.ticketCode !== "-" ? o.ticketCode : "-",
    catatan: o.notes || "",
  };
}

function buildTiketFromPesanan(list: Pesanan[], baseTiket: Tiket[], hasLive: boolean): Tiket[] {
  const byCode = new Map<string, Tiket>();
  if (!hasLive) {
    for (const t of baseTiket) {
      byCode.set(t.kodeTiket.toUpperCase(), t);
    }
  }
  for (const p of list) {
    if (!p.kodeTiket || p.kodeTiket === "-") continue;
    const key = p.kodeTiket.toUpperCase();
    const statusTiket: Tiket["status"] =
      p.status === "Selesai"
        ? "Sudah Digunakan"
        : p.status === "Dibatalkan"
        ? "Kadaluarsa"
        : "Aktif";
    byCode.set(key, {
      kodeTiket: p.kodeTiket,
      idPesanan: p.id,
      ...(p.dbId ? { dbId: p.dbId } : {}),
      pembeli: p.pembeli,
      produk: p.produk,
      jumlah: p.jumlah,
      totalBayar: p.total,
      batasAmbil: p.batasAmbil,
      status: statusTiket,
    });
  }
  return Array.from(byCode.values());
}

function mergeOrders(
  supabaseOrders: Pesanan[],
  localAndServerOrders: Pesanan[],
  fallbackOrders: Pesanan[]
): { merged: Pesanan[]; hasLive: boolean } {
  const seen = new Set<string>();
  const realList: Pesanan[] = [];
  for (const o of [...supabaseOrders, ...localAndServerOrders]) {
    const key = o.dbId ? `db:${o.dbId}` : `id:${o.id}`;
    if (!seen.has(key) && !seen.has(`id:${o.id}`)) {
      seen.add(key);
      seen.add(`id:${o.id}`);
      realList.push(o);
    }
  }
  if (realList.length > 0) {
    return { merged: realList, hasLive: true };
  }
  return { merged: [...fallbackOrders], hasLive: false };
}

export function OrdersProvider({ children }: { children: ReactNode }) {
  const { user } = useAuth();
  const rawServerOrdersRef = useRef<BuyerOrderRaw[]>([]);
  const supabaseOrdersRef = useRef<Pesanan[]>([]);

  const [state, setState] = useState<{
    pesanan: Pesanan[];
    tiket: Tiket[];
    reviews: SellerReview[];
    hasLiveOrders: boolean;
  }>(() => {
    const localReal = readBuyerOrdersFromStorage().map(convertBuyerOrder);
    const { merged, hasLive } = mergeOrders([], localReal, daftarPesanan);
    const applied = applySellerOverrides(merged);
    return {
      pesanan: applied,
      tiket: buildTiketFromPesanan(applied, daftarTiket, hasLive),
      reviews: [],
      hasLiveOrders: hasLive,
    };
  });

  const syncAll = useCallback(() => {
    const storeName = user?.namaToko;
    const localReal = readBuyerOrdersFromStorage()
      .filter((o) => orderBelongsToSeller(o, storeName))
      .map(convertBuyerOrder);
    const serverReal = rawServerOrdersRef.current
      .filter((o) => orderBelongsToSeller(o, storeName))
      .map(convertBuyerOrder);
    const { merged, hasLive } = mergeOrders(
      supabaseOrdersRef.current,
      [...serverReal, ...localReal],
      daftarPesanan
    );
    const applied = applySellerOverrides(merged);
    setState((prev) => ({
      ...prev,
      pesanan: applied,
      tiket: buildTiketFromPesanan(applied, daftarTiket, hasLive),
      hasLiveOrders: hasLive,
    }));
  }, [user?.namaToko]);

  const fetchSupabaseOrders = useCallback(async () => {
    const vendorId = user?.vendorId;
    if (!vendorId) {
      supabaseOrdersRef.current = [];
      return;
    }
    try {
      const [ordersRes, reviewsRes] = await Promise.all([
        supabase
          .from("order")
          .select(
            "id, created_at, user_id, vendor_id, order_code, ticket_code, total_price, saved_amount, pickup_time, buyer_name, buyer_phone, status, note, cancel_reason, order_items(id, product_id, product_name, quantity, price_at_purchase, subtotal, products(name))"
          )
          .eq("vendor_id", vendorId)
          .order("created_at", { ascending: false }),
        supabase
          .from("reviews")
          .select("id, buyer_name, product_name, rating, comment, created_at")
          .eq("vendor_id", vendorId)
          .order("created_at", { ascending: false }),
      ]);

      if (!ordersRes.error && Array.isArray(ordersRes.data)) {
        supabaseOrdersRef.current = (ordersRes.data as unknown as SupabaseOrderRow[]).map(
          convertSupabaseOrder
        );
      }

      if (!reviewsRes.error && Array.isArray(reviewsRes.data)) {
        const mappedReviews: SellerReview[] = reviewsRes.data.map((rv) => ({
          id: String(rv.id),
          buyerName: rv.buyer_name || "Pembeli SAJIVA",
          productName: rv.product_name || "Menu Surplus",
          rating: Number(rv.rating) || 5,
          comment: rv.comment || "",
          createdAt: rv.created_at,
        }));
        setState((prev) => ({ ...prev, reviews: mappedReviews }));
      }
      syncAll();
    } catch {
      // Fallback ke data lokal saat offline
    }
  }, [syncAll, user?.vendorId]);

  const fetchServerOrders = useCallback(async () => {
    if (!isLocalNodeApiEnabled()) return;
    try {
      const res = await fetch("/api/orders", { cache: "no-store" });
      if (!res.ok) return;
      const contentType = res.headers.get("content-type") || "";
      if (!contentType.includes("application/json")) return;
      const payload = await res.json();
      const rawOrders = Array.isArray(payload?.orders) ? payload.orders : [];
      rawServerOrdersRef.current = rawOrders;
      syncAll();
    } catch {
      // Static mode tidak punya /api/orders
    }
  }, [syncAll]);

  const refreshOrders = useCallback(async () => {
    await Promise.all([fetchSupabaseOrders(), fetchServerOrders()]);
    syncAll();
  }, [fetchServerOrders, fetchSupabaseOrders, syncAll]);

  useEffect(() => {
    syncAll();
    fetchSupabaseOrders();
    fetchServerOrders();
    const timer = setInterval(() => {
      fetchSupabaseOrders();
      fetchServerOrders();
    }, 8000);
    const onStorage = (e: StorageEvent) => {
      if (!e.key || e.key === STORAGE_BUYER_ORDERS_KEY) {
        syncAll();
      }
    };
    const onFocus = () => {
      syncAll();
      fetchSupabaseOrders();
      fetchServerOrders();
    };
    window.addEventListener("storage", onStorage);
    window.addEventListener("focus", onFocus);
    return () => {
      clearInterval(timer);
      window.removeEventListener("storage", onStorage);
      window.removeEventListener("focus", onFocus);
    };
  }, [fetchServerOrders, fetchSupabaseOrders, syncAll]);

  function persistStatusEverywhere(
    matchId: string | null,
    matchCode: string | null,
    status: StatusPesanan,
    newTicketCode?: string,
    dbId?: number
  ) {
    clearBuyerCatalogCache();

    if (dbId) {
      const patch: Record<string, unknown> = {
        status,
        updated_at: new Date().toISOString(),
      };
      if (status === "Siap Diambil" && newTicketCode && newTicketCode !== "-") {
        patch.ticket_code = newTicketCode;
      }
      if (status === "Selesai") {
        patch.payment_status = "paid";
      }
      if (status === "Dibatalkan") {
        patch.cancel_reason = "Dibatalkan oleh Mitra Toko";
      }
      supabase
        .from("order")
        .update(patch)
        .eq("id", dbId)
        .then(({ error }) => {
          if (error) {
            console.error("Gagal memperbarui pesanan di Supabase:", error.message);
          } else {
            supabaseOrdersRef.current = supabaseOrdersRef.current.map((p) =>
              p.dbId === dbId
                ? { ...p, status, kodeTiket: newTicketCode || p.kodeTiket }
                : p
            );
          }
        });
    }

    try {
      const list = readBuyerOrdersFromStorage();
      let changed = false;
      const updated = list.map((o) => {
        const idMatch =
          (matchId && String(o.id) === String(matchId)) ||
          (dbId && Number(o.dbId) === Number(dbId));
        const codeMatch =
          matchCode &&
          o.ticketCode &&
          String(o.ticketCode).toUpperCase() === matchCode.toUpperCase();
        if (idMatch || codeMatch) {
          changed = true;
          return {
            ...o,
            status,
            ...(newTicketCode ? { ticketCode: newTicketCode } : {}),
            ...(status === "Dibatalkan" && !o.cancelReason
              ? { cancelReason: "Dibatalkan oleh Mitra Toko" }
              : {}),
          };
        }
        return o;
      });
      if (changed) {
        localStorage.setItem(STORAGE_BUYER_ORDERS_KEY, JSON.stringify(updated));
      }
    } catch {
      // Ignore storage errors
    }

    rawServerOrdersRef.current = rawServerOrdersRef.current.map((o) => {
      const idMatch = matchId && String(o.id) === String(matchId);
      const codeMatch =
        matchCode &&
        o.ticketCode &&
        String(o.ticketCode).toUpperCase() === matchCode.toUpperCase();
      if (idMatch || codeMatch) {
        return {
          ...o,
          status,
          ...(newTicketCode ? { ticketCode: newTicketCode } : {}),
        };
      }
      return o;
    });

    if (isLocalNodeApiEnabled()) {
      try {
        fetch("/api/orders", {
          method: "PATCH",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            id: matchId || undefined,
            ticketCode: newTicketCode || matchCode || undefined,
            status,
            ...(status === "Dibatalkan" ? { cancelReason: "Dibatalkan oleh Mitra Toko" } : {}),
          }),
        }).catch(() => {});
      } catch {
        // Ignore network errors
      }
    }
  }

  function updateStatusPesanan(id: string, status: StatusPesanan): { ok: boolean; ticketCode?: string } {
    const target = state.pesanan.find((p) => p.id === id);
    const issuedCode =
      status === "Siap Diambil" && (!target?.kodeTiket || target.kodeTiket === "-")
        ? generateSjvTicket()
        : target?.kodeTiket;

    if (!target?.dbId) {
      writeSellerOverride(id, status, issuedCode);
    }

    setState((prev) => {
      const nextPesanan = prev.pesanan.map((p) =>
        p.id === id ? { ...p, status, kodeTiket: issuedCode || p.kodeTiket } : p
      );
      return {
        ...prev,
        pesanan: nextPesanan,
        tiket: buildTiketFromPesanan(nextPesanan, daftarTiket, prev.hasLiveOrders),
      };
    });

    persistStatusEverywhere(
      id,
      target?.kodeTiket && target.kodeTiket !== "-" ? target.kodeTiket : null,
      status,
      issuedCode && issuedCode !== "-" ? issuedCode : undefined,
      target?.dbId
    );

    return { ok: true, ticketCode: issuedCode };
  }

  function terimaSemuaPesanan(): number {
    const pending = state.pesanan.filter((p) => p.status === "Menunggu Konfirmasi");
    if (pending.length === 0) return 0;

    const codeById = new Map<string, string>();
    for (const p of pending) {
      const code = p.kodeTiket && p.kodeTiket !== "-" ? p.kodeTiket : generateSjvTicket();
      codeById.set(p.id, code);
      if (!p.dbId) {
        writeSellerOverride(p.id, "Siap Diambil", code);
      }
      persistStatusEverywhere(p.id, null, "Siap Diambil", code, p.dbId);
    }

    setState((prev) => {
      const nextPesanan = prev.pesanan.map((p) => {
        const nextCode = codeById.get(p.id);
        return nextCode ? { ...p, status: "Siap Diambil" as StatusPesanan, kodeTiket: nextCode } : p;
      });
      return {
        ...prev,
        pesanan: nextPesanan,
        tiket: buildTiketFromPesanan(nextPesanan, daftarTiket, prev.hasLiveOrders),
      };
    });

    return pending.length;
  }

  async function validasiTiket(rawKode: string): Promise<ValidationResult> {
    const kode = rawKode.trim().toUpperCase();
    if (!kode) {
      return {
        status: "gagal",
        pesan: "Masukkan kode tiket pengambilan terlebih dahulu.",
      };
    }

    let found = state.tiket.find((t) => t.kodeTiket.toUpperCase() === kode);

    if ((!found || !found.dbId) && user?.vendorId) {
      try {
        const { data, error } = await supabase
          .from("order")
          .select(
            "id, order_code, ticket_code, total_price, status, pickup_time, buyer_name, order_items(product_name, quantity, products(name))"
          )
          .eq("vendor_id", user.vendorId)
          .ilike("ticket_code", kode)
          .maybeSingle();

        if (!error && data) {
          const row = data as unknown as SupabaseOrderRow;
          const items = Array.isArray(row.order_items) ? row.order_items : [];
          const produkDesc =
            items.length > 0
              ? items
                  .map((it) => `${it.product_name || it.products?.name || "Menu Surplus"} (${it.quantity || 1}x)`)
                  .join(", ")
              : "Paket Surplus";
          const totalQty = items.reduce((s, it) => s + (Number(it.quantity) || 1), 0) || 1;
          const norm = normalizeStatus(row.status);
          found = {
            kodeTiket: String(row.ticket_code || kode).toUpperCase(),
            idPesanan: row.order_code || `#ORD-${row.id}`,
            dbId: Number(row.id),
            pembeli: row.buyer_name || "Pembeli SAJIVA",
            produk: produkDesc,
            jumlah: totalQty,
            totalBayar: Number(row.total_price || 0),
            batasAmbil: row.pickup_time || "Hari ini",
            status:
              norm === "Selesai"
                ? "Sudah Digunakan"
                : norm === "Dibatalkan"
                ? "Kadaluarsa"
                : "Aktif",
          };
        }
      } catch {
        // Ignore network error, continue with local state
      }
    }

    if (!found) {
      if (/^SJV-[A-Z0-9-]+$/i.test(kode)) {
        return {
          status: "info",
          pesan: `Kode "${kode}" tidak ditemukan pada daftar pesanan toko ini.`,
        };
      }
      return {
        status: "gagal",
        pesan: `Kode tiket "${kode}" tidak ditemukan. Periksa kembali kode dari halaman Pesanan pembeli.`,
      };
    }

    if (found.status === "Sudah Digunakan") {
      return {
        status: "gagal",
        pesan: `Kode tiket "${kode}" sudah digunakan sebelumnya.`,
        tiket: found,
      };
    }

    if (found.status === "Kadaluarsa") {
      return {
        status: "gagal",
        pesan: `Kode tiket "${kode}" sudah dibatalkan atau melewati batas pengambilan.`,
        tiket: found,
      };
    }

    if (!found.dbId) {
      writeSellerOverride(found.idPesanan, "Selesai", kode);
    }

    const updatedTiket: Tiket = { ...found, status: "Sudah Digunakan" };
    setState((prev) => {
      const nextPesanan = prev.pesanan.map((p) =>
        p.kodeTiket.toUpperCase() === kode || (found?.dbId && p.dbId === found.dbId)
          ? { ...p, status: "Selesai" as StatusPesanan }
          : p
      );
      const nextTiket = prev.tiket.some((t) => t.kodeTiket.toUpperCase() === kode)
        ? prev.tiket.map((t) => (t.kodeTiket.toUpperCase() === kode ? updatedTiket : t))
        : [updatedTiket, ...prev.tiket];
      return { ...prev, pesanan: nextPesanan, tiket: nextTiket };
    });

    persistStatusEverywhere(found.idPesanan, kode, "Selesai", undefined, found.dbId);

    return {
      status: "sukses",
      pesan: `Kode "${kode}" valid! Serahkan pesanan & terima pembayaran tunai sebesar Rp ${Number(
        found.totalBayar || 0
      ).toLocaleString("id-ID")}.`,
      tiket: updatedTiket,
    };
  }

  return (
    <OrdersContext.Provider
      value={{
        pesanan: state.pesanan,
        tiket: state.tiket,
        reviews: state.reviews,
        hasLiveOrders: state.hasLiveOrders,
        updateStatusPesanan,
        terimaSemuaPesanan,
        validasiTiket,
        refreshOrders,
      }}
    >
      {children}
    </OrdersContext.Provider>
  );
}

export function useOrders() {
  const ctx = useContext(OrdersContext);
  if (!ctx) throw new Error("useOrders harus dipakai di dalam OrdersProvider");
  return ctx;
}
