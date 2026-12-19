const SUPABASE_CONFIG = {
  SUPABASE_URL: "https://yaemtuabiwgnzgimsoda.supabase.co",
  SUPABASE_ANON_KEY: "sb_publishable_jvsNCxjA296kuxIsfS4IQA_uT6TG5Xb"
};

const SajivaSupabase = {
  _client: null,

  isConfigured() {
    const url = String(SUPABASE_CONFIG.SUPABASE_URL || "").trim();
    const key = String(SUPABASE_CONFIG.SUPABASE_ANON_KEY || "").trim();
    const isPlaceholder = !url || url.includes("xxxx.supabase.co") || url.includes("TEMPEL");
    return !isPlaceholder && /^https:\/\/.+\.supabase\.co$/i.test(url) && key.length > 10;
  },

  getClient() {
    if (this._client) return this._client;
    if (!this.isConfigured()) {
      return null;
    }
    if (typeof window.supabase === "undefined" || typeof window.supabase.createClient !== "function") {
      console.warn("[SAJIVA Supabase] CDN @supabase/supabase-js@2 belum termuat.");
      return null;
    }
    try {
      this._client = window.supabase.createClient(
        SUPABASE_CONFIG.SUPABASE_URL,
        SUPABASE_CONFIG.SUPABASE_ANON_KEY
      );
      return this._client;
    } catch (err) {
      console.warn("[SAJIVA Supabase] Gagal inisialisasi client:", err);
      return null;
    }
  }
};

if (SajivaSupabase.isConfigured()) {
  console.info("[SAJIVA Supabase] Client siap untuk:", SUPABASE_CONFIG.SUPABASE_URL);
} else {
  console.info("[SAJIVA Supabase] SUPABASE_URL masih placeholder (https://xxxx.supabase.co). Menggunakan mode fallback lokal.");
}
