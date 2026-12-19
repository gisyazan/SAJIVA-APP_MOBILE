const Toast = {
  container: null,
  init() {
    if (!this.container) {
      this.container = document.createElement("div");
      this.container.className = "toast-container";
      this.container.setAttribute("aria-live", "polite");
      document.body.appendChild(this.container);
    }
  },
  show(message, type = "success", duration = 3200) {
    this.init();
    const safeMsg = String(message || "").trim() || (
      type === "error"
        ? "Terjadi kesalahan. Silakan periksa kembali data Anda."
        : type === "info"
        ? "Informasi diperbarui."
        : "Berhasil!"
    );

    const toast = document.createElement("div");
    toast.className = `toast-item toast-${type}`;
    const dot = type === "error" ? "✕" : type === "info" ? "i" : "✓";

    const badge = document.createElement("span");
    badge.className = "toast-badge";
    badge.textContent = dot;

    const msg = document.createElement("span");
    msg.className = "toast-msg";
    msg.textContent = safeMsg;

    toast.appendChild(badge);
    toast.appendChild(msg);
    this.container.appendChild(toast);

    requestAnimationFrame(() => toast.classList.add("show"));
    setTimeout(() => {
      toast.classList.remove("show");
      setTimeout(() => toast.remove(), 260);
    }, duration);
  }
};

const SajivaMap = {
  googleMapsUrl(lat, lng, label = "") {
    const q = label ? `${lat},${lng} (${label})` : `${lat},${lng}`;
    return `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(q)}`;
  },

  googleMapsEmbedUrl(lat, lng, zoom = 16) {
    return `https://maps.google.com/maps?q=${lat},${lng}&z=${zoom}&output=embed`;
  },

  renderStoreMap(containerId, storeInfo) {
    const el = document.getElementById(containerId);
    if (!el || typeof storeInfo?.lat !== "number" || typeof storeInfo?.lng !== "number") return;

    const embedSrc = this.googleMapsEmbedUrl(storeInfo.lat, storeInfo.lng, 16);
    el.innerHTML = `
      <iframe
        title="Peta Lokasi ${storeInfo.store || 'Lokasi'}"
        src="${embedSrc}"
        class="gmaps-embed-frame"
        loading="lazy"
        referrerpolicy="no-referrer-when-downgrade"
        allowfullscreen>
      </iframe>
    `;
  }
};

