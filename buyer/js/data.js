// SAJIVA Data Layer — Terhubung ke Supabase (`categories`, `vendors`, `products`) + Fallback Data Lokal
// Transaksi sementara (`orders`, `reviews`, `cart`) masih di localStorage hingga tabel dibuat di Supabase.

const SAJIVA_CATEGORIES = [
  { id: "Semua", slug: "semua", name: "Semua" },
  { id: "Makanan Berat", slug: "makanan-berat", name: "Makanan Berat" },
  { id: "Roti & Kue", slug: "roti-kue", name: "Roti & Kue" },
  { id: "Minuman", slug: "minuman", name: "Minuman" },
  { id: "Camilan", slug: "camilan", name: "Camilan" },
  { id: "Paket Hemat", slug: "paket-hemat", name: "Paket Hemat" },
  { id: "Dessert", slug: "dessert", name: "Dessert" },
  { id: "Kantin Kampus", slug: "kantin-kampus", name: "Kantin Kampus" }
];

const SAJIVA_CATEGORY_ICON_CATALOG = [
  {
    key: "semua",
    keywords: [
      { word: "semua", weight: 100 },
      { word: "all", weight: 80 }
    ],
    paths: '<path d="M7 4v6.5a2.5 2.5 0 0 0 2.5 2.5V20"/><path d="M4.5 4v4.5"/><path d="M9.5 4v4.5"/><path d="M7 4v4.5"/><path d="M16 4v16"/><path d="M16 4c2.2 0 3.5 2 3.5 4.8S18.2 13.5 16 13.5"/>'
  },
  {
    key: "nasi-berat",
    keywords: [
      { word: "makanan berat", weight: 20 },
      { word: "nasi", weight: 16 },
      { word: "berat", weight: 14 },
      { word: "utama", weight: 14 },
      { word: "lauk", weight: 12 },
      { word: "warteg", weight: 12 },
      { word: "rice", weight: 12 },
      { word: "meal", weight: 10 },
      { word: "makanan", weight: 4 }
    ],
    paths: '<path d="M4 13h16a8 8 0 0 1-16 0Z"/><path d="M8.5 20h7"/><path d="M8.5 9c0-1.1.9-1.6.9-2.8"/><path d="M12 9c0-1.1.9-1.6.9-2.8"/><path d="M15.5 9c0-1.1.9-1.6.9-2.8"/>'
  },
  {
    key: "roti-bakery",
    keywords: [
      { word: "roti", weight: 18 },
      { word: "bakery", weight: 18 },
      { word: "pastry", weight: 16 },
      { word: "croissant", weight: 16 },
      { word: "bread", weight: 15 },
      { word: "gandum", weight: 12 },
      { word: "tawar", weight: 12 }
    ],
    paths: '<path d="M4.5 14.8c-.4-2.6 1.7-5.6 4.7-6.6 1.8-.6 3.8-.6 5.6 0 3 1 5.1 4 4.7 6.6-.3 1.5-1.8 2.2-3 1.4l-1.4-.9c-2 .8-4.2.8-6.2 0l-1.4.9c-1.2.8-2.7.1-3-1.4Z"/><path d="M9.5 8.4 8.6 14.6"/><path d="M14.5 8.4 15.4 14.6"/>'
  },
  {
    key: "minuman",
    keywords: [
      { word: "minuman", weight: 20 },
      { word: "minum", weight: 15 },
      { word: "kopi", weight: 15 },
      { word: "teh", weight: 14 },
      { word: "jus", weight: 14 },
      { word: "drink", weight: 14 },
      { word: "beverage", weight: 14 },
      { word: "boba", weight: 12 },
      { word: "coffee", weight: 12 }
    ],
    paths: '<path d="M7.2 9.5h9.6l-1 10.5H8.2l-1-10.5Z"/><path d="M6 9.5h12"/><path d="M8 9.5l1.1-3h5.8l1.1 3"/><path d="M12 6.5 13.4 3.5H16"/><path d="M9.5 14.8c1.6-.8 3.4.8 5 0"/>'
  },
  {
    key: "camilan-snack",
    keywords: [
      { word: "camilan", weight: 20 },
      { word: "cemilan", weight: 20 },
      { word: "snack", weight: 18 },
      { word: "gorengan", weight: 16 },
      { word: "jajanan", weight: 16 },
      { word: "dimsum", weight: 14 },
      { word: "risoles", weight: 14 },
      { word: "ringan", weight: 12 }
    ],
    paths: '<path d="M4 15.2c0-4 3.6-7.2 8-7.2s8 3.2 8 7.2c0 2.2-2.2 3.3-8 3.3S4 17.4 4 15.2Z"/><path d="M8.8 9.4l1.4 2.1"/><path d="M12 8v3.2"/><path d="M15.2 9.4l-1.4 2.1"/>'
  },
  {
    key: "sayur-buah",
    keywords: [
      { word: "sayur", weight: 18 },
      { word: "buah", weight: 18 },
      { word: "segar", weight: 15 },
      { word: "salad", weight: 15 },
      { word: "fresh", weight: 14 },
      { word: "organik", weight: 14 },
      { word: "sehat", weight: 12 },
      { word: "healthy", weight: 12 }
    ],
    paths: '<path d="M12 7.2c2.8-1.8 5.8.2 5.8 4.1 0 4.3-2.5 8-5.8 8s-5.8-3.7-5.8-8c0-3.9 3-5.9 5.8-4.1Z"/><path d="M12 7.2c0-2.1 1.2-3.3 3-3.7"/><path d="M12 7.2c-.8-1.6-2.1-2.3-3.5-2.2"/>'
  },
  {
    key: "kue-dessert",
    keywords: [
      { word: "dessert", weight: 20 },
      { word: "manis", weight: 15 },
      { word: "donat", weight: 15 },
      { word: "cake", weight: 15 },
      { word: "sweet", weight: 14 },
      { word: "puding", weight: 14 },
      { word: "kue", weight: 10 }
    ],
    paths: '<circle cx="12" cy="12" r="8"/><circle cx="12" cy="12" r="2.6"/><path d="M5.2 10.6c1.4 1.1 2.7-.5 4 .5"/><path d="M14.8 10.6c1.3-1 2.6.6 4-.4"/><path d="M8.5 7.4h.01"/><path d="M15.5 7.4h.01"/><path d="M12 6.2h.01"/>'
  },
  {
    key: "paket-hemat",
    keywords: [
      { word: "paket hemat", weight: 22 },
      { word: "paket", weight: 16 },
      { word: "hemat", weight: 16 },
      { word: "bento", weight: 14 },
      { word: "kombo", weight: 14 },
      { word: "bundle", weight: 14 },
      { word: "promo", weight: 12 }
    ],
    paths: '<rect x="3.5" y="5.5" width="17" height="13" rx="2.5"/><path d="M11.5 5.5v13"/><path d="M11.5 12h9"/><circle cx="7.5" cy="12" r="1.6"/>'
  },
  {
    key: "kantin-kampus",
    keywords: [
      { word: "kantin", weight: 20 },
      { word: "kampus", weight: 18 },
      { word: "warung", weight: 14 },
      { word: "kedai", weight: 14 },
      { word: "toko", weight: 12 },
      { word: "umkm", weight: 12 }
    ],
    paths: '<path d="M4 9l1.5-4.2h13L20 9"/><path d="M4 9a2 2 0 0 0 4 0 2 2 0 0 0 4 0 2 2 0 0 0 4 0 2 2 0 0 0 4 0"/><path d="M5.5 11.2V19h13v-7.8"/><path d="M10 19v-4.5h4V19"/>'
  },
  {
    key: "mie-kuah",
    keywords: [
      { word: "mie", weight: 16 },
      { word: "kuah", weight: 15 },
      { word: "bakso", weight: 15 },
      { word: "soto", weight: 15 },
      { word: "ramen", weight: 14 },
      { word: "sup", weight: 12 }
    ],
    paths: '<path d="M4 13h16a8 8 0 0 1-16 0Z"/><path d="M10.5 13V5l8.5-1.5"/><path d="M13.5 13V6.6l6.5-1.1"/><path d="M8.5 20h7"/>'
  },
  {
    key: "lauk-protein",
    keywords: [
      { word: "ayam", weight: 15 },
      { word: "ikan", weight: 15 },
      { word: "daging", weight: 15 },
      { word: "seafood", weight: 14 },
      { word: "sate", weight: 14 },
      { word: "bakar", weight: 12 }
    ],
    paths: '<path d="M5.5 12s3.2-4.8 8.5-4.8c3.2 0 5.6 2 6.5 4.8-.9 2.8-3.3 4.8-6.5 4.8-5.3 0-8.5-4.8-8.5-4.8Z"/><circle cx="15.5" cy="11.5" r="0.9"/><path d="M5.5 12L3.5 9.5M5.5 12l-2 2.5"/>'
  },
  {
    key: "sarapan",
    keywords: [
      { word: "sarapan", weight: 16 },
      { word: "pagi", weight: 14 },
      { word: "breakfast", weight: 14 },
      { word: "bubur", weight: 14 }
    ],
    paths: '<circle cx="10.5" cy="12" r="6"/><path d="M15.2 16.2l4.3 3.3"/><circle cx="10.5" cy="12" r="2.2"/>'
  },
  {
    key: "kopi-kafe",
    keywords: [
      { word: "kafe", weight: 15 },
      { word: "cafe", weight: 15 },
      { word: "latte", weight: 14 },
      { word: "matcha", weight: 14 }
    ],
    paths: '<path d="M5 9h10v6a5 5 0 0 1-10 0V9Z"/><path d="M15 10.5h2a2 2 0 0 1 0 4h-2"/><path d="M7.5 5.5c0-.9.7-1.4.7-2.2"/><path d="M11.5 5.5c0-.9.7-1.4.7-2.2"/><path d="M4 19h12"/>'
  },
  {
    key: "default-cloche",
    keywords: [],
    paths: '<path d="M4 16h16"/><path d="M5.5 16a6.5 6.5 0 0 1 13 0"/><path d="M12 7.2v2.3"/><path d="M10.5 7.2h3"/><path d="M4 19h16"/>'
  }
];

