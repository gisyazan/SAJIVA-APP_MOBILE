// SAJIVA Auth Service — Terhubung ke Supabase Auth & tabel `profiles` (dengan fallback lokal)
const Auth = {
  KEYS: {
    ACCOUNTS: "sajiva_accounts",
    LOGGED_IN: "sajiva_logged_in",
    USER: "sajiva_user"
  },

  DEFAULT_ACCOUNTS: [
    {
      id: "usr-buyer-1",
      role: "buyer",
      email: "rani.nuraeni@email.com",
      password: "password123",
      name: "Rani Nur Aeni",
      phone: "0812-3456-7890",
      location: "Bandung, Jawa Barat"
    },
    {
      id: "usr-seller-1",
      role: "seller",
      email: "warungbusri@email.com",
      password: "password123",
      name: "Ibu Sri Rahayu",
      storeName: "Warung Bu Sri",
      phone: "0812-3456-7890",
      location: "Bandung, Jawa Barat",
      address: "Jl. Pendidikan No. 14",
      hours: "07.00 - 20.00 WIB"
    }
  ],

  _sessionReadyPromise: null,

  _computeInitials(name) {
    const clean = String(name || "").trim();
    if (!clean) return "SJ";
    return clean
      .split(/\s+/)
      .map(n => n[0])
      .join("")
      .substring(0, 2)
      .toUpperCase();
  },

  isValidEmail(email) {
    return /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(String(email || "").trim());
  },

  _getSupabaseClient() {
    return typeof SajivaSupabase !== "undefined" ? SajivaSupabase.getClient() : null;
  },

  initAccounts() {
    let accounts = [];
    try {
      const raw = localStorage.getItem(this.KEYS.ACCOUNTS);
      accounts = raw ? JSON.parse(raw) : [];
    } catch {
      accounts = [];
    }
    if (!Array.isArray(accounts)) accounts = [];

    let changed = false;
    this.DEFAULT_ACCOUNTS.forEach(def => {
      const exists = accounts.some(acc => String(acc.email).toLowerCase() === def.email.toLowerCase());
      if (!exists) {
        accounts.push({ ...def });
        changed = true;
      }
    });
    if (changed || !localStorage.getItem(this.KEYS.ACCOUNTS)) {
      localStorage.setItem(this.KEYS.ACCOUNTS, JSON.stringify(accounts));
    }
    return accounts;
  },

  getAccounts() {
    return this.initAccounts();
  },

  _saveAccounts(accounts) {
    localStorage.setItem(this.KEYS.ACCOUNTS, JSON.stringify(accounts));
  },

  isLoggedIn() {
    return localStorage.getItem(this.KEYS.LOGGED_IN) === "true" && !!this.getUser();
  },

  getUser() {
    try {
      const raw = localStorage.getItem(this.KEYS.USER);
      return raw ? JSON.parse(raw) : null;
    } catch {
      return null;
    }
  },

  _setSession(userObj) {
    const displayName = userObj.role === "seller" && userObj.storeName
      ? userObj.storeName
      : (userObj.full_name || userObj.name);

    const safeUser = {
      id: userObj.id,
      role: userObj.role || "buyer",
      email: userObj.email,
      name: userObj.full_name || userObj.name || "Pengguna SAJIVA",
      displayName,
      storeName: userObj.storeName || "",
      phone: userObj.phone || "",
      avatar_url: userObj.avatar_url || "",
      location: userObj.location || "Bandung, Jawa Barat",
      address: userObj.address || "",
      hours: userObj.hours || "",
      initials: this._computeInitials(displayName || userObj.email)
    };

    localStorage.setItem(this.KEYS.LOGGED_IN, "true");
    localStorage.setItem(this.KEYS.USER, JSON.stringify(safeUser));
    return safeUser;
  },

  _clearSession() {
    localStorage.removeItem(this.KEYS.LOGGED_IN);
    localStorage.removeItem(this.KEYS.USER);
  },

  async initSession() {
    if (this._sessionReadyPromise) return this._sessionReadyPromise;

    this._sessionReadyPromise = (async () => {
      this.initAccounts();
      this.renderNavbar();
      const sb = this._getSupabaseClient();

      if (!sb) {
        this.renderNavbar();
        return this.getUser();
      }

      try {
        const { data, error } = await sb.auth.getSession();
        if (error) {
          console.warn("[SAJIVA Auth] Gagal cek session Supabase:", error.message);
          this.renderNavbar();
          return this.getUser();
        }

        const session = data?.session;
        if (!session || !session.user) {
          this._clearSession();
          this.renderNavbar();
          return null;
        }

        const profile = await this.fetchProfileFromSupabase(session.user);
        this._setSession(profile);
        this.renderNavbar();
        return this.getUser();
      } catch (err) {
        console.warn("[SAJIVA Auth] Error cek session:", err);
        this.renderNavbar();
        return this.getUser();
      }
    })();

    return this._sessionReadyPromise;
  },

  _parseHoursRange(hoursText) {
    const matches = String(hoursText || "").match(/(\d{1,2})[:.](\d{2})/g);
    if (matches && matches.length >= 2) {
      const fmt = v => v.replace(".", ":").padStart(5, "0") + ":00";
      return { open_time: fmt(matches[0]), close_time: fmt(matches[1]) };
    }
    return { open_time: "08:00:00", close_time: "20:00:00" };
  },

  async _ensureSellerVendor(sb, userId, info = {}) {
    if (!sb || !userId) return null;
    try {
      const { data: existing } = await sb
        .from("vendors")
        .select("id, name, phone, address, city, open_time, close_time")
        .eq("owner_id", userId)
        .maybeSingle();

      if (existing) return existing;

      const storeName = String(info.storeName || info.name || "Mitra Toko SAJIVA").trim();
      const { open_time, close_time } = this._parseHoursRange(info.hours);
      const { data: inserted, error: insertErr } = await sb
        .from("vendors")
        .insert({
          owner_id: userId,
          name: storeName.length >= 2 ? storeName : "Mitra Toko SAJIVA",
          phone: info.phone || null,
          address: info.address || null,
          city: info.city || "Bandung",
          latitude: typeof info.latitude === "number" ? info.latitude : null,
          longitude: typeof info.longitude === "number" ? info.longitude : null,
          open_time,
          close_time,
          is_open: true,
          status: "active"
        })
        .select("id, name, phone, address, city, open_time, close_time")
        .maybeSingle();

      if (!insertErr && inserted) return inserted;

      const { data: rpcVendor } = await sb.rpc("register_vendor", {
        p_name: storeName.length >= 2 ? storeName : "Mitra Toko SAJIVA",
        p_phone: info.phone || null,
        p_address: info.address || null,
        p_city: info.city || "Bandung"
      });
      return rpcVendor || null;
    } catch (err) {
      console.warn("[SAJIVA Auth] Catatan _ensureSellerVendor:", err);
      return null;
    }
  },

  async fetchProfileFromSupabase(authUser) {
    const sb = this._getSupabaseClient();
    const meta = authUser?.user_metadata || {};
    const fallback = {
      id: authUser.id,
      email: authUser.email,
      full_name: meta.full_name || authUser.email.split("@")[0],
      phone: meta.phone || "",
      avatar_url: meta.avatar_url || "",
      role: meta.role || "buyer",
      storeName: meta.store_name || "",
      address: meta.address || "",
      location: meta.city || "Bandung, Jawa Barat",
      hours: meta.hours || ""
    };

    if (!sb) return fallback;

    try {
      const { data, error } = await sb
        .from("profiles")
        .select("id, full_name, phone, avatar_url, role")
        .eq("id", authUser.id)
        .maybeSingle();

      let profileData = data;
      if (error) {
        console.warn("[SAJIVA Auth] Gagal memuat tabel profiles:", error.message);
        return fallback;
      }

      if (!profileData) {
        await sb.from("profiles").upsert({
          id: authUser.id,
          full_name: fallback.full_name,
          phone: fallback.phone || null,
          avatar_url: fallback.avatar_url || null,
          role: fallback.role
        });
        profileData = {
          id: authUser.id,
          full_name: fallback.full_name,
          phone: fallback.phone,
          avatar_url: fallback.avatar_url,
          role: fallback.role
        };
      }

      const finalRole = profileData.role || fallback.role;
      let vendorInfo = null;
      if (finalRole === "seller") {
        vendorInfo = await this._ensureSellerVendor(sb, authUser.id, {
          storeName: meta.store_name || meta.nama_toko || profileData.full_name,
          phone: profileData.phone || fallback.phone,
          address: meta.address || "",
          city: meta.city || "Bandung",
          hours: meta.hours || ""
        });
      }

      const openStr = vendorInfo?.open_time ? String(vendorInfo.open_time).slice(0, 5) : "";
      const closeStr = vendorInfo?.close_time ? String(vendorInfo.close_time).slice(0, 5) : "";

      return {
        id: profileData.id,
        email: authUser.email,
        full_name: profileData.full_name || fallback.full_name,
        phone: profileData.phone || "",
        avatar_url: profileData.avatar_url || "",
        role: finalRole,
        storeName: vendorInfo?.name || fallback.storeName,
        address: vendorInfo?.address || fallback.address,
        location: vendorInfo?.city || fallback.location,
        hours: openStr && closeStr ? `${openStr} - ${closeStr} WIB` : fallback.hours
      };
    } catch (err) {
      console.warn("[SAJIVA Auth] Error fetchProfileFromSupabase:", err);
      return fallback;
    }
  },

  async refreshProfile() {
    const sb = this._getSupabaseClient();
    if (!sb) return this.getUser();
    try {
      const { data } = await sb.auth.getUser();
      if (!data?.user) return null;
      const profile = await this.fetchProfileFromSupabase(data.user);
      const user = this._setSession(profile);
      this.renderNavbar();
      return user;
    } catch {
      return this.getUser();
    }
  },

  _translateAuthError(err, fallbackText) {
    const raw = String(err?.message || err?.error_description || err?.msg || "").trim();
    const low = raw.toLowerCase();
    if (!raw) return fallbackText;
    if (low.includes("already registered") || low.includes("already exists") || low.includes("user_already_exists")) {
      return "Email sudah terdaftar. Silakan gunakan email lain atau masuk.";
    }
    if (low.includes("invalid login credentials")) {
      return "Email atau password salah. Silakan periksa kembali.";
    }
    if (low.includes("email not confirmed")) {
      return "Email belum diverifikasi. Silakan cek kotak masuk email Anda.";
    }
    if (low.includes("unable to validate email") || low.includes("invalid email")) {
      return "Format email tidak valid. Gunakan format example@email.com.";
    }
    if (low.includes("password should be at least") || low.includes("weak password")) {
      return "Password minimal harus 8 karakter dan cukup kuat.";
    }
    if (low.includes("rate limit") || low.includes("too many requests")) {
      return "Terlalu banyak percobaan. Tunggu beberapa saat lalu coba lagi.";
    }
    if (low.includes("failed to fetch") || low.includes("network")) {
      return "Koneksi ke server terganggu. Periksa internet Anda dan coba lagi.";
    }
    return raw;
  },

  async register(payload) {
    const role = payload.role === "seller" ? "seller" : "buyer";
    const name = String(payload.name || "").trim();
    const email = String(payload.email || "").trim().toLowerCase();
    const phone = String(payload.phone || "").trim();
    const password = String(payload.password || "");
    const confirmPassword = String(payload.confirmPassword || "");

    if (!name || !email || !phone || !password || !confirmPassword) {
      return { ok: false, message: "Mohon lengkapi semua kolom yang wajib diisi." };
    }
    if (!this.isValidEmail(email)) {
      return { ok: false, message: "Format email tidak valid. Contoh: example@email.com" };
    }
    if (password.length < 8) {
      return { ok: false, message: "Password minimal harus 8 karakter." };
    }
    if (password !== confirmPassword) {
      return { ok: false, message: "Konfirmasi password tidak cocok." };
    }
    if (role === "seller" && (!String(payload.storeName || "").trim() || !String(payload.address || "").trim() || !String(payload.hours || "").trim())) {
      return { ok: false, message: "Mohon lengkapi nama toko, alamat, dan jam operasional." };
    }

    const sb = this._getSupabaseClient();
    if (sb) {
      try {
        const { data, error } = await sb.auth.signUp({
          email,
          password,
          options: {
            data: {
              full_name: name,
              phone,
              role,
              store_name: role === "seller" ? String(payload.storeName || "").trim() : "",
              address: role === "seller" ? String(payload.address || "").trim() : "",
              city: role === "seller" ? String(payload.location || "Bandung").trim() : "",
              hours: role === "seller" ? String(payload.hours || "").trim() : ""
            }
          }
        });

        if (error) {
          return {
            ok: false,
            message: this._translateAuthError(error, "Pendaftaran gagal. Silakan periksa kembali data Anda.")
          };
        }

        // Pada Supabase, jika identities kosong berarti email sudah terdaftar sebelumnya
        if (data?.user && Array.isArray(data.user.identities) && data.user.identities.length === 0) {
          return {
            ok: false,
            message: "Email sudah terdaftar. Silakan masuk atau gunakan email lain."
          };
        }

        if (data?.user && data?.session) {
          // Insert/upsert ke tabel `profiles` hanya saat session aktif agar tidak terblokir RLS
          const { error: profErr } = await sb.from("profiles").upsert({
            id: data.user.id,
            full_name: name,
            phone,
            role
          });
          if (profErr) {
            console.warn("[SAJIVA Auth] Gagal simpan profiles saat register:", profErr.message);
          }

          if (role === "seller") {
            await this._ensureSellerVendor(sb, data.user.id, {
              storeName: String(payload.storeName || "").trim() || name,
              phone,
              address: String(payload.address || "").trim(),
              city: String(payload.location || "Bandung").trim(),
              latitude: typeof payload.latitude === "number" ? payload.latitude : null,
              longitude: typeof payload.longitude === "number" ? payload.longitude : null,
              hours: String(payload.hours || "").trim()
            });
          }
        }

        return {
          ok: true,
          requiresVerification: !data?.session,
          account: { id: data?.user?.id, email, name, role }
        };
      } catch (err) {
        return {
          ok: false,
          message: this._translateAuthError(err, "Terjadi kendala koneksi saat mendaftar.")
        };
      }
    }

    // Fallback lokal saat SUPABASE_URL belum diisi
    const accounts = this.getAccounts();
    const duplicate = accounts.some(acc => String(acc.email).toLowerCase() === email);
    if (duplicate) {
      return { ok: false, message: "Email sudah terdaftar. Silakan gunakan email lain atau masuk." };
    }

    const newAccount = {
      id: `usr-${role}-${Date.now()}`,
      role,
      email,
      password,
      name,
      phone,
      location: String(payload.location || "Bandung, Jawa Barat").trim(),
      storeName: role === "seller" ? String(payload.storeName || "").trim() : "",
      address: role === "seller" ? String(payload.address || "").trim() : "",
      hours: role === "seller" ? String(payload.hours || "").trim() : ""
    };

    accounts.push(newAccount);
    this._saveAccounts(accounts);
    return { ok: true, account: newAccount };
  },

  async loginWithCredentials(role, email, password) {
    const cleanEmail = String(email || "").trim().toLowerCase();
    const rawPass = String(password || "");

    if (!cleanEmail || !rawPass) {
      return { ok: false, message: "Email dan password wajib diisi." };
    }
    if (!this.isValidEmail(cleanEmail)) {
      return { ok: false, message: "Format email tidak valid. Contoh: example@email.com" };
    }

    const sb = this._getSupabaseClient();
    if (sb) {
      try {
        const { data, error } = await sb.auth.signInWithPassword({
          email: cleanEmail,
          password: rawPass
        });

        if (error) {
          return {
            ok: false,
            message: this._translateAuthError(error, "Email atau password salah. Silakan coba lagi.")
          };
        }

        const profile = await this.fetchProfileFromSupabase(data.user);
        if (profile.role && profile.role !== role) {
          await sb.auth.signOut();
          const expectedLabel = profile.role === "seller" ? "Penjual" : "Pembeli";
          return {
            ok: false,
            message: `Email ini terdaftar sebagai akun ${expectedLabel}. Pilih tab ${expectedLabel} untuk masuk.`
          };
        }

        const user = this._setSession(profile);
        this.renderNavbar();
        return { ok: true, user };
      } catch (err) {
        return {
          ok: false,
          message: this._translateAuthError(err, "Gagal terhubung ke server autentikasi.")
        };
      }
    }

    // Fallback lokal saat SUPABASE_URL belum diisi
    const accounts = this.getAccounts();
    const account = accounts.find(acc => String(acc.email).toLowerCase() === cleanEmail);

    if (!account) {
      return { ok: false, message: "Akun tidak ditemukan. Silakan daftar terlebih dahulu." };
    }
    if (account.role !== role) {
      const expectedLabel = account.role === "seller" ? "Penjual" : "Pembeli";
      return {
        ok: false,
        message: `Email ini terdaftar sebagai akun ${expectedLabel}. Pilih tab ${expectedLabel} untuk masuk.`
      };
    }
    if (account.password !== rawPass) {
      return { ok: false, message: "Email atau password salah. Silakan coba lagi." };
    }

    const user = this._setSession(account);
    this.renderNavbar();
    return { ok: true, user };
  },

  async updateProfile(updates) {
    const current = this.getUser();
    if (!current) return { ok: false, message: "Sesi tidak ditemukan." };

    const cleanName = String(updates.name || "").trim();
    const cleanPhone = String(updates.phone || "").trim();
    const cleanLocation = String(updates.location || "").trim();

    if (!cleanName || !cleanPhone) {
      return { ok: false, message: "Nama lengkap dan nomor HP wajib diisi." };
    }

    const sb = this._getSupabaseClient();
    if (sb) {
      try {
        const { error } = await sb
          .from("profiles")
          .update({
            full_name: cleanName,
            phone: cleanPhone
          })
          .eq("id", current.id);

        if (error) {
          return { ok: false, message: "Gagal memperbarui profil: " + error.message };
        }

        const updatedUser = this._setSession({
          ...current,
          full_name: cleanName,
          phone: cleanPhone,
          location: cleanLocation || current.location
        });
        this.renderNavbar();
        return { ok: true, user: updatedUser };
      } catch (err) {
        return { ok: false, message: "Gagal memperbarui profil: " + err.message };
      }
    }

    // Fallback lokal
    const accounts = this.getAccounts();
    const idx = accounts.findIndex(acc => String(acc.email).toLowerCase() === current.email.toLowerCase());
    if (idx === -1) return { ok: false, message: "Akun tidak ditemukan." };

    accounts[idx].name = cleanName;
    accounts[idx].phone = cleanPhone;
    accounts[idx].location = cleanLocation || accounts[idx].location;
    this._saveAccounts(accounts);

    const updatedUser = this._setSession(accounts[idx]);
    this.renderNavbar();
    return { ok: true, user: updatedUser };
  },

  async changePassword(oldPass, newPass, confirmPass) {
    const current = this.getUser();
    if (!current) return { ok: false, message: "Sesi tidak ditemukan." };

    if (String(newPass || "").length < 8) {
      return { ok: false, message: "Password baru minimal 8 karakter." };
    }
    if (newPass !== confirmPass) {
      return { ok: false, message: "Konfirmasi password baru tidak cocok." };
    }

    const sb = this._getSupabaseClient();
    if (sb) {
      try {
        const { error } = await sb.auth.updateUser({ password: newPass });
        if (error) {
          return { ok: false, message: "Gagal mengubah kata sandi: " + error.message };
        }
        return { ok: true };
      } catch (err) {
        return { ok: false, message: "Gagal mengubah kata sandi: " + err.message };
      }
    }

    // Fallback lokal
    const accounts = this.getAccounts();
    const idx = accounts.findIndex(acc => String(acc.email).toLowerCase() === current.email.toLowerCase());
    if (idx === -1) return { ok: false, message: "Akun tidak ditemukan." };

    if (accounts[idx].password !== String(oldPass || "")) {
      return { ok: false, message: "Password lama tidak sesuai." };
    }
    accounts[idx].password = newPass;
    this._saveAccounts(accounts);
    return { ok: true };
  },

  async resetPassword(email) {
    const cleanEmail = String(email || "").trim().toLowerCase();
    if (!this.isValidEmail(cleanEmail)) {
      return { ok: false, message: "Masukkan format email yang valid." };
    }

    const sb = this._getSupabaseClient();
    if (sb) {
      const { error } = await sb.auth.resetPasswordForEmail(cleanEmail);
      if (error) return { ok: false, message: error.message };
      return { ok: true };
    }

    const exists = this.getAccounts().some(a => String(a.email).toLowerCase() === cleanEmail);
    if (!exists) {
      return { ok: false, message: "Email tersebut belum terdaftar di SAJIVA." };
    }
    return { ok: true };
  },

  logout() {
    if (typeof AuthConfirmUI !== "undefined" && AuthConfirmUI.openLogoutModal) {
      AuthConfirmUI.openLogoutModal();
      return;
    }
    this.performLogout();
  },

  async performLogout() {
    const sb = this._getSupabaseClient();
    if (sb) {
      try {
        await sb.auth.signOut();
      } catch (err) {
        console.warn("[SAJIVA Auth] Error signOut:", err);
      }
    }
    this._clearSession();
    window.location.href = "index.html";
  },

  renderNavbar() {
    const guestEl = document.getElementById("nav-guest");
    const userEl = document.getElementById("nav-user");
    if (!guestEl || !userEl) return;

    if (this.isLoggedIn()) {
      const user = this.getUser();
      guestEl.style.display = "none";
      userEl.style.display = "flex";
      const avatar = document.getElementById("nav-avatar");
      if (avatar) avatar.textContent = user.initials || "SJ";
    } else {
      guestEl.style.display = "flex";
      userEl.style.display = "none";
    }
    if (typeof CartUI !== "undefined" && typeof CartUI.syncNavbarPlacement === "function") {
      CartUI.syncNavbarPlacement();
    }
    if (typeof window.syncSellerEntryPoints === "function") {
      window.syncSellerEntryPoints(this.getUser());
    }
  }
};

document.addEventListener("DOMContentLoaded", () => {
  Auth.initSession();
});