const LocationPicker = {
  _pendingLoc: null,

  getLocationObj() {
    if (typeof SajivaData !== "undefined" && SajivaData.getActiveLocation) {
      return SajivaData.getActiveLocation();
    }
    return { id: "Bandung", name: "Bandung, Jawa Barat", lat: -6.9316, lng: 107.7175 };
  },

  get() {
    return this.getLocationObj().id;
  },

  setLocation(locObj, silent = false) {
    let saved = locObj;
    if (typeof SajivaData !== "undefined" && SajivaData.setActiveLocation) {
      saved = SajivaData.setActiveLocation(locObj);
    }
    this.renderAll();
    if (!silent) {
      Toast.show(`Lokasi disetel ke ${saved.name}`, "info", 2200);
    }
    window.dispatchEvent(new CustomEvent("sajiva:locationChanged", { detail: saved }));
  },

  renderAll() {
    const loc = this.getLocationObj();
    document.querySelectorAll(".nav-loc-btn").forEach(btn => {
      btn.innerHTML = `<img src="assets/img/location.png" class="btn-loc-icon" alt=""><span>${loc.id}</span><span class="caret">▾</span>`;
    });
    const locInput = document.getElementById("locFilter");
    if (locInput) locInput.value = loc.name;
    const locSub = document.getElementById("terdekatSub");
    if (locSub) locSub.textContent = `Penjual terdekat di sekitar ${loc.name}`;
  },

  toggleMenu() {
    this.openMapModal();
  },

  async _searchAddress(query) {
    const q = String(query || "").trim();
    if (!q) {
      Toast.show("Ketik nama kota, kecamatan, atau alamat untuk dicari.", "info");
      return;
    }

    const searchBtn = document.getElementById("btnSearchMap");
    if (searchBtn) searchBtn.textContent = "Mencari...";

    try {
      const url = `https://nominatim.openstreetmap.org/search?format=json&limit=1&countrycodes=id&addressdetails=1&q=${encodeURIComponent(q)}`;
      const res = await fetch(url, { headers: { "Accept-Language": "id" } });
      const data = await res.json();

      if (!Array.isArray(data) || data.length === 0) {
        // Fallback tetap tampilkan query langsung di Google Maps Embed
        const frame = document.getElementById("gmapsPickerFrame");
        if (frame) {
          frame.src = `https://maps.google.com/maps?q=${encodeURIComponent(q)}&z=14&output=embed`;
        }
        Toast.show("Koordinat pastinya tidak ditemukan; coba tambah nama kota.", "error");
        return;
      }

      const hit = data[0];
      const addr = hit.address || {};
      const parts = String(hit.display_name || q).split(",").map(s => s.trim()).filter(Boolean);
      const area = addr.suburb || addr.village || addr.neighbourhood || addr.city_district || addr.town || addr.city || parts[0] || q;
      const city = addr.city || addr.county || addr.state || "";
      const fullLabel = city && area !== city ? `${area}, ${city}` : (parts.slice(0, 2).join(", ") || area);

      this._setPendingLocation({
        id: area.length > 18 ? area.slice(0, 18) : area,
        name: fullLabel,
        lat: parseFloat(hit.lat),
        lng: parseFloat(hit.lon)
      });
    } catch {
      Toast.show("Gagal mencari alamat. Periksa koneksi internet Anda.", "error");
    } finally {
      if (searchBtn) searchBtn.textContent = "Cari";
    }
  },

  async _reverseGeocode(lat, lng) {
    try {
      const url = `https://nominatim.openstreetmap.org/reverse?format=json&lat=${lat}&lon=${lng}&zoom=14`;
      const res = await fetch(url, { headers: { "Accept-Language": "id" } });
      const data = await res.json();
      const addr = data?.address || {};
      const area = addr.suburb || addr.village || addr.town || addr.city_district || addr.city || addr.county || "Lokasi GPS";
      const city = addr.city || addr.county || addr.state || "";
      const fullName = city && area !== city ? `${area}, ${city}` : area;
      this._setPendingLocation({
        id: area.length > 18 ? area.slice(0, 18) : area,
        name: fullName,
        lat,
        lng
      });
    } catch {
      // Tetap gunakan koordinat jika reverse geocode gagal
    }
  },

  _ensureModalDom() {
    let modal = document.getElementById("sajivaLocationModal");
    if (modal) return modal;

    modal = document.createElement("div");
    modal.id = "sajivaLocationModal";
    modal.className = "modal-overlay";

    modal.innerHTML = `
      <div class="modal-box map-modal-box">
        <div class="modal-head">
          <div>
            <h3 style="font-size:17px; font-weight:800;">Pilih Lokasi di Google Maps</h3>
            <p style="font-size:12px; color:var(--color-text-muted); margin-top:2px;">Cari alamat atau kota mana saja, atau gunakan GPS untuk menghitung jarak toko terdekat</p>
          </div>
          <button type="button" class="modal-close" id="closeLocModalBtn" aria-label="Tutup">✕</button>
        </div>

        <form class="map-search-bar" id="mapSearchForm">
          <div class="map-search-input-wrap">
            <img src="assets/img/search.png" class="icon-inline-sm" alt="">
            <input type="text" id="mapSearchInput" placeholder="Cari kota, kecamatan, kampus, atau jalan...">
          </div>
          <button type="submit" class="btn-primary" id="btnSearchMap">Cari</button>
          <button type="button" class="btn-gps" id="btnUseGps" title="Gunakan Lokasi GPS Saya">
            <img src="assets/img/location.png" class="btn-loc-icon" alt="">
            <span>GPS</span>
          </button>
        </form>

        <div id="sajivaLocMap" class="loc-map-canvas">
          <iframe id="gmapsPickerFrame" title="Google Maps Lokasi" class="gmaps-embed-frame" loading="lazy" referrerpolicy="no-referrer-when-downgrade" allowfullscreen></iframe>
        </div>

        <div class="loc-modal-footer">
          <div class="loc-picked-info">
            <span style="font-size:11px; font-weight:700; color:var(--color-text-muted); display:block;">LOKASI TERPILIH</span>
            <strong id="locPickedLabel" style="font-size:13px;">Bandung, Jawa Barat</strong>
          </div>
          <div style="display:flex; gap:8px; align-items:center; flex-wrap:wrap;">
            <a href="#" target="_blank" rel="noopener" id="openPickerGmapsLink" class="btn-outline" style="padding:9px 12px; font-size:12px;">Buka Maps ↗</a>
            <button type="button" class="btn-primary" id="applyLocBtn">Terapkan Lokasi</button>
          </div>
        </div>
      </div>
    `;

    document.body.appendChild(modal);

    modal.addEventListener("click", e => {
      if (e.target === modal) modal.classList.remove("open");
    });
    modal.querySelector("#closeLocModalBtn").addEventListener("click", () => {
      modal.classList.remove("open");
    });

    modal.querySelector("#mapSearchForm").addEventListener("submit", e => {
      e.preventDefault();
      this._searchAddress(document.getElementById("mapSearchInput").value);
    });

    modal.querySelector("#btnUseGps").addEventListener("click", () => this._useBrowserGps());
    modal.querySelector("#applyLocBtn").addEventListener("click", () => {
      if (this._pendingLoc) {
        this.setLocation(this._pendingLoc);
      }
      modal.classList.remove("open");
    });

    return modal;
  },

  _setPendingLocation(locObj) {
    this._pendingLoc = { ...locObj };
    const labelEl = document.getElementById("locPickedLabel");
    if (labelEl) {
      labelEl.textContent = `${locObj.name} (${Number(locObj.lat).toFixed(4)}, ${Number(locObj.lng).toFixed(4)})`;
    }
    const frame = document.getElementById("gmapsPickerFrame");
    if (frame) {
      frame.src = SajivaMap.googleMapsEmbedUrl(locObj.lat, locObj.lng, 15);
    }
    const extLink = document.getElementById("openPickerGmapsLink");
    if (extLink) {
      extLink.href = SajivaMap.googleMapsUrl(locObj.lat, locObj.lng, locObj.name);
    }
  },

  _useBrowserGps() {
    if (!navigator.geolocation) {
      Toast.show("Browser tidak mendukung deteksi GPS.", "error");
      return;
    }
    const gpsBtn = document.getElementById("btnUseGps");
    const labelSpan = gpsBtn?.querySelector("span");
    if (labelSpan) labelSpan.textContent = "...";

    navigator.geolocation.getCurrentPosition(
      pos => {
        if (labelSpan) labelSpan.textContent = "GPS";
        const lat = pos.coords.latitude;
        const lng = pos.coords.longitude;
        this._setPendingLocation({
          id: "Lokasi GPS",
          name: "Lokasi Saya Saat Ini",
          lat,
          lng
        });
        this._reverseGeocode(lat, lng);
        Toast.show("Titik GPS Anda berhasil ditemukan di Google Maps!", "success", 2200);
      },
      () => {
        if (labelSpan) labelSpan.textContent = "GPS";
        Toast.show("Izin lokasi ditolak. Silakan ketik alamat di kolom pencarian.", "info");
      },
      { timeout: 6000 }
    );
  },

  openMapModal() {
    const modal = this._ensureModalDom();
    modal.classList.add("open");
    const current = this.getLocationObj();
    this._setPendingLocation(current);
  }
};