const SAJIVA_ICON_BY_KEY = Object.fromEntries(
  SAJIVA_CATEGORY_ICON_CATALOG.map(item => [item.key, item.paths])
);

function normalizeCategorySlug(value) {
  return String(value || "")
    .trim()
    .toLowerCase()
    .replace(/&/g, " ")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "");
}

function _rankIconCandidatesForCategory(categoryOrSlug) {
  const rawText = typeof categoryOrSlug === "object" && categoryOrSlug !== null
    ? `${categoryOrSlug.slug || ""} ${categoryOrSlug.name || ""} ${categoryOrSlug.id || ""}`
    : String(categoryOrSlug || "");
  const normalizedSpace = rawText.toLowerCase().replace(/[^a-z0-9]+/g, " ").trim();
  const normalizedSlug = normalizeCategorySlug(rawText);

  const scored = SAJIVA_CATEGORY_ICON_CATALOG.map(entry => {
    let score = 0;
    if (entry.key === normalizedSlug) score += 200;
    for (const kw of entry.keywords) {
      if (normalizedSpace.includes(kw.word) || normalizedSlug.includes(kw.word.replace(/\s+/g, "-"))) {
        score += kw.weight;
      }
    }
    return { key: entry.key, score };
  });

  return scored
    .filter(item => item.score > 0)
    .sort((a, b) => b.score - a.score);
}

function resolveCategoryIconKeys(categories) {
  const list = Array.isArray(categories) ? categories : [];
  const fallbackPool = SAJIVA_CATEGORY_ICON_CATALOG.map(e => e.key).filter(k => k !== "semua");
  const allPool = SAJIVA_CATEGORY_ICON_CATALOG.map(e => e.key);
  const usedKeys = new Set();
  const assigned = new Array(list.length);

  const rankedItems = list.map((cat, index) => {
    const candidates = _rankIconCandidatesForCategory(cat);
    const bestScore = candidates.length > 0 ? candidates[0].score : 0;
    return { index, cat, candidates, bestScore };
  });

  // Prioritaskan kategori yang paling spesifik/cocok agar ikon utamanya tidak diambil kategori lain
  const priorityOrder = [...rankedItems].sort((a, b) => b.bestScore - a.bestScore || a.index - b.index);

  for (const item of priorityOrder) {
    let chosenKey = null;
    for (const cand of item.candidates) {
      if (!usedKeys.has(cand.key)) {
        chosenKey = cand.key;
        break;
      }
    }

    if (!chosenKey) {
      const pool = normalizeCategorySlug(item.cat?.slug || item.cat?.name) === "semua" ? allPool : fallbackPool;
      for (let offset = 0; offset < pool.length; offset++) {
        const candidateKey = pool[(item.index + offset) % pool.length];
        if (!usedKeys.has(candidateKey)) {
          chosenKey = candidateKey;
          break;
        }
      }
    }

    if (!chosenKey) {
      chosenKey = "default-cloche";
    }

    usedKeys.add(chosenKey);
    assigned[item.index] = chosenKey;
  }

  return assigned;
}

function getCategoryIconSvg(categoryOrSlug, className = "cat-svg-icon", forcedKey = null) {
  let iconKey = forcedKey;
  if (!iconKey) {
    const ranked = _rankIconCandidatesForCategory(categoryOrSlug);
    iconKey = ranked.length > 0 ? ranked[0].key : "default-cloche";
  }
  const paths = SAJIVA_ICON_BY_KEY[iconKey] || SAJIVA_ICON_BY_KEY["default-cloche"];
  return `<svg class="${className}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${paths}</svg>`;
}

function optimizeImageUrl(url, width = 400) {
  const clean = String(url || "").trim();
  if (!clean) return clean;
  if (/images\.unsplash\.com/i.test(clean)) {
    try {
      const parsed = new URL(clean);
      parsed.searchParams.set("w", String(width));
      parsed.searchParams.set("q", "75");
      parsed.searchParams.set("auto", "format");
      if (!parsed.searchParams.has("fit")) parsed.searchParams.set("fit", "crop");
      return parsed.toString();
    } catch {
      const sep = clean.includes("?") ? "&" : "?";
      return `${clean}${sep}w=${width}&q=75&auto=format`;
    }
  }
  return clean;
}

const SAJIVA_DEFAULT_LOCATION = {
  id: "Bandung",
  name: "Bandung, Jawa Barat",
  lat: -6.9316,
  lng: 107.7175
};

const SAJIVA_STORES_DEFAULT = [
  {
    id: 1,
    name: "Warung Bu Sri",
    tagline: "Masakan rumahan hangat & lauk warteg harian",
    address: "Jl. Pendidikan No. 14, Cibiru, Bandung",
    lat: -6.9308, lng: 107.7168,
    hours: "08.00 - 20.00 WIB",
    pickupTime: "18.00 - 20.00",
    rating: 4.8,
    verified: true,
    coverImg: "assets/img/food-1.png"
  },
  {
    id: 2,
    name: "Bakery Melati",
    tagline: "Roti manis, croissant & roti gandum panggang hari ini",
    address: "Jl. A.H. Nasution No. 88, Bandung",
    lat: -6.9278, lng: 107.7134,
    hours: "07.00 - 21.30 WIB",
    pickupTime: "19.00 - 21.00",
    rating: 4.9,
    verified: true,
    coverImg: "assets/img/food-2.png"
  },
  {
    id: 3,
    name: "Kedai Pagi & Sore",
    tagline: "Sarapan lontong kari & jajanan pasar gurih",
    address: "Jl. Manisi No. 21, Cibiru, Bandung",
    lat: -6.9245, lng: 107.7189,
    hours: "06.30 - 19.30 WIB",
    pickupTime: "17.30 - 19.30",
    rating: 4.7,
    verified: true,
    coverImg: "assets/img/food-3.png"
  },
  {
    id: 4,
    name: "Kantin Biru UIN",
    tagline: "Menu favorit mahasiswa cepat saji & mengenyangkan",
    address: "Kawasan Kampus UIN Bandung",
    lat: -6.9324, lng: 107.7192,
    hours: "07.30 - 19.30 WIB",
    pickupTime: "17.30 - 19.30",
    rating: 4.6,
    verified: true,
    coverImg: "assets/img/food-4.png"
  },
  {
    id: 5,
    name: "Dapur Bento",
    tagline: "Paket nasi bento katsu higienis siap santap",
    address: "Jl. Raya Cipadung No. 45, Bandung",
    lat: -6.9219, lng: 107.7105,
    hours: "10.00 - 20.30 WIB",
    pickupTime: "19.00 - 20.30",
    rating: 4.9,
    verified: true,
    coverImg: "assets/img/food-5.png"
  },
  {
    id: 6,
    name: "Kopi Senja",
    tagline: "Kopi susu gula aren & minuman segar harian",
    address: "Jl. Cibiru Wetan No. 5, Bandung",
    lat: -6.9295, lng: 107.7218,
    hours: "10.00 - 20.00 WIB",
    pickupTime: "17.00 - 20.00",
    rating: 4.8,
    verified: true,
    coverImg: "assets/img/food-10.png"
  },
  {
    id: 7,
    name: "Donat Ibu",
    tagline: "Donat kentang empuk & aneka topping manis",
    address: "Jl. Alun-Alun Ujungberung No. 9, Bandung",
    lat: -6.9154, lng: 107.7029,
    hours: "09.00 - 20.00 WIB",
    pickupTime: "18.00 - 20.00",
    rating: 4.8,
    verified: true,
    coverImg: "assets/img/food-8.png"
  }
];