// ================= KERANJANG BELANJA (1 KERANJANG = 1 TOKO) =================
const CartUI = {
  CART_ICON: "assets/img/chart%20nothing.png",
  _pendingConflict: null,

  initNavbarButton() {
    if (document.body.classList.contains("auth-page")) return;
    const navInner = document.querySelector(".navbar-inner");
    if (!navInner) return;

    let cluster = navInner.querySelector(".nav-right-cluster");
    const navGuest = document.getElementById("nav-guest");
    const navUser = document.getElementById("nav-user");

    if (!cluster) {
      cluster = document.createElement("div");
      cluster.className = "nav-right-cluster";
      navInner.appendChild(cluster);
      if (navGuest) cluster.appendChild(navGuest);
      if (navUser) cluster.appendChild(navUser);
    }

    let btn = document.getElementById("navCartBtn");
    if (!btn) {
      btn = document.createElement("button");
      btn.type = "button";
      btn.id = "navCartBtn";
      btn.className = "nav-cart-btn";
      btn.title = "Keranjang Saya";
      btn.setAttribute("aria-label", "Buka Keranjang");
      btn.innerHTML = `<img src="${this.CART_ICON}" class="nav-cart-icon" alt="Keranjang"><span class="cart-badge" id="navCartBadge" style="display: none;"></span>`;
      btn.addEventListener("click", () => this.openModal());
      cluster.appendChild(btn);
    } else if (!btn.getAttribute("onclick")) {
      btn.addEventListener("click", () => this.openModal());
    }

    this.syncNavbarPlacement();
    this.updateBadge();
  },

  syncNavbarPlacement() {
    const btn = document.getElementById("navCartBtn");
    const navInner = document.querySelector(".navbar-inner");
    if (!btn || !navInner) return;

    const cluster = navInner.querySelector(".nav-right-cluster") || navInner;
    const navGuest = document.getElementById("nav-guest");
    const navUser = document.getElementById("nav-user");
    const navAvatar = document.getElementById("nav-avatar");
    const isLoggedIn = (typeof Auth !== "undefined" && Auth.isLoggedIn()) ||
      (navUser && navUser.style.display !== "none");

    if (isLoggedIn && navUser) {
      if (navAvatar && navAvatar.parentNode === navUser) {
        navUser.insertBefore(btn, navAvatar);
      } else {
        navUser.appendChild(btn);
      }
    } else if (navGuest && navGuest.parentNode === cluster) {
      cluster.insertBefore(btn, navGuest);
    } else {
      cluster.appendChild(btn);
    }
  },

  updateBadge() {
    const btn = document.getElementById("navCartBtn");
    if (!btn || typeof SajivaData === "undefined") return;
    const count = SajivaData.getCartCount();
    let badge = document.getElementById("navCartBadge") || btn.querySelector(".cart-badge");
    if (!badge) {
      badge = document.createElement("span");
      badge.className = "cart-badge";
      badge.id = "navCartBadge";
      btn.appendChild(badge);
    }
    if (count > 0) {
      badge.textContent = String(count);
      badge.style.display = "inline-flex";
    } else {
      badge.textContent = "";
      badge.style.display = "none";
    }
  },

  _ensureModalDom() {
    let modal = document.getElementById("sajivaCartModal");
    if (modal) return modal;

    modal = document.createElement("div");
    modal.id = "sajivaCartModal";
    modal.className = "modal-overlay";
    modal.innerHTML = `
      <div class="modal-box cart-modal-box">
        <div class="modal-head">
          <div>
            <h3 style="font-size:18px; font-weight:800;">Keranjang Saya</h3>
            <p style="font-size:12px; color:var(--color-text-muted); margin-top:2px;">Khusus satu toko per pesanan untuk pengambilan di tempat</p>
          </div>
          <button type="button" class="modal-close" id="closeCartModalBtn" aria-label="Tutup">✕</button>
        </div>
        <div id="cartModalBody"></div>
      </div>
    `;
    document.body.appendChild(modal);

    modal.addEventListener("click", e => {
      if (e.target === modal) modal.classList.remove("open");
    });
    modal.querySelector("#closeCartModalBtn").addEventListener("click", () => {
      modal.classList.remove("open");
    });
    return modal;
  },

  _ensureSwitchModalDom() {
    let modal = document.getElementById("sajivaCartSwitchModal");
    if (modal) return modal;

    modal = document.createElement("div");
    modal.id = "sajivaCartSwitchModal";
    modal.className = "modal-overlay";
    modal.innerHTML = `
      <div class="modal-box" style="max-width:420px;">
        <div class="modal-head">
          <h3 style="font-size:17px; font-weight:800;">Ganti Toko di Keranjang?</h3>
          <button type="button" class="modal-close" id="closeSwitchCartBtn" aria-label="Tutup">✕</button>
        </div>
        <p id="cartSwitchMsg" style="font-size:13px; color:var(--color-text-muted); line-height:1.55; margin-bottom:18px;"></p>
        <div class="modal-confirm-actions">
          <button type="button" class="btn-outline" id="cancelSwitchCartBtn">Pertahankan</button>
          <button type="button" class="btn-primary" id="confirmSwitchCartBtn">Ya, Ganti Toko</button>
        </div>
      </div>
    `;
    document.body.appendChild(modal);

    const closeIt = () => {
      modal.classList.remove("open");
      this._pendingConflict = null;
    };
    modal.addEventListener("click", e => { if (e.target === modal) closeIt(); });
    modal.querySelector("#closeSwitchCartBtn").addEventListener("click", closeIt);
    modal.querySelector("#cancelSwitchCartBtn").addEventListener("click", closeIt);
    modal.querySelector("#confirmSwitchCartBtn").addEventListener("click", () => {
      if (!this._pendingConflict) return;
      const { food, qty } = this._pendingConflict;
      const res = SajivaData.addToCart(food.id, qty, true);
      closeIt();
      if (res.ok) {
        this.updateBadge();
        Toast.show(`Keranjang diganti ke ${food.store} (${food.name})`, "success", 2400);
      } else {
        Toast.show(res.message, "error");
      }
    });
    return modal;
  },

  renderModalBody() {
    const body = document.getElementById("cartModalBody");
    if (!body || typeof SajivaData === "undefined") return;

    const items = SajivaData.getCartDetailed();
    const store = SajivaData.getCartStore();

    if (items.length === 0 || !store) {
      body.innerHTML = `
        <div class="cart-empty-state">
          <img src="${this.CART_ICON}" alt="Keranjang Kosong" class="cart-empty-img" loading="lazy" decoding="async">
          <h4>Keranjang Anda Masih Kosong</h4>
          <p>Pilih toko atau menu surplus favorit untuk diambil dan dibayar langsung di lokasi.</p>
          <a href="katalog.html" class="btn-primary" onclick="document.getElementById('sajivaCartModal').classList.remove('open')">Jelajahi Katalog</a>
        </div>
      `;
      return;
    }

    let totalPay = 0;
    let totalSaved = 0;

    const listHtml = items.map(({ food, qty }) => {
      const sub = food.priceSurplus * qty;
      const saved = (food.priceNormal - food.priceSurplus) * qty;
      totalPay += sub;
      totalSaved += saved;

      return `
        <div class="cart-item-row">
          <img src="${food.img}" alt="${food.name}" class="cart-item-img" loading="lazy" decoding="async">
          <div class="cart-item-info">
            <div class="cart-item-title">${food.name}</div>
            <div class="cart-item-store">Ambil: ${food.pickupTime} WIB</div>
            <div class="cart-item-price">${formatRupiah(food.priceSurplus)} <span style="font-weight:500; color:var(--color-text-muted);">/ porsi</span></div>
          </div>
          <div class="cart-item-actions">
            <div class="cart-qty-ctrl">
              <button type="button" class="qty-btn" onclick="CartUI.changeQty('${food.id}', ${qty - 1})">−</button>
              <span>${qty}</span>
              <button type="button" class="qty-btn" onclick="CartUI.changeQty('${food.id}', ${qty + 1})">+</button>
            </div>
            <button type="button" class="cart-remove-btn" onclick="CartUI.removeItem('${food.id}')">Hapus</button>
          </div>
        </div>
      `;
    }).join("");

    body.innerHTML = `
      <div class="cart-store-banner">
        <div style="min-width:0;">
          <div style="font-size:11px; font-weight:700; color:var(--color-primary);">LOKASI PENGAMBILAN</div>
          <div style="font-size:14px; font-weight:800;">${store.name}</div>
          <div style="font-size:11.5px; color:var(--color-text-muted);">${store.address}</div>
        </div>
        <a href="toko.html?id=${store.id}" class="section-link" onclick="document.getElementById('sajivaCartModal').classList.remove('open')">+ Menu Lain →</a>
      </div>
      <div class="cart-items-list">${listHtml}</div>
      <div class="cart-summary-box">
        <div class="summary-row"><span>Total Hemat</span><strong style="color:var(--color-success);">- ${formatRupiah(totalSaved)}</strong></div>
        <div class="summary-total" style="margin-top:6px; padding-top:10px;">
          <span>Total Bayar di Tempat</span>
          <span style="color:var(--color-primary);">${formatRupiah(totalPay)}</span>
        </div>
        <button type="button" class="btn-primary btn-full" style="margin-top:14px;" onclick="CartUI.proceedCheckout()">
          Checkout · ${SajivaData.getCartCount()} Porsi
        </button>
      </div>
    `;
  },

  addItem(foodId, qty = 1) {
    const res = SajivaData.addToCart(foodId, qty, false);
    if (res.conflict) {
      this._pendingConflict = { food: res.food, qty: res.qty };
      const modal = this._ensureSwitchModalDom();
      document.getElementById("cartSwitchMsg").innerHTML =
        `Keranjang Anda saat ini berisi pesanan dari <strong>${res.currentStoreName}</strong>. Karena pembayaran dan pengambilan dilakukan langsung di masing-masing toko, ingin mengganti isi keranjang dengan menu dari <strong>${res.newStoreName}</strong>?`;
      modal.classList.add("open");
      return;
    }
    if (!res.ok) {
      Toast.show(res.message, "error");
      return;
    }
    this.updateBadge();
    Toast.show(`${res.food.name} (${res.food.store}) masuk keranjang!`, "success", 2400);
  },

  changeQty(foodId, nextQty) {
    const res = SajivaData.updateCartQty(foodId, nextQty);
    if (!res.ok) {
      Toast.show(res.message, "error");
    }
    this.updateBadge();
    this.renderModalBody();
  },

  removeItem(foodId) {
    SajivaData.removeFromCart(foodId);
    this.updateBadge();
    this.renderModalBody();
    Toast.show("Menu dihapus dari keranjang.", "info", 2000);
  },

  proceedCheckout() {
    if (typeof Auth !== "undefined" && !Auth.isLoggedIn()) {
      Toast.show("Silakan masuk terlebih dahulu untuk melanjutkan checkout.", "info");
      setTimeout(() => window.location.href = "login.html", 850);
      return;
    }
    window.location.href = "checkout.html?from=cart";
  },

  openModal() {
    const modal = this._ensureModalDom();
    this.renderModalBody();
    modal.classList.add("open");
  }
};