const SAJIVA_FOODS_DEFAULT = [
  {
    id: 1, storeId: 1, name: "Paket Nasi Ayam Bakar",
    description: "Nasi putih hangat, ayam bakar bumbu kecap, sambal terasi, dan lalapan segar.",
    category: "Makanan Berat", pickupTime: "18.00 - 20.00",
    priceNormal: 24000, priceSurplus: 12000, discount: 50, stock: 3,
    emoji: "🍗", img: "assets/img/food-1.png", section: "terdekat"
  },
  {
    id: 2, storeId: 2, name: "Box Roti Manis (Isi 4)",
    description: "Campuran 4 roti manis panggang hari ini (cokelat, keju, srikaya, dan krim susu).",
    category: "Roti & Kue", pickupTime: "19.00 - 21.00",
    priceNormal: 30000, priceSurplus: 15000, discount: 50, stock: 2,
    emoji: "🥐", img: "assets/img/food-2.png", section: "terdekat"
  },
  {
    id: 3, storeId: 3, name: "Lontong Kari Spesial",
    description: "Lontong lembut dengan kuah kari daging gurih, bawang goreng, dan kerupuk.",
    category: "Makanan Berat", pickupTime: "13.00 - 15.00",
    priceNormal: 20000, priceSurplus: 11000, discount: 45, stock: 5,
    emoji: "🍲", img: "assets/img/food-3.png", section: "terdekat"
  },
  {
    id: 4, storeId: 4, name: "Nasi Goreng Kampung",
    description: "Nasi goreng bumbu rempah dengan suwiran ayam, telur orak-arik, dan acar.",
    category: "Kantin Kampus", pickupTime: "17.30 - 19.30",
    priceNormal: 18000, priceSurplus: 10000, discount: 44, stock: 4,
    emoji: "🍛", img: "assets/img/food-4.png", section: "terdekat"
  },
  {
    id: 5, storeId: 5, name: "Bento Chicken Katsu",
    description: "Chicken katsu renyah, nasi pulen tabur wijen, salad sayur, dan saus tonkatsu.",
    category: "Paket Hemat", pickupTime: "19.00 - 20.30",
    priceNormal: 28000, priceSurplus: 14000, discount: 50, stock: 2,
    emoji: "🍱", img: "assets/img/food-5.png", section: "rekomendasi"
  },
  {
    id: 6, storeId: 2, name: "Croissant Butter (2 pcs)",
    description: "Croissant mentega renyah berlapis panggang pagi ini, masih sangat layak nikmat.",
    category: "Roti & Kue", pickupTime: "20.00 - 21.30",
    priceNormal: 32000, priceSurplus: 16000, discount: 50, stock: 6,
    emoji: "🥐", img: "assets/img/food-6.png", section: "rekomendasi"
  },
  {
    id: 7, storeId: 1, name: "Paket Warteg Komplit",
    description: "Nasi dengan pilihan 3 lauk rumahan (orek tempe, sayur tumis, dan ayam/telur).",
    category: "Makanan Berat", pickupTime: "18.30 - 20.00",
    priceNormal: 22000, priceSurplus: 12000, discount: 45, stock: 3,
    emoji: "🍛", img: "assets/img/food-7.png", section: "rekomendasi"
  },
  {
    id: 8, storeId: 7, name: "Donat Kentang Box (Isi 6)",
    description: "6 buah donat kentang empuk aneka glaze cokelat, tiramisu, dan gula halus.",
    category: "Dessert", pickupTime: "18.00 - 20.00",
    priceNormal: 25000, priceSurplus: 12500, discount: 50, stock: 4,
    emoji: "🍩", img: "assets/img/food-8.png", section: "rekomendasi"
  },
  {
    id: 9, storeId: 2, name: "Roti Tawar Gandum",
    description: "Roti tawar gandum utuh tanpa pengawet, cocok untuk sarapan sehat besok pagi.",
    category: "Roti & Kue", pickupTime: "18.30 - 20.30",
    priceNormal: 20000, priceSurplus: 12000, discount: 40, stock: 3,
    emoji: "🍞", img: "assets/img/food-9.png", section: "katalog"
  },
  {
    id: 10, storeId: 6, name: "Es Kopi Susu & Teh Lemon",
    description: "Sisa racikan harian Es Kopi Susu Gula Aren & Iced Lemon Tea kemasan cup tertutup.",
    category: "Minuman", pickupTime: "17.00 - 20.00",
    priceNormal: 20000, priceSurplus: 10000, discount: 50, stock: 5,
    emoji: "🧋", img: "assets/img/food-10.png", section: "katalog"
  },
  {
    id: 11, storeId: 3, name: "Paket Dimsum & Risoles",
    description: "Kombinasi 3 risoles mayo smoked beef hangat dan 4 dimsum ayam saus cabai.",
    category: "Camilan", pickupTime: "17.30 - 19.30",
    priceNormal: 22000, priceSurplus: 11000, discount: 50, stock: 4,
    emoji: "🥟", img: "assets/img/food-11.png", section: "katalog"
  }
];

const SAJIVA_DEFAULT_ORDERS = [
  {
    id: "#ORD-2408", storeId: 1, foodId: 1, foodName: "Paket Nasi Ayam Bakar", store: "Warung Bu Sri",
    address: "Jl. Pendidikan No. 14, Cibiru, Bandung", lat: -6.9308, lng: 107.7168,
    items: [{ foodId: 1, foodName: "Paket Nasi Ayam Bakar", qty: 2, priceSurplus: 12000, img: "assets/img/food-1.png" }],
    qty: 2, total: 24000, pickupTime: "18.00 - 20.00", ticketCode: "SJV-8492-XK",
    status: "Siap Diambil", date: "Hari ini, 16.40 WIB", emoji: "🍗", img: "assets/img/food-1.png"
  },
  {
    id: "#ORD-2409", storeId: 2, foodId: 2, foodName: "Box Roti Manis (Isi 4)", store: "Bakery Melati",
    address: "Jl. A.H. Nasution No. 88, Bandung", lat: -6.9278, lng: 107.7134,
    items: [{ foodId: 2, foodName: "Box Roti Manis (Isi 4)", qty: 1, priceSurplus: 15000, img: "assets/img/food-2.png" }],
    qty: 1, total: 15000, pickupTime: "19.00 - 21.00", ticketCode: "-",
    status: "Menunggu Konfirmasi", date: "Hari ini, 17.15 WIB", emoji: "🥐", img: "assets/img/food-2.png"
  },
  {
    id: "#ORD-2391", storeId: 5, foodId: 5, foodName: "Bento Chicken Katsu", store: "Dapur Bento",
    address: "Jl. Raya Cipadung No. 45, Bandung", lat: -6.9219, lng: 107.7105,
    items: [{ foodId: 5, foodName: "Bento Chicken Katsu", qty: 1, priceSurplus: 14000, img: "assets/img/food-5.png" }],
    qty: 1, total: 14000, pickupTime: "19.00 - 20.30", ticketCode: "SJV-3310-AB",
    status: "Selesai", date: "Kemarin, 19.10 WIB", emoji: "🍱", img: "assets/img/food-5.png"
  },
  {
    id: "#ORD-2374", storeId: 6, foodId: 10, foodName: "Es Kopi Susu & Teh Lemon", store: "Kopi Senja",
    address: "Jl. Cibiru Wetan No. 5, Bandung", lat: -6.9295, lng: 107.7218,
    items: [{ foodId: 10, foodName: "Es Kopi Susu & Teh Lemon", qty: 2, priceSurplus: 10000, img: "assets/img/food-10.png" }],
    qty: 2, total: 20000, pickupTime: "17.00 - 20.00", ticketCode: "SJV-7120-KS",
    status: "Selesai", date: "2 Des 2026", emoji: "🧋", img: "assets/img/food-10.png"
  },
  {
    id: "#ORD-2350", storeId: 7, foodId: 8, foodName: "Donat Kentang Box (Isi 6)", store: "Donat Ibu",
    address: "Jl. Alun-Alun Ujungberung No. 9, Bandung", lat: -6.9154, lng: 107.7029,
    items: [{ foodId: 8, foodName: "Donat Kentang Box (Isi 6)", qty: 1, priceSurplus: 12500, img: "assets/img/food-8.png" }],
    qty: 1, total: 12500, pickupTime: "18.00 - 20.00", ticketCode: "-",
    status: "Dibatalkan", cancelReason: "Tidak sempat mengambil sebelum batas waktu",
    date: "30 Nov 2026", emoji: "🍩", img: "assets/img/food-8.png"
  }
];

const SAJIVA_REVIEWS_DEFAULT = [
  {
    id: "rev-1", storeId: 1, store: "Warung Bu Sri", buyerName: "Nadia Putri",
    rating: 5, date: "3 Des 2026", foodName: "Paket Nasi Ayam Bakar",
    comment: "Ayam bakarnya masih hangat dan bumbunya meresap, sambalnya juga mantap. Harga setengahnya tapi kualitas tetap juara."
  },
  {
    id: "rev-2", storeId: 1, store: "Warung Bu Sri", buyerName: "Dimas Pratama",
    rating: 5, date: "1 Des 2026", foodName: "Paket Warteg Komplit",
    comment: "Porsinya mengenyangkan dan Ibu Sri ramah banget pas pengambilan. Sangat membantu anak kos!"
  },
  {
    id: "rev-3", storeId: 2, store: "Bakery Melati", buyerName: "Salsa Aulia",
    rating: 5, date: "3 Des 2026", foodName: "Box Roti Manis (Isi 4)",
    comment: "Rotinya masih empuk banget padahal diambil malam, wanginya masih fresh dan variannya beda-beda."
  },
  {
    id: "rev-4", storeId: 2, store: "Bakery Melati", buyerName: "Fajar Nugraha",
    rating: 5, date: "29 Nov 2026", foodName: "Croissant Butter (2 pcs)",
    comment: "Croissant-nya masih flaky dan wangi butter. Dikemas rapi jadi aman dibawa pulang."
  },
  {
    id: "rev-5", storeId: 3, store: "Kedai Pagi & Sore", buyerName: "Raka Ramadhan",
    rating: 5, date: "2 Des 2026", foodName: "Lontong Kari Spesial",
    comment: "Kuah karinya gurih dan dagingnya empuk. Pengambilan cepat tanpa antre lama."
  },
  {
    id: "rev-6", storeId: 3, store: "Kedai Pagi & Sore", buyerName: "Tania Wijaya",
    rating: 4, date: "28 Nov 2026", foodName: "Paket Dimsum & Risoles",
    comment: "Risoles mayonya tebal dan isiannya padat. Cocok banget buat camilan sore."
  },
  {
    id: "rev-7", storeId: 4, store: "Kantin Biru UIN", buyerName: "Hafiz Maulana",
    rating: 5, date: "2 Des 2026", foodName: "Nasi Goreng Kampung",
    comment: "Porsi mahasiswa banget, bumbu rempahnya berasa dan harganya hemat sekali."
  },
  {
    id: "rev-8", storeId: 5, store: "Dapur Bento", buyerName: "Ayu Lestari",
    rating: 5, date: "1 Des 2026", foodName: "Bento Chicken Katsu",
    comment: "Katsunya masih renyah, salad segarnya bersih dan sausnya enak. Worth it!"
  },
  {
    id: "rev-9", storeId: 6, store: "Kopi Senja", buyerName: "Bagas Prasetyo",
    rating: 5, date: "2 Des 2026", foodName: "Es Kopi Susu & Teh Lemon",
    comment: "Kopi susunya creamy dan manis gula arennya pas, cup-nya tersegel rapi."
  },
  {
    id: "rev-10", storeId: 7, store: "Donat Ibu", buyerName: "Citra Dewi",
    rating: 5, date: "30 Nov 2026", foodName: "Donat Kentang Box (Isi 6)",
    comment: "Donatnya lembut sampai besok pagi, topping cokelat dan tiramisunya melimpah."
  }
];