const MobileNav = {
  render() {
    if (document.body.classList.contains("auth-page")) return;
    if (document.getElementById("mobileBottomNav")) return;

    const path = window.location.pathname.toLowerCase();
    const isIndex = path.endsWith("/") || path.endsWith("index.html");
    const isCatalog = path.includes("katalog.html") || path.includes("detail.html") || path.includes("checkout.html");
    const isOrders = path.includes("pesanan.html");
    const isProfile = path.includes("profil.html");

    const nav = document.createElement("nav");
    nav.id = "mobileBottomNav";
    nav.className = "mobile-bottom-nav";
    nav.setAttribute("aria-label", "Navigasi Mobile");

    nav.innerHTML = `
      <a href="index.html" class="mbn-item ${isIndex ? "active" : ""}">
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M3 10.5 12 3l9 7.5"/><path d="M5 9.5V20h14V9.5"/></svg>
        <span>Beranda</span>
      </a>
      <a href="katalog.html" class="mbn-item ${isCatalog ? "active" : ""}">
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><rect x="3" y="3" width="7" height="7" rx="1.5"/><rect x="14" y="3" width="7" height="7" rx="1.5"/><rect x="3" y="14" width="7" height="7" rx="1.5"/><rect x="14" y="14" width="7" height="7" rx="1.5"/></svg>
        <span>Katalog</span>
      </a>
      <a href="pesanan.html" class="mbn-item ${isOrders ? "active" : ""}">
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M9 5H7a2 2 0 0 0-2 2v12a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2V7a2 2 0 0 0-2-2h-2"/><rect x="9" y="3" width="6" height="4" rx="1"/><path d="M9 12h6M9 16h4"/></svg>
        <span>Pesanan</span>
      </a>
      <a href="profil.html" class="mbn-item ${isProfile ? "active" : ""}">
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="8" r="4"/><path d="M4 20c1.5-4 5-6 8-6s6.5 2 8 6"/></svg>
        <span>Profil</span>
      </a>
      <a href="seller/index.html" id="mbnSellerLink" class="mbn-item" style="display:none; color:var(--color-primary);">
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M4 9l1.5-4.2h13L20 9"/><path d="M5.5 11.2V19h13v-7.8"/><path d="M10 19v-4.5h4V19"/></svg>
        <span>Toko</span>
      </a>
    `;

    document.body.appendChild(nav);
  }
};

window.addEventListener("sajiva:cartChanged", () => CartUI.updateBadge());

// ================= KONFIRMASI LOGOUT MODAL =================
const AuthConfirmUI = {
  openLogoutModal() {
    let modal = document.getElementById("sajivaLogoutModal");
    if (!modal) {
      modal = document.createElement("div");
      modal.id = "sajivaLogoutModal";
      modal.className = "modal-overlay";
      modal.innerHTML = `
        <div class="modal-box" style="max-width:400px;">
          <div class="modal-head">
            <h3 style="font-size:17px; font-weight:800;">Keluar dari Akun?</h3>
            <button type="button" class="modal-close" id="closeLogoutModalBtn" aria-label="Tutup">✕</button>
          </div>
          <p style="font-size:13px; color:var(--color-text-muted); line-height:1.55; margin-bottom:20px;">
            Yakin ingin keluar dari akun SAJIVA? Anda perlu masuk kembali untuk melihat riwayat pesanan atau profil.
          </p>
          <div class="modal-confirm-actions">
            <button type="button" class="btn-outline" id="cancelLogoutBtn">Batal</button>
            <button type="button" class="btn-danger" id="confirmLogoutBtn">Ya, Keluar</button>
          </div>
        </div>
      `;
      document.body.appendChild(modal);

      const closeIt = () => modal.classList.remove("open");
      modal.addEventListener("click", e => { if (e.target === modal) closeIt(); });
      modal.querySelector("#closeLogoutModalBtn").addEventListener("click", closeIt);
      modal.querySelector("#cancelLogoutBtn").addEventListener("click", closeIt);
      modal.querySelector("#confirmLogoutBtn").addEventListener("click", () => {
        closeIt();
        if (typeof Auth !== "undefined" && Auth.performLogout) {
          Auth.performLogout();
        }
      });
    }
    modal.classList.add("open");
  }
};