function computeDistanceKm(lat1, lng1, lat2, lng2) {
  const toRad = deg => (deg * Math.PI) / 180;
  const R = 6371;
  const dLat = toRad(lat2 - lat1);
  const dLng = toRad(lng2 - lng1);
  const a = Math.sin(dLat / 2) ** 2 +
    Math.cos(toRad(lat1)) * Math.cos(toRad(lat2)) * Math.sin(dLng / 2) ** 2;
  return R * 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
}

const SajivaData = {
  KEYS: {
    FOODS: "sajiva_foods",
    ORDERS: "sajiva_orders",
    LOCATION: "sajiva_location_data",
    CART: "sajiva_cart_v2",
    REVIEWS: "sajiva_reviews",
    CATEGORIES_CACHE: "sajiva_categories_cache_v1",
    CATEGORIES_CACHE_TS: "sajiva_categories_cache_ts_v1",
    SESSION_CACHE: "sajiva_swr_cache_v1"
  },

  CATEGORY_CACHE_TTL_MS: 5 * 60 * 1000,
  SESSION_CACHE_TTL_MS: 5 * 60 * 1000,

  _liveCategories: null,
  _liveStores: null,
  _liveFoods: null,
  _liveReviews: null,
  _liveOrders: null,
  _categoriesLoaded: false,
  _usingSupabaseData: false,
  _loadPromise: null,
  _swrSnapshotSig: null,

  _isUuid(val) {
    return /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(String(val || "").trim());
  },

  _readJSON(key, fallback) {
    try {
      const raw = localStorage.getItem(key);
      return raw ? JSON.parse(raw) : fallback;
    } catch {
      return fallback;
    }
  },

  _writeJSON(key, value) {
    try {
      localStorage.setItem(key, JSON.stringify(value));
    } catch {
      // Abaikan jika storage penuh/diblokir
    }
  },

  _readSessionJSON(key, fallback) {
    try {
      const raw = sessionStorage.getItem(key);
      return raw ? JSON.parse(raw) : fallback;
    } catch {
      return fallback;
    }
  },

  _writeSessionJSON(key, value) {
    try {
      sessionStorage.setItem(key, JSON.stringify(value));
    } catch {
      // Abaikan jika storage penuh/diblokir
    }
  },

  _getCachedCategories() {
    const cached = this._readJSON(this.KEYS.CATEGORIES_CACHE, null);
    if (Array.isArray(cached) && cached.length > 0 && cached.every(c => c && c.name)) {
      return cached;
    }
    return null;
  },

  _isCategoryCacheFresh() {
    const cached = this._getCachedCategories();
    if (!cached) return false;
    const ts = Number(this._readJSON(this.KEYS.CATEGORIES_CACHE_TS, 0));
    return ts > 0 && (Date.now() - ts) < this.CATEGORY_CACHE_TTL_MS;
  },

  areCategoriesReady() {
    return !!(this._liveCategories || this._getCachedCategories() || this._categoriesLoaded);
  },

  _buildSnapshotSig(cats, stores, foods, source) {
    return JSON.stringify({
      source: source || "local",
      cats: (cats || []).map(c => [c.id, c.name, c.slug]),
      stores: (stores || []).map(s => [s.id, s.name, s.coverImg, s.lat, s.lng, s.rating]),
      reviews: (this._liveReviews || []).map(r => r.id),
      foods: (foods || []).map(f => [f.id, f.stock, f.priceSurplus, f.category, f.name])
    });
  },

  hydrateFromCache() {
    const sess = this._readSessionJSON(this.KEYS.SESSION_CACHE, null);
    if (sess && Array.isArray(sess.categories) && sess.categories.length > 0) {
      this._liveCategories = sess.categories;
      this._categoriesLoaded = true;
      if (sess.source === "supabase" && Array.isArray(sess.stores) && Array.isArray(sess.foods) && sess.foods.length > 0) {
        this._liveStores = sess.stores;
        this._liveFoods = sess.foods;
        if (Array.isArray(sess.reviews)) this._liveReviews = sess.reviews;
        this._usingSupabaseData = true;
      }
      this._swrSnapshotSig = this._buildSnapshotSig(
        this._liveCategories,
        this._liveStores || SAJIVA_STORES_DEFAULT,
        this._liveFoods || SAJIVA_FOODS_DEFAULT,
        sess.source || "session-cache"
      );
      return true;
    }

    const cachedCats = this._getCachedCategories();
    if (cachedCats) {
      this._liveCategories = cachedCats;
      this._categoriesLoaded = true;
      return true;
    }
    return false;
  },

  _getSupabaseClient() {
    return typeof SajivaSupabase !== "undefined" ? SajivaSupabase.getClient() : null;
  },

  // ================= STALE-WHILE-REVALIDATE SYNC SUPABASE (`categories`, `vendors`, `products`) =================
  async loadAll(force = false) {
    if (this._loadPromise && !force) return this._loadPromise;

    this.hydrateFromCache();
    const prevCats = this._liveCategories || SAJIVA_CATEGORIES;
    const prevStores = this._liveStores || SAJIVA_STORES_DEFAULT;
    const prevFoods = this._liveFoods || SAJIVA_FOODS_DEFAULT;
    const prevSig = this._swrSnapshotSig || this._buildSnapshotSig(
      prevCats,
      prevStores,
      prevFoods,
      this._usingSupabaseData ? "supabase" : "local-fallback-empty"
    );

    this._loadPromise = (async () => {
      const sb = this._getSupabaseClient();
      if (!sb) {
        this._categoriesLoaded = true;
        this._writeSessionJSON(this.KEYS.SESSION_CACHE, {
          ts: Date.now(),
          source: "local",
          categories: this.getCategories(),
          stores: SAJIVA_STORES_DEFAULT,
          foods: SAJIVA_FOODS_DEFAULT
        });
        console.info("[SAJIVA Data] Menggunakan data dummy lokal (Supabase URL belum diisi).");
        return { source: "local", updated: false };
      }

      try {
        const [catRes, vendorRes, prodRes, revRes] = await Promise.all([
          sb.from("categories").select("id, name, slug").order("id", { ascending: true }),
          sb.from("vendors").select("id, owner_id, name, description, logo_url, phone, address, city, latitude, longitude, open_time, close_time, is_open, status"),
          sb.from("products").select("id, vendor_id, category_id, name, description, price, original_price, pickup_deadline, stock, image_url, image_urls, is_available, vendors(*), categories(*)"),
          sb.from("reviews").select("id, vendor_id, order_id, buyer_id, buyer_name, product_name, rating, comment, created_at").order("created_at", { ascending: false }).limit(200)
        ]);

        const rawCats = !catRes.error && Array.isArray(catRes.data) ? catRes.data : [];
        if (rawCats.length > 0) {
          const mappedCats = rawCats.map(c => ({
            id: c.name,
            dbId: c.id,
            slug: c.slug || normalizeCategorySlug(c.name),
            name: c.name
          }));
          if (!mappedCats.some(c => normalizeCategorySlug(c.slug) === "semua")) {
            mappedCats.unshift({ id: "Semua", slug: "semua", name: "Semua" });
          }
          this._liveCategories = mappedCats;
          this._writeJSON(this.KEYS.CATEGORIES_CACHE, mappedCats);
          this._writeJSON(this.KEYS.CATEGORIES_CACHE_TS, Date.now());
        } else if (!this._getCachedCategories()) {
          this._liveCategories = SAJIVA_CATEGORIES;
        }
        this._categoriesLoaded = true;

        if (catRes.error || vendorRes.error || prodRes.error) {
          console.warn("[SAJIVA Data] Query Supabase sebagian/gagal — fallback ke data dummy lokal.", {
            categoriesError: catRes.error?.message,
            vendorsError: vendorRes.error?.message,
            productsError: prodRes.error?.message
          });
          const nextSig = this._buildSnapshotSig(this.getCategories(), SAJIVA_STORES_DEFAULT, SAJIVA_FOODS_DEFAULT, "local-fallback");
          this._swrSnapshotSig = nextSig;
          return { source: "local-fallback", updated: nextSig !== prevSig };
        }

        const rawVendors = Array.isArray(vendorRes.data) ? vendorRes.data : [];
        const rawProducts = Array.isArray(prodRes.data) ? prodRes.data : [];

        if (rawVendors.length === 0 || rawProducts.length === 0) {
          this._usingSupabaseData = false;
          this._liveStores = null;
          this._liveFoods = null;
          const activeCats = this.getCategories();
          this._writeSessionJSON(this.KEYS.SESSION_CACHE, {
            ts: Date.now(),
            source: "local-fallback-empty",
            categories: activeCats,
            stores: SAJIVA_STORES_DEFAULT,
            foods: SAJIVA_FOODS_DEFAULT
          });
          const nextSig = this._buildSnapshotSig(activeCats, SAJIVA_STORES_DEFAULT, SAJIVA_FOODS_DEFAULT, "local-fallback-empty");
          const updated = nextSig !== prevSig;
          this._swrSnapshotSig = nextSig;
          console.info(
            `[SAJIVA Data] SWR selesai (${rawCats.length} kategori, ${rawVendors.length} vendor, ${rawProducts.length} produk). Cache sessionStorage diperbarui.`
          );
          return { source: "local-fallback-empty", updated };
        }

        const rawReviews = !revRes?.error && Array.isArray(revRes?.data) ? revRes.data : [];
        const vendorMapForRev = new Map(rawVendors.map(v => [String(v.id), v.name || "Mitra SAJIVA"]));
        this._liveReviews = rawReviews.map(r => ({
          id: r.id,
          storeId: r.vendor_id,
          store: vendorMapForRev.get(String(r.vendor_id)) || "Mitra SAJIVA",
          buyerName: r.buyer_name || "Pembeli SAJIVA",
          rating: Number(r.rating || 5),
          date: r.created_at
            ? new Date(r.created_at).toLocaleDateString("id-ID", { day: "numeric", month: "short", year: "numeric" })
            : "Baru saja",
          comment: r.comment || "",
          foodName: r.product_name || "Menu Surplus",
          isSupabase: true
        }));

        const revStatsByVendor = new Map();
        this._liveReviews.forEach(r => {
          const key = String(r.storeId);
          const cur = revStatsByVendor.get(key) || { sum: 0, count: 0 };
          cur.sum += r.rating;
          cur.count += 1;
          revStatsByVendor.set(key, cur);
        });

        this._liveStores = rawVendors.map(v => {
          const lat = v.latitude != null ? Number(v.latitude) : SAJIVA_DEFAULT_LOCATION.lat;
          const lng = v.longitude != null ? Number(v.longitude) : SAJIVA_DEFAULT_LOCATION.lng;
          const openStr = v.open_time ? String(v.open_time).slice(0, 5) : "08.00";
          const closeStr = v.close_time ? String(v.close_time).slice(0, 5) : "20.00";
          const stat = revStatsByVendor.get(String(v.id));
          const avgRating = stat && stat.count > 0 ? Number((stat.sum / stat.count).toFixed(1)) : 4.8;
          return {
            id: v.id,
            ownerId: v.owner_id,
            name: v.name || "Mitra SAJIVA",
            tagline: v.description || "Mitra makanan surplus SAJIVA",
            address: [v.address, v.city].filter(Boolean).join(", ") || "Bandung",
            phone: v.phone || "",
            lat: Number.isFinite(lat) ? lat : SAJIVA_DEFAULT_LOCATION.lat,
            lng: Number.isFinite(lng) ? lng : SAJIVA_DEFAULT_LOCATION.lng,
            hours: `${openStr} - ${closeStr} WIB`,
            pickupTime: `${openStr} - ${closeStr}`,
            isOpen: v.is_open !== false,
            status: v.status || "active",
            rating: avgRating,
            verified: true,
            coverImg: optimizeImageUrl(v.logo_url || "assets/img/food-1.png", 800)
          };
        });

        this._liveFoods = rawProducts.map((p, idx) => {
          const vendor = p.vendors || rawVendors.find(v => String(v.id) === String(p.vendor_id)) || {};
          const catObj = p.categories || rawCats.find(c => String(c.id) === String(p.category_id)) || {};
          const priceSurplus = Number(p.price || 0);
          const rawOrig = p.original_price != null ? Number(p.original_price) : 0;
          const priceNormal = rawOrig > priceSurplus ? rawOrig : (priceSurplus > 0 ? priceSurplus * 2 : 0);
          const discountPct = priceNormal > priceSurplus
            ? Math.round(((priceNormal - priceSurplus) / priceNormal) * 100)
            : 0;
          const openStr = vendor.open_time ? String(vendor.open_time).slice(0, 5) : "17.00";
          const closeStr = vendor.close_time ? String(vendor.close_time).slice(0, 5) : "20.00";
          const stockVal = p.is_available === false ? 0 : Math.max(0, parseInt(p.stock ?? 0, 10));

          return {
            id: p.id,
            storeId: p.vendor_id,
            categoryId: p.category_id,
            categorySlug: catObj.slug || normalizeCategorySlug(catObj.name || "makanan-berat"),
            name: p.name,
            description: p.description || "Menu surplus layak konsumsi.",
            category: catObj.name || "Makanan Berat",
            pickupTime: p.pickup_deadline || `${openStr} - ${closeStr}`,
            priceNormal,
            priceSurplus,
            discount: discountPct,
            stock: stockVal,
            emoji: "🍱",
            img: optimizeImageUrl((Array.isArray(p.image_urls) && p.image_urls[0]) || p.image_url || vendor.logo_url || "assets/img/food-1.png", 400),
            imgs: Array.isArray(p.image_urls) && p.image_urls.length > 0 ? p.image_urls.filter(Boolean).map(u => optimizeImageUrl(u, 800)) : [optimizeImageUrl(p.image_url || vendor.logo_url || "assets/img/food-1.png", 800)],
            section: idx < 4 ? "terdekat" : "rekomendasi"
          };
        });

        this._usingSupabaseData = true;
        const activeCats = this.getCategories();
        this._writeSessionJSON(this.KEYS.SESSION_CACHE, {
          ts: Date.now(),
          source: "supabase",
          categories: activeCats,
          stores: this._liveStores,
          foods: this._liveFoods,
          reviews: this._liveReviews
        });
        const nextSig = this._buildSnapshotSig(activeCats, this._liveStores, this._liveFoods, "supabase");
        const updated = nextSig !== prevSig;
        this._swrSnapshotSig = nextSig;
        console.info(
          `[SAJIVA Data] SWR selesai (${rawCats.length} kategori, ${this._liveStores.length} vendor, ${this._liveFoods.length} produk dari Supabase).`
        );
        return { source: "supabase", updated };
      } catch (err) {
        this._categoriesLoaded = true;
        console.warn("[SAJIVA Data] Koneksi Supabase bermasalah — fallback ke data dummy lokal:", err);
        return { source: "local-error", updated: false };
      }
    })();

    return this._loadPromise;
  },

  getCategories() {
    if (this._liveCategories) return this._liveCategories;
    const cached = this._getCachedCategories();
    if (cached) {
      this._liveCategories = cached;
      return cached;
    }
    return SAJIVA_CATEGORIES;
  },

  // ================= LOCATION =================
  getActiveLocation() {
    const saved = this._readJSON(this.KEYS.LOCATION, null);
    if (saved && typeof saved.lat === "number" && typeof saved.lng === "number") {
      return saved;
    }
    return { ...SAJIVA_DEFAULT_LOCATION };
  },

  setActiveLocation(locObj) {
    const payload = {
      id: locObj.id || "Lokasi Saya",
      name: locObj.name || "Lokasi Terpilih",
      lat: Number(locObj.lat),
      lng: Number(locObj.lng)
    };
    this._writeJSON(this.KEYS.LOCATION, payload);
    return payload;
  },

  // ================= STORES =================
  getStores() {
    const loc = this.getActiveLocation();
    const sourceStores = this._liveStores || SAJIVA_STORES_DEFAULT;
    const foods = this.getFoods();

    return sourceStores.map(store => {
      const km = computeDistanceKm(loc.lat, loc.lng, store.lat, store.lng);
      const storeFoods = foods.filter(f => String(f.storeId) === String(store.id));
      const availableMenus = storeFoods.filter(f => f.stock > 0).length;
      const totalStock = storeFoods.reduce((s, f) => s + f.stock, 0);
      const maxDiscount = storeFoods.length ? Math.max(...storeFoods.map(f => f.discount)) : 0;
      const minPrice = storeFoods.length ? Math.min(...storeFoods.map(f => f.priceSurplus)) : 0;

      return {
        ...store,
        distanceKm: km,
        distance: `${km.toFixed(1)} km`,
        menuCount: storeFoods.length,
        availableMenus,
        totalStock,
        maxDiscount,
        minPrice
      };
    });
  },

  getStoreById(storeId) {
    const key = String(storeId || "");
    return this.getStores().find(s => String(s.id) === key) || null;
  },

  // ================= FOODS =================
  initFoods() {
    if (this._liveFoods) return this._liveFoods;

    const stored = this._readJSON(this.KEYS.FOODS, null);
    if (!Array.isArray(stored) || stored.length === 0) {
      const seeded = SAJIVA_FOODS_DEFAULT.map(item => ({ ...item }));
      this._writeJSON(this.KEYS.FOODS, seeded);
      return seeded;
    }

    let changed = false;
    const defMap = new Map(SAJIVA_FOODS_DEFAULT.map(d => [String(d.id), d]));

    stored.forEach(item => {
      const def = defMap.get(String(item.id));
      if (def) {
        if (!item.storeId) { item.storeId = def.storeId; changed = true; }
        if (!item.description) { item.description = def.description; changed = true; }
        if (!item.img) { item.img = def.img; changed = true; }
      }
    });

    const existingIds = new Set(stored.map(f => String(f.id)));
    SAJIVA_FOODS_DEFAULT.forEach(def => {
      if (!existingIds.has(String(def.id))) {
        stored.push({ ...def });
        changed = true;
      }
    });

    if (changed) this._writeJSON(this.KEYS.FOODS, stored);
    return stored;
  },

  _resolveDummyCategory(food, targetCats) {
    if (!Array.isArray(targetCats) || targetCats.length === 0) return null;

    const foodText = `${food.category || ""} ${food.name || ""}`.toLowerCase();
    const normCat = val => `${val.name || ""} ${val.slug || ""}`.toLowerCase();
    const findCatByKeywords = kws => targetCats.find(c => {
      const t = normCat(c);
      return kws.some(kw => t.includes(kw));
    });

    // Aturan spesifik sarapan (misal Lontong Kari / Bubur) jika kategori Sarapan tersedia
    if (/(lontong|bubur|sarapan|pagi)/i.test(foodText)) {
      const breakfastCat = findCatByKeywords(["sarapan", "pagi", "breakfast"]);
      if (breakfastCat) return breakfastCat;
    }

    // Kecocokan persis slug/nama
    const foodSlug = normalizeCategorySlug(food.category);
    const exactMatch = targetCats.find(c =>
      normalizeCategorySlug(c.name) === foodSlug || normalizeCategorySlug(c.slug) === foodSlug
    );
    if (exactMatch) return exactMatch;

    // Pemetaan fleksibel berdasarkan kata kunci produk & kategori Supabase
    const semanticGroups = [
      { foodRe: /(roti|croissant|bakery|pastry|gandum|tawar)/i, catKws: ["roti", "bakery", "pastry", "kue"] },
      { foodRe: /(donat|dessert|manis|cake|puding|eskrim|cokelat)/i, catKws: ["dessert", "manis", "donat", "cake", "kue"] },
      { foodRe: /(dimsum|risoles|camilan|cemilan|snack|gorengan|jajanan|ringan)/i, catKws: ["jajanan", "camilan", "cemilan", "snack", "gorengan"] },
      { foodRe: /(kantin|kampus|warung|kedai)/i, catKws: ["kantin", "kampus", "warung", "kedai"] },
      { foodRe: /(kopi|teh|jus|minuman|drink|boba|lemon|susu)/i, catKws: ["minuman", "kopi", "teh", "drink"] },
      { foodRe: /(sayur|buah|salad|segar|fresh|organik)/i, catKws: ["sayur", "buah", "segar", "salad", "fresh"] },
      { foodRe: /(paket|bento|hemat|nasi|ayam|warteg|berat|lauk|katsu)/i, catKws: ["makanan berat", "berat", "paket", "nasi", "utama", "lauk"] }
    ];

    for (const grp of semanticGroups) {
      if (grp.foodRe.test(foodText)) {
        const matched = findCatByKeywords(grp.catKws);
        if (matched) return matched;
      }
    }

    return targetCats[0];
  },

  getFoods() {
    const foods = this.initFoods();
    const loc = this.getActiveLocation();
    const sourceStores = this._liveStores || SAJIVA_STORES_DEFAULT;
    const storeMap = new Map(sourceStores.map(s => [String(s.id), s]));
    const targetCats = !this._usingSupabaseData
      ? this.getCategories().filter(c => normalizeCategorySlug(c.slug || c.name) !== "semua" && c.id !== "Semua")
      : [];

    const mapped = foods.map(item => {
      const store = storeMap.get(String(item.storeId)) || sourceStores[0] || {};
      const lat = typeof store.lat === "number" ? store.lat : SAJIVA_DEFAULT_LOCATION.lat;
      const lng = typeof store.lng === "number" ? store.lng : SAJIVA_DEFAULT_LOCATION.lng;
      const km = computeDistanceKm(loc.lat, loc.lng, lat, lng);

      const resolvedCat = !this._usingSupabaseData
        ? this._resolveDummyCategory(item, targetCats)
        : null;

      return {
        ...item,
        category: resolvedCat ? resolvedCat.name : item.category,
        categoryId: resolvedCat ? (resolvedCat.dbId ?? resolvedCat.id) : (item.categoryId ?? null),
        categorySlug: resolvedCat ? resolvedCat.slug : (item.categorySlug || normalizeCategorySlug(item.category)),
        store: store.name || item.store || "Mitra SAJIVA",
        storeTagline: store.tagline || "",
        address: store.address || "Bandung",
        lat,
        lng,
        rating: store.rating || 4.8,
        distanceKm: km,
        distance: `${km.toFixed(1)} km`
      };
    });

    // Pastikan tidak ada kategori Supabase yang kosong saat mode fallback dummy
    if (!this._usingSupabaseData && targetCats.length > 0 && mapped.length >= targetCats.length) {
      targetCats.forEach((cat, idx) => {
        const hasItem = mapped.some(f => f.category === cat.name);
        if (!hasItem) {
          const catCounts = new Map();
          mapped.forEach(f => catCounts.set(f.category, (catCounts.get(f.category) || 0) + 1));
          const donor = mapped.find(f => (catCounts.get(f.category) || 0) > 1) || mapped[idx % mapped.length];
          if (donor) {
            donor.category = cat.name;
            donor.categoryId = cat.dbId ?? cat.id;
            donor.categorySlug = cat.slug;
          }
        }
      });
    }

    return mapped;
  },

  getFoodsByStore(storeId) {
    const key = String(storeId || "");
    return this.getFoods().filter(f => String(f.storeId) === key);
  },

  getFoodById(id) {
    const key = String(id || "");
    return this.getFoods().find(f => String(f.id) === key) || null;
  },

  _hasLocalNodeApi() {
    try {
      return window.location.port === "3000" || sessionStorage.getItem("sajiva_local_api") === "1";
    } catch {
      return false;
    }
  },

  reduceStock(foodId, qty) {
    const key = String(foodId || "");
    const amount = parseInt(qty, 10);
    if (!Number.isFinite(amount) || amount <= 0) {
      return { ok: false, message: "Jumlah porsi tidak valid." };
    }

    const foods = this.initFoods();
    const target = foods.find(f => String(f.id) === key);
    if (!target) return { ok: false, message: "Menu tidak ditemukan." };
    if (target.stock <= 0 || target.stock < amount) {
      return { ok: false, message: "Maaf, Stok Tidak Mencukupi." };
    }

    target.stock = Math.max(0, target.stock - amount);
    try { sessionStorage.removeItem(this.KEYS.SESSION_CACHE); } catch {}
    if (this._usingSupabaseData) {
      const sb = this._getSupabaseClient();
      if (sb) {
        sb.from("products")
          .update({ stock: target.stock, is_available: target.stock > 0 })
          .eq("id", target.id)
          .then(({ error }) => {
            if (error) console.warn("[SAJIVA Data] Catatan update stok Supabase:", error.message);
          });
      }
    } else {
      this._writeJSON(this.KEYS.FOODS, foods);
    }
    if (this._hasLocalNodeApi()) {
      try {
        fetch("/api/stock", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ foodId: target.id, stock: target.stock })
        }).catch(() => {});
      } catch {}
    }
    return { ok: true, remainingStock: target.stock, food: target };
  },

  restoreStock(foodId, qty) {
    const key = String(foodId || "");
    const amount = parseInt(qty, 10);
    if (!key || !Number.isFinite(amount) || amount <= 0) return;

    const foods = this.initFoods();
    const target = foods.find(f => String(f.id) === key);
    if (target) {
      target.stock += amount;
      try { sessionStorage.removeItem(this.KEYS.SESSION_CACHE); } catch {}
      if (this._usingSupabaseData) {
        const sb = this._getSupabaseClient();
        if (sb) {
          sb.from("products")
            .update({ stock: target.stock, is_available: true })
            .eq("id", target.id)
            .then(() => {});
        }
      } else {
        this._writeJSON(this.KEYS.FOODS, foods);
      }
      if (this._hasLocalNodeApi()) {
        try {
          fetch("/api/stock", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ foodId: target.id, stock: target.stock })
          }).catch(() => {});
        } catch {}
      }
    }
  },

  // ================= ORDERS (Supabase + localStorage fallback) =================
  initOrders() {
    if (Array.isArray(this._liveOrders)) {
      return this._liveOrders;
    }
    const stored = this._readJSON(this.KEYS.ORDERS, null);
    if (!Array.isArray(stored) || stored.length === 0) {
      const seeded = SAJIVA_DEFAULT_ORDERS.map(o => ({ ...o }));
      this._writeJSON(this.KEYS.ORDERS, seeded);
      return seeded;
    }

    const foods = this.getFoods();
    let changed = false;
    stored.forEach(o => {
      const match = foods.find(f => String(f.id) === String(o.foodId) || f.name === o.foodName || f.store === o.store);
      if (match) {
        if (!o.img) { o.img = match.img; changed = true; }
        if (!o.emoji) { o.emoji = match.emoji; changed = true; }
        if (!o.foodId) { o.foodId = match.id; changed = true; }
        if (!o.storeId) { o.storeId = match.storeId; changed = true; }
        if (!o.address) { o.address = match.address; changed = true; }
        if (typeof o.lat !== "number") { o.lat = match.lat; o.lng = match.lng; changed = true; }
      } else if (!o.img) {
        o.img = "assets/img/food-1.png";
        changed = true;
      }
    });
    if (changed) this._writeJSON(this.KEYS.ORDERS, stored);
    return stored;
  },

  getOrders() {
    return this.initOrders();
  },

  async submitOrderToSupabase(orderPayload) {
    const sb = this._getSupabaseClient();
    if (!sb || !this._isUuid(orderPayload.storeId)) {
      return { ok: false, skipped: true };
    }

    try {
      const { data: sessionRes } = await sb.auth.getSession();
      const uid = sessionRes?.session?.user?.id;
      if (!uid) {
        return { ok: false, message: "Sesi login tidak ditemukan. Silakan masuk ulang." };
      }

      const { data: insertedOrder, error: orderErr } = await sb
        .from("order")
        .insert({
          user_id: uid,
          vendor_id: orderPayload.storeId,
          order_code: orderPayload.id,
          ticket_code: orderPayload.ticketCode || "-",
          total_price: Math.round(Number(orderPayload.total || 0)),
          saved_amount: Math.round(Number(orderPayload.savedAmount || 0)),
          pickup_time: orderPayload.pickupTime || "Hari ini",
          buyer_name: orderPayload.buyerName || "Pembeli SAJIVA",
          buyer_phone: orderPayload.buyerPhone || "-",
          status: "Menunggu Konfirmasi",
          payment_status: "unpaid",
          payment_method: "cash_on_pickup",
          note: orderPayload.notes || null
        })
        .select("id, order_code, created_at")
        .single();

      if (orderErr || !insertedOrder) {
        return { ok: false, message: orderErr?.message || "Gagal menyimpan pesanan ke database." };
      }

      const itemRows = (orderPayload.items || []).map(it => ({
        order_id: insertedOrder.id,
        product_id: this._isUuid(it.foodId) ? it.foodId : null,
        product_name: it.foodName || "Menu Surplus",
        quantity: Math.max(1, parseInt(it.qty, 10) || 1),
        price_at_purchase: Math.round(Number(it.priceSurplus || 0)),
        original_price: Math.round(Number(it.priceNormal || it.priceSurplus || 0)),
        subtotal: Math.round(Number(it.priceSurplus || 0) * Math.max(1, parseInt(it.qty, 10) || 1))
      }));

      const { error: itemsErr } = await sb.from("order_items").insert(itemRows);
      if (itemsErr) {
        await sb.from("order").delete().eq("id", insertedOrder.id);
        return { ok: false, message: itemsErr.message || "Stok makanan tidak mencukupi." };
      }

      try { sessionStorage.removeItem(this.KEYS.SESSION_CACHE); } catch {}
      const foods = this.initFoods();
      (orderPayload.items || []).forEach(it => {
        const f = foods.find(x => String(x.id) === String(it.foodId));
        if (f) f.stock = Math.max(0, f.stock - (parseInt(it.qty, 10) || 1));
      });

      const savedOrder = {
        ...orderPayload,
        dbId: insertedOrder.id,
        isSupabase: true
      };
      this.createOrder(savedOrder);
      return { ok: true, dbId: insertedOrder.id, order: savedOrder };
    } catch (err) {
      return { ok: false, message: err?.message || "Kendala koneksi saat membuat pesanan." };
    }
  },

  async syncMyOrdersFromSupabase() {
    const sb = this._getSupabaseClient();
    if (!sb) return false;

    try {
      const { data: sessionRes } = await sb.auth.getSession();
      const uid = sessionRes?.session?.user?.id;
      if (!uid) return false;

      const { data: rows, error } = await sb
        .from("order")
        .select("id, created_at, user_id, vendor_id, order_code, ticket_code, total_price, saved_amount, pickup_time, buyer_name, buyer_phone, status, note, cancel_reason, vendors(id, name, address, city, latitude, longitude, open_time, close_time), order_items(id, product_id, product_name, quantity, price_at_purchase, original_price, subtotal, products(image_url))")
        .eq("user_id", uid)
        .order("created_at", { ascending: false });

      if (error || !Array.isArray(rows)) {
        return false;
      }

      const mapped = rows.map(r => {
        const v = r.vendors || {};
        const items = Array.isArray(r.order_items) ? r.order_items : [];
        const lineItems = items.map(it => ({
          foodId: it.product_id,
          foodName: it.product_name || "Menu Surplus",
          qty: Number(it.quantity || 1),
          priceSurplus: Number(it.price_at_purchase || 0),
          img: it.products?.image_url || "assets/img/food-1.png"
        }));
        const totalQty = lineItems.reduce((s, it) => s + it.qty, 0) || 1;
        const summaryName = lineItems.length > 1
          ? `${lineItems[0].foodName} (+${lineItems.length - 1} menu)`
          : (lineItems[0]?.foodName || "Pesanan SAJIVA");
        const openStr = v.open_time ? String(v.open_time).slice(0, 5) : "17.00";
        const closeStr = v.close_time ? String(v.close_time).slice(0, 5) : "20.00";

        return {
          id: r.order_code || `#ORD-${r.id}`,
          dbId: r.id,
          isSupabase: true,
          storeId: r.vendor_id,
          foodId: lineItems[0]?.foodId || null,
          foodName: summaryName,
          store: v.name || "Mitra SAJIVA",
          address: [v.address, v.city].filter(Boolean).join(", ") || "Bandung",
          lat: v.latitude != null ? Number(v.latitude) : -6.9308,
          lng: v.longitude != null ? Number(v.longitude) : 107.7168,
          items: lineItems,
          qty: totalQty,
          total: Number(r.total_price || 0),
          savedAmount: Number(r.saved_amount || 0),
          pickupTime: r.pickup_time || `${openStr} - ${closeStr}`,
          notes: r.note || "",
          ticketCode: r.ticket_code || "-",
          status: r.status || "Menunggu Konfirmasi",
          cancelReason: r.cancel_reason || "",
          date: r.created_at
            ? new Date(r.created_at).toLocaleDateString("id-ID", { day: "numeric", month: "short", year: "numeric" })
            : "Baru saja",
          emoji: "🍱",
          img: lineItems[0]?.img || "assets/img/food-1.png"
        };
      });

      if (mapped.length > 0) {
        this._liveOrders = mapped;
        this._writeJSON(this.KEYS.ORDERS, mapped);
        return true;
      }
      return false;
    } catch {
      return false;
    }
  },

  createOrder(order) {
    const orders = this.getOrders();
    orders.unshift(order);
    if (Array.isArray(this._liveOrders)) {
      this._liveOrders = orders;
    }
    this._writeJSON(this.KEYS.ORDERS, orders);
    if (this._hasLocalNodeApi()) {
      try {
        fetch("/api/orders", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(order)
        }).catch(() => {});
      } catch {}
    }
    return order;
  },

  async syncOrdersFromServer() {
    if (!this._hasLocalNodeApi()) return false;
    try {
      const res = await fetch("/api/orders", { cache: "no-store" });
      if (!res.ok) return false;
      const contentType = res.headers.get("content-type") || "";
      if (!contentType.includes("application/json")) return false;
      const payload = await res.json();
      const serverOrders = Array.isArray(payload?.orders) ? payload.orders : [];
      if (!serverOrders.length) return false;
      const localOrders = this.getOrders();
      const byId = new Map(localOrders.map(o => [String(o.id), o]));
      let changed = false;
      serverOrders.forEach(so => {
        const existing = byId.get(String(so.id));
        if (!existing) {
          localOrders.unshift(so);
          changed = true;
        } else {
          if (so.status && existing.status !== so.status) { existing.status = so.status; changed = true; }
          if (so.ticketCode && so.ticketCode !== "-" && existing.ticketCode !== so.ticketCode) { existing.ticketCode = so.ticketCode; changed = true; }
          if (so.cancelReason && existing.cancelReason !== so.cancelReason) { existing.cancelReason = so.cancelReason; changed = true; }
        }
      });
      if (changed) this._writeJSON(this.KEYS.ORDERS, localOrders);
      return changed;
    } catch {
      return false;
    }
  },

  approveOrder(orderId, ticketCode) {
    const orders = this.getOrders();
    const target = orders.find(o => o.id === orderId);
    if (!target) return null;
    target.status = "Siap Diambil";
    target.ticketCode = ticketCode;
    this._writeJSON(this.KEYS.ORDERS, orders);
    if (target.dbId) {
      const sb = this._getSupabaseClient();
      if (sb) {
        sb.from("order")
          .update({ status: "Siap Diambil", ticket_code: ticketCode })
          .eq("id", target.dbId)
          .then(() => {});
      }
    }
    if (this._hasLocalNodeApi()) {
      try {
        fetch("/api/orders", {
          method: "PATCH",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ id: orderId, ticketCode, status: "Siap Diambil" })
        }).catch(() => {});
      } catch {}
    }
    return target;
  },

  cancelOrder(orderId, reason = "") {
    const orders = this.getOrders();
    const target = orders.find(o => o.id === orderId);
    if (!target) return { ok: false, message: "Pesanan tidak ditemukan." };
    if (target.status === "Dibatalkan" || target.status === "Selesai") {
      return { ok: false, message: "Pesanan ini tidak dapat dibatalkan." };
    }
    target.status = "Dibatalkan";
    target.cancelReason = reason;
    this._writeJSON(this.KEYS.ORDERS, orders);

    if (target.dbId) {
      const sb = this._getSupabaseClient();
      if (sb) {
        sb.from("order")
          .update({ status: "Dibatalkan", cancel_reason: reason })
          .eq("id", target.dbId)
          .then(() => {
            try { sessionStorage.removeItem(this.KEYS.SESSION_CACHE); } catch {}
          });
      }
    } else if (Array.isArray(target.items) && target.items.length > 0) {
      target.items.forEach(it => this.restoreStock(it.foodId, it.qty));
    } else if (target.foodId && target.qty) {
      this.restoreStock(target.foodId, target.qty);
    }

    if (this._hasLocalNodeApi()) {
      try {
        fetch("/api/orders", {
          method: "PATCH",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ id: orderId, status: "Dibatalkan", cancelReason: reason })
        }).catch(() => {});
      } catch {}
    }
    return { ok: true, order: target };
  },

  async submitReport({ orderDbId, vendorId, category, description }) {
    const cleanDesc = String(description || "").trim();
    if (!cleanDesc) return { ok: false, message: "Deskripsi masalah wajib diisi." };

    const sb = this._getSupabaseClient();
    if (sb) {
      try {
        const { data: sessionRes } = await sb.auth.getSession();
        const uid = sessionRes?.session?.user?.id;
        if (uid) {
          const { error } = await sb.from("reports").insert({
            order_id: typeof orderDbId === "number" ? orderDbId : null,
            reporter_id: uid,
            vendor_id: this._isUuid(vendorId) ? vendorId : null,
            category: String(category || "Lainnya").trim(),
            description: cleanDesc
          });
          if (!error) return { ok: true };
          console.warn("[SAJIVA Report] Catatan insert reports:", error.message);
        }
      } catch {}
    }
    return { ok: true, local: true };
  },

  // ================= SINGLE-STORE CART (1 KERANJANG = 1 TOKO) =================
  getCartState() {
    const raw = this._readJSON(this.KEYS.CART, null);
    if (raw && typeof raw === "object" && Array.isArray(raw.items)) {
      return raw;
    }
    return { storeId: null, items: [] };
  },

  _saveCartState(state) {
    const clean = state.items.length > 0 ? state : { storeId: null, items: [] };
    this._writeJSON(this.KEYS.CART, clean);
    window.dispatchEvent(new CustomEvent("sajiva:cartChanged", { detail: clean }));
  },

  getCartStore() {
    const state = this.getCartState();
    return state.storeId != null ? this.getStoreById(state.storeId) : null;
  },

  getCartDetailed() {
    const state = this.getCartState();
    if (!state.items.length) return [];
    const foods = this.getFoods();
    const foodMap = new Map(foods.map(f => [String(f.id), f]));
    return state.items
      .map(entry => {
        const food = foodMap.get(String(entry.foodId));
        return food ? { ...entry, food } : null;
      })
      .filter(Boolean);
  },

  getCartCount() {
    return this.getCartState().items.reduce((sum, item) => sum + (parseInt(item.qty, 10) || 0), 0);
  },

  addToCart(foodId, qty = 1, forceReplaceStore = false) {
    const key = String(foodId || "");
    const addQty = Math.max(1, parseInt(qty, 10) || 1);
    const food = this.getFoodById(key);
    if (!food || food.stock <= 0) {
      return { ok: false, message: "Maaf, Stok Tidak Mencukupi." };
    }

    const state = this.getCartState();
    if (state.storeId != null && String(state.storeId) !== String(food.storeId) && state.items.length > 0 && !forceReplaceStore) {
      const currentStore = this.getStoreById(state.storeId);
      return {
        ok: false,
        conflict: true,
        currentStoreName: currentStore ? currentStore.name : "toko lain",
        newStoreName: food.store,
        food,
        qty: addQty
      };
    }

    const working = forceReplaceStore || state.storeId == null || String(state.storeId) !== String(food.storeId)
      ? { storeId: food.storeId, items: [] }
      : { storeId: state.storeId, items: [...state.items] };

    const existing = working.items.find(c => String(c.foodId) === key);
    const nextQty = (existing ? existing.qty : 0) + addQty;

    if (nextQty > food.stock) {
      return { ok: false, message: `Maaf, stok ${food.name} tersisa ${food.stock} porsi.` };
    }

    if (existing) {
      existing.qty = nextQty;
    } else {
      working.items.push({ foodId: food.id, qty: addQty });
    }
    this._saveCartState(working);
    return { ok: true, count: this.getCartCount(), itemQty: nextQty, food };
  },

  updateCartQty(foodId, nextQty) {
    const key = String(foodId || "");
    const qty = parseInt(nextQty, 10) || 0;
    const state = this.getCartState();

    if (qty <= 0) {
      state.items = state.items.filter(c => String(c.foodId) !== key);
      this._saveCartState(state);
      return { ok: true };
    }

    const food = this.getFoodById(key);
    if (!food || food.stock <= 0) {
      state.items = state.items.filter(c => String(c.foodId) !== key);
      this._saveCartState(state);
      return { ok: false, message: "Maaf, Stok Tidak Mencukupi." };
    }
    if (qty > food.stock) {
      return { ok: false, message: `Maksimal ${food.stock} porsi tersedia.` };
    }

    const target = state.items.find(c => String(c.foodId) === key);
    if (target) target.qty = qty;
    this._saveCartState(state);
    return { ok: true };
  },

  removeFromCart(foodId) {
    const key = String(foodId || "");
    const state = this.getCartState();
    state.items = state.items.filter(c => String(c.foodId) !== key);
    this._saveCartState(state);
  },

  clearCart() {
    this._saveCartState({ storeId: null, items: [] });
  },

  // ================= STORE-LEVEL REVIEWS (`reviews` Supabase + localStorage fallback) =================
  initReviews() {
    if (Array.isArray(this._liveReviews) && this._liveReviews.length > 0) {
      const local = this._readJSON(this.KEYS.REVIEWS, []);
      const seen = new Set(this._liveReviews.map(r => String(r.id)));
      const merged = [...this._liveReviews];
      (Array.isArray(local) ? local : []).forEach(r => {
        if (r && !seen.has(String(r.id)) && !r.isSupabase && String(r.storeId || "").length > 6) {
          seen.add(String(r.id));
          merged.push(r);
        }
      });
      return merged;
    }
    const stored = this._readJSON(this.KEYS.REVIEWS, null);
    if (Array.isArray(stored) && stored.length > 0) {
      return stored;
    }
    const seeded = SAJIVA_REVIEWS_DEFAULT.map(r => ({ ...r }));
    this._writeJSON(this.KEYS.REVIEWS, seeded);
    return seeded;
  },

  getReviewsByStore(storeIdOrName) {
    const all = this.initReviews();
    const rawKey = String(storeIdOrName || "").trim();
    const nameKey = rawKey.toLowerCase();

    return all.filter(r => {
      if (r.storeId != null && String(r.storeId) === rawKey) return true;
      return String(r.store || "").trim().toLowerCase() === nameKey;
    });
  },

  getStoreRatingSummary(storeIdOrName) {
    const reviews = this.getReviewsByStore(storeIdOrName);
    if (!reviews.length) {
      return { average: "4.8", count: 0, reviews: [] };
    }
    const avg = reviews.reduce((sum, r) => sum + Number(r.rating || 5), 0) / reviews.length;
    return {
      average: avg.toFixed(1),
      count: reviews.length,
      reviews
    };
  },

  async addReview({ storeId, store, orderDbId, buyerName, rating, comment, foodName }) {
    const all = this._readJSON(this.KEYS.REVIEWS, []);
    const cleanStore = String(store || "").trim();
    const sourceStores = this._liveStores || SAJIVA_STORES_DEFAULT;
    const matchedStore = sourceStores.find(
      s => String(s.id) === String(storeId) || s.name.toLowerCase() === cleanStore.toLowerCase()
    );
    const todayLabel = new Date().toLocaleDateString("id-ID", { day: "numeric", month: "short", year: "numeric" });
    const targetVendorId = matchedStore ? matchedStore.id : (storeId || 1);
    const safeRating = Math.max(1, Math.min(5, parseInt(rating, 10) || 5));
    const safeComment = String(comment || "").trim();
    const safeBuyer = String(buyerName || "Pembeli SAJIVA").trim();
    const safeFood = String(foodName || "Menu Surplus").trim();

    const newReview = {
      id: `rev-${Date.now()}`,
      storeId: targetVendorId,
      store: matchedStore ? matchedStore.name : (cleanStore || "Mitra SAJIVA"),
      buyerName: safeBuyer,
      rating: safeRating,
      date: todayLabel,
      comment: safeComment,
      foodName: safeFood
    };

    const sb = this._getSupabaseClient();
    if (sb && this._isUuid(targetVendorId)) {
      try {
        const { data: sessionRes } = await sb.auth.getSession();
        const uid = sessionRes?.session?.user?.id;
        if (uid) {
          const { data: inserted, error } = await sb
            .from("reviews")
            .insert({
              vendor_id: targetVendorId,
              order_id: typeof orderDbId === "number" ? orderDbId : null,
              buyer_id: uid,
              buyer_name: safeBuyer,
              product_name: safeFood,
              rating: safeRating,
              comment: safeComment
            })
            .select("id")
            .single();
          if (!error && inserted?.id) {
            newReview.id = inserted.id;
            newReview.isSupabase = true;
          }
        }
      } catch {}
    }

    if (Array.isArray(this._liveReviews)) {
      this._liveReviews.unshift(newReview);
    }
    const nextLocal = [newReview, ...(Array.isArray(all) ? all : [])];
    this._writeJSON(this.KEYS.REVIEWS, nextLocal);
    try { sessionStorage.removeItem(this.KEYS.SESSION_CACHE); } catch {}
    return newReview;
  }
};

SajivaData.hydrateFromCache();
const SAJIVA_FOODS = SajivaData.getFoods();

function formatRupiah(num) {
  return "Rp " + Number(num || 0).toLocaleString("id-ID");
}