// ================= CUSTOM DROPDOWN FILTER SAJIVA =================
const SajivaDropdown = {
  enhance(selectEl) {
    if (!selectEl || selectEl.dataset.sajivaEnhanced === "1") return;
    selectEl.dataset.sajivaEnhanced = "1";

    const wrapper = document.createElement("div");
    wrapper.className = "sajiva-dropdown";

    const trigger = document.createElement("button");
    trigger.type = "button";
    trigger.className = "sajiva-dropdown-trigger";
    trigger.setAttribute("aria-haspopup", "listbox");
    trigger.setAttribute("aria-expanded", "false");

    const labelSpan = document.createElement("span");
    labelSpan.className = "sajiva-dropdown-label";

    const chevron = document.createElement("span");
    chevron.className = "sajiva-dropdown-arrow";
    chevron.innerHTML = `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="m6 9 6 6 6-6"/></svg>`;

    trigger.appendChild(labelSpan);
    trigger.appendChild(chevron);

    const menu = document.createElement("div");
    menu.className = "sajiva-dropdown-menu";
    menu.setAttribute("role", "listbox");

    selectEl.parentNode.insertBefore(wrapper, selectEl);
    wrapper.appendChild(selectEl);
    wrapper.appendChild(trigger);
    wrapper.appendChild(menu);
    selectEl.classList.add("sajiva-native-select-hidden");

    const syncOptions = () => {
      const opts = Array.from(selectEl.options);
      const activeOpt = opts[selectEl.selectedIndex] || opts[0];
      labelSpan.textContent = activeOpt ? activeOpt.textContent : "";

      menu.innerHTML = opts.map((opt, idx) => {
        const isSelected = idx === selectEl.selectedIndex;
        return `
          <button type="button" class="sajiva-dropdown-opt ${isSelected ? "selected" : ""}" data-val="${opt.value}" role="option" aria-selected="${isSelected}">
            <span>${opt.textContent}</span>
            ${isSelected ? '<span class="sajiva-dropdown-check">✓</span>' : ''}
          </button>
        `;
      }).join("");

      menu.querySelectorAll(".sajiva-dropdown-opt").forEach(btn => {
        btn.addEventListener("click", () => {
          selectEl.value = btn.dataset.val;
          selectEl.dispatchEvent(new Event("change", { bubbles: true }));
          wrapper.classList.remove("open");
          trigger.setAttribute("aria-expanded", "false");
          syncOptions();
        });
      });
    };

    syncOptions();

    trigger.addEventListener("click", e => {
      e.stopPropagation();
      const willOpen = !wrapper.classList.contains("open");
      document.querySelectorAll(".sajiva-dropdown.open").forEach(d => {
        d.classList.remove("open");
        d.querySelector(".sajiva-dropdown-trigger")?.setAttribute("aria-expanded", "false");
      });
      if (willOpen) {
        wrapper.classList.add("open");
        trigger.setAttribute("aria-expanded", "true");
      }
    });

    selectEl.addEventListener("change", syncOptions);

    document.addEventListener("click", e => {
      if (!wrapper.contains(e.target)) {
        wrapper.classList.remove("open");
        trigger.setAttribute("aria-expanded", "false");
      }
    });
  },

  enhanceAll() {
    document.querySelectorAll("select.sort-select, select.sajiva-select").forEach(el => this.enhance(el));
  }
};

function injectSellerNavLink(passedUser) {
  try {
    let user = passedUser || (typeof Auth !== "undefined" && Auth.getUser ? Auth.getUser() : null);
    if (!user) {
      const loggedIn = localStorage.getItem("sajiva_logged_in") === "true";
      const raw = localStorage.getItem("sajiva_user");
      user = loggedIn && raw ? JSON.parse(raw) : null;
    }
    const isLoggedIn = typeof Auth !== "undefined" && Auth.isLoggedIn
      ? Auth.isLoggedIn()
      : localStorage.getItem("sajiva_logged_in") === "true";
    const isSeller = Boolean(isLoggedIn && user && (user.role === "seller" || user.role === "admin"));

    document.querySelectorAll(".js-seller-portal-link").forEach(el => {
      el.setAttribute("href", isSeller ? "seller/index.html" : "login.html?role=seller");
      el.textContent = isSeller ? "Dashboard Seller" : "Portal Mitra Penjual";
    });

    const mbnNav = document.getElementById("mobileBottomNav");
    const mbnSeller = document.getElementById("mbnSellerLink");
    if (mbnNav) {
      mbnNav.classList.toggle("has-seller", isSeller);
    }
    if (mbnSeller) {
      mbnSeller.style.display = isSeller ? "flex" : "none";
    }

    const navUser = document.getElementById("nav-user");
    if (!navUser) return;
    const existing = navUser.querySelector(".nav-seller-link");

    if (!isSeller) {
      if (existing) existing.remove();
      return;
    }
    if (existing) return;

    const link = document.createElement("a");
    link.href = "seller/index.html";
    link.className = "nav-link nav-seller-link";
    link.textContent = "Dashboard Seller";
    link.style.color = "var(--color-primary)";
    link.style.fontWeight = "700";

    const cartBtn = navUser.querySelector("#navCartBtn");
    const avatar = navUser.querySelector("#nav-avatar");
    const anchor = cartBtn || avatar;
    if (anchor) {
      navUser.insertBefore(link, anchor);
    } else {
      navUser.appendChild(link);
    }
  } catch (e) {}
}

window.syncSellerEntryPoints = injectSellerNavLink;

document.addEventListener("DOMContentLoaded", () => {
  LocationPicker.renderAll();
  CartUI.initNavbarButton();
  MobileNav.render();
  SajivaDropdown.enhanceAll();
  injectSellerNavLink();
  requestAnimationFrame(() => {
    requestAnimationFrame(() => {
      document.documentElement.classList.remove("sajiva-preload");
    });
  });
});
