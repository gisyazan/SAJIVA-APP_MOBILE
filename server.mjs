import http from "node:http";
import fs from "node:fs";
import path from "node:path";
import net from "node:net";
import { spawn, spawnSync } from "node:child_process";
import { fileURLToPath } from "node:url";

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const PORT = Number(process.env.PORT || 3000);
const VITE_PORT = Number(process.env.VITE_PORT || 5173);
const IS_DEV = process.argv.includes("--dev");

const BUYER_DIR = path.join(__dirname, "buyer");
const SELLER_DIR = path.join(__dirname, "Seller");
const SELLER_BUYER_DIR = path.join(BUYER_DIR, "seller");
const SELLER_DIST_DIR = path.join(SELLER_DIR, "dist");
const SELLER_NODE_MODULES = path.join(SELLER_DIR, "node_modules");
const ORDERS_DB_FILE = path.join(__dirname, ".sajiva-orders.json");
const STOCK_DB_FILE = path.join(__dirname, ".sajiva-stock.json");
const STORES_DB_FILE = path.join(__dirname, ".sajiva-stores.json");

function getSellerBuildDir() {
  if (fs.existsSync(path.join(SELLER_BUYER_DIR, "index.html"))) {
    return SELLER_BUYER_DIR;
  }
  if (fs.existsSync(path.join(SELLER_DIST_DIR, "index.html"))) {
    return SELLER_DIST_DIR;
  }
  return null;
}

function readJsonFile(file, fallback) {
  try {
    if (!fs.existsSync(file)) return fallback;
    return JSON.parse(fs.readFileSync(file, "utf8"));
  } catch {
    return fallback;
  }
}

function writeJsonFile(file, data) {
  try {
    fs.writeFileSync(file, JSON.stringify(data, null, 2), "utf8");
  } catch {}
}

function readServerOrders() {
  const parsed = readJsonFile(ORDERS_DB_FILE, []);
  return Array.isArray(parsed) ? parsed : [];
}

function writeServerOrders(list) {
  writeJsonFile(ORDERS_DB_FILE, list);
}

function readJsonBody(req) {
  return new Promise((resolve) => {
    let body = "";
    req.on("data", (chunk) => {
      body += chunk;
    });
    req.on("end", () => {
      try {
        resolve(body ? JSON.parse(body) : {});
      } catch {
        resolve({});
      }
    });
  });
}

const MIME_TYPES = {
  ".html": "text/html; charset=utf-8",
  ".js": "application/javascript; charset=utf-8",
  ".mjs": "application/javascript; charset=utf-8",
  ".css": "text/css; charset=utf-8",
  ".json": "application/json; charset=utf-8",
  ".png": "image/png",
  ".jpg": "image/jpeg",
  ".jpeg": "image/jpeg",
  ".gif": "image/gif",
  ".svg": "image/svg+xml",
  ".ico": "image/x-icon",
  ".webp": "image/webp",
  ".woff2": "font/woff2",
  ".woff": "font/woff",
  ".ttf": "font/ttf",
  ".map": "application/json",
};

function getMime(filePath) {
  return MIME_TYPES[path.extname(filePath).toLowerCase()] || "application/octet-stream";
}

function sendFile(res, filePath) {
  fs.readFile(filePath, (err, data) => {
    if (err) {
      res.writeHead(404, { "Content-Type": "text/plain; charset=utf-8" });
      res.end("404 Not Found");
      return;
    }
    res.writeHead(200, { "Content-Type": getMime(filePath) });
    res.end(data);
  });
}

function safeResolve(baseDir, reqPath) {
  const clean = decodeURIComponent(reqPath.split("?")[0]).replace(/^\/+/, "");
  const resolved = path.resolve(baseDir, clean);
  if (!resolved.startsWith(baseDir)) return null;
  return resolved;
}

let viteProcess = null;
let viteExited = false;
let viteExitCode = null;

if (IS_DEV) {
  if (!fs.existsSync(SELLER_NODE_MODULES)) {
    console.log("[SAJIVA] Folder Seller/node_modules belum ada. Menjalankan npm install di Seller/...");
    const installRes = spawnSync("npm install", {
      cwd: SELLER_DIR,
      stdio: "inherit",
      shell: true,
    });
    if (installRes.status !== 0) {
      console.error("[SAJIVA] npm install di Seller/ gagal. Jalankan `npm run setup` secara manual.");
    }
  }

  viteProcess = spawn(
    `npm run dev -- --host 127.0.0.1 --port ${VITE_PORT}`,
    {
      cwd: SELLER_DIR,
      stdio: "inherit",
      shell: true,
    }
  );
  viteProcess.on("error", (err) => {
    viteExited = true;
    console.error("[SAJIVA] Gagal menjalankan Vite Seller:", err.message);
  });
  viteProcess.on("exit", (code) => {
    viteExited = true;
    viteExitCode = code;
    if (code !== 0 && code !== null) {
      console.error(`[SAJIVA] Vite Seller berhenti dengan kode ${code}.`);
    }
  });
}

function proxyHttpToVite(req, res) {
  const options = {
    hostname: "127.0.0.1",
    port: VITE_PORT,
    path: req.url,
    method: req.method,
    headers: { ...req.headers, host: `127.0.0.1:${VITE_PORT}` },
  };

  const proxyReq = http.request(options, (proxyRes) => {
    res.writeHead(proxyRes.statusCode || 200, proxyRes.headers);
    proxyRes.pipe(res, { end: true });
  });

  proxyReq.on("error", (err) => {
    res.writeHead(502, { "Content-Type": "text/html; charset=utf-8" });
    if (viteExited) {
      res.end(
        `<h3>Vite Seller Dev Server gagal berjalan (kode: ${viteExitCode ?? "error"}).</h3>` +
        `<p>Pastikan sudah menjalankan <code>npm run setup</code> di folder utama, lalu jalankan <code>npm run dev</code> lagi.</p>` +
        `<pre>${err.message}</pre>`
      );
    } else {
      res.end(
        `<!doctype html><html><head><meta charset="utf-8"><meta http-equiv="refresh" content="2"></head>` +
        `<body style="font-family:sans-serif;padding:32px;color:#1C1917;">` +
        `<h3>Vite Seller Dev Server sedang memulai...</h3>` +
        `<p>Halaman akan otomatis dimuat ulang dalam 2 detik.</p>` +
        `</body></html>`
      );
    }
  });

  req.pipe(proxyReq, { end: true });
}

const server = http.createServer(async (req, res) => {
  const urlPath = (req.url || "/").split("?")[0];

  // Shared Orders API (/api/orders) agar Buyer & Seller sinkron lintas tab
  if (urlPath === "/api/orders") {
    res.setHeader("Content-Type", "application/json; charset=utf-8");
    res.setHeader("Cache-Control", "no-store");

    if (req.method === "GET") {
      res.writeHead(200);
      res.end(JSON.stringify({ orders: readServerOrders() }));
      return;
    }

    if (req.method === "POST") {
      const order = await readJsonBody(req);
      if (!order || !order.id) {
        res.writeHead(400);
        res.end(JSON.stringify({ ok: false, error: "Invalid order payload" }));
        return;
      }
      const list = readServerOrders().filter((o) => String(o.id) !== String(order.id));
      list.unshift(order);
      writeServerOrders(list);
      res.writeHead(200);
      res.end(JSON.stringify({ ok: true, order }));
      return;
    }

    if (req.method === "PATCH") {
      const patch = await readJsonBody(req);
      const list = readServerOrders();
      let updated = false;
      const next = list.map((o) => {
        const idMatch = patch.id && String(o.id) === String(patch.id);
        const codeMatch =
          patch.ticketCode &&
          o.ticketCode &&
          String(o.ticketCode).toUpperCase() === String(patch.ticketCode).toUpperCase();
        if (idMatch || codeMatch) {
          updated = true;
          return {
            ...o,
            ...(patch.status ? { status: patch.status } : {}),
            ...(patch.ticketCode ? { ticketCode: patch.ticketCode } : {}),
            ...(patch.cancelReason ? { cancelReason: patch.cancelReason } : {}),
          };
        }
        return o;
      });
      if (updated) writeServerOrders(next);
      res.writeHead(200);
      res.end(JSON.stringify({ ok: true, updated }));
      return;
    }

    res.writeHead(405);
    res.end(JSON.stringify({ ok: false, error: "Method not allowed" }));
    return;
  }

  // Shared Stock API (/api/stock)
  if (urlPath === "/api/stock") {
    res.setHeader("Content-Type", "application/json; charset=utf-8");
    res.setHeader("Cache-Control", "no-store");
    if (req.method === "GET") {
      res.writeHead(200);
      res.end(JSON.stringify({ stock: readJsonFile(STOCK_DB_FILE, {}) }));
      return;
    }
    if (req.method === "POST") {
      const body = await readJsonBody(req);
      if (body && body.foodId != null && typeof body.stock === "number") {
        const map = readJsonFile(STOCK_DB_FILE, {});
        map[String(body.foodId)] = Math.max(0, body.stock);
        writeJsonFile(STOCK_DB_FILE, map);
        res.writeHead(200);
        res.end(JSON.stringify({ ok: true, stock: map }));
        return;
      }
      res.writeHead(400);
      res.end(JSON.stringify({ ok: false }));
      return;
    }
    res.writeHead(405);
    res.end(JSON.stringify({ ok: false }));
    return;
  }

  // Shared Store Profile API (/api/stores)
  if (urlPath === "/api/stores") {
    res.setHeader("Content-Type", "application/json; charset=utf-8");
    res.setHeader("Cache-Control", "no-store");
    if (req.method === "GET") {
      res.writeHead(200);
      res.end(JSON.stringify({ stores: readJsonFile(STORES_DB_FILE, {}) }));
      return;
    }
    if (req.method === "POST") {
      const body = await readJsonBody(req);
      if (body && body.namaToko) {
        const map = readJsonFile(STORES_DB_FILE, {});
        const key = String(body.key || body.namaToko).toLowerCase();
        map[key] = body;
        writeJsonFile(STORES_DB_FILE, map);
        res.writeHead(200);
        res.end(JSON.stringify({ ok: true }));
        return;
      }
      res.writeHead(400);
      res.end(JSON.stringify({ ok: false }));
      return;
    }
    res.writeHead(405);
    res.end(JSON.stringify({ ok: false }));
    return;
  }

  if (urlPath === "/seller") {
    res.writeHead(302, { Location: "/seller/" });
    res.end();
    return;
  }

  if (urlPath.startsWith("/seller/")) {
    if (IS_DEV) {
      proxyHttpToVite(req, res);
      return;
    }

    const sellerOutDir = getSellerBuildDir();
    if (!sellerOutDir) {
      res.writeHead(500, { "Content-Type": "text/plain; charset=utf-8" });
      res.end("Build Seller belum tersedia. Jalankan `npm run build` atau `npm run dev`.");
      return;
    }

    const subPath = urlPath.slice("/seller/".length);
    const candidate = safeResolve(sellerOutDir, subPath || "index.html");
    if (candidate && fs.existsSync(candidate) && fs.statSync(candidate).isFile()) {
      sendFile(res, candidate);
    } else {
      sendFile(res, path.join(sellerOutDir, "index.html"));
    }
    return;
  }

  const buyerPath = urlPath === "/" ? "index.html" : urlPath;
  const candidate = safeResolve(BUYER_DIR, buyerPath);
  if (candidate && fs.existsSync(candidate) && fs.statSync(candidate).isFile()) {
    sendFile(res, candidate);
    return;
  }

  if (candidate && fs.existsSync(candidate) && fs.statSync(candidate).isDirectory()) {
    const idx = path.join(candidate, "index.html");
    if (fs.existsSync(idx)) {
      sendFile(res, idx);
      return;
    }
  }

  res.writeHead(404, { "Content-Type": "text/plain; charset=utf-8" });
  res.end("404 Halaman tidak ditemukan");
});

server.on("upgrade", (req, socket, head) => {
  if (!IS_DEV || !(req.url || "").startsWith("/seller")) {
    socket.destroy();
    return;
  }
  const viteSocket = net.connect(VITE_PORT, "127.0.0.1", () => {
    const reqLine = `${req.method} ${req.url} HTTP/${req.httpVersion}\r\n`;
    const headers = Object.entries(req.headers)
      .map(([k, v]) => `${k}: ${v}`)
      .join("\r\n");
    viteSocket.write(`${reqLine}${headers}\r\n\r\n`);
    if (head && head.length) viteSocket.write(head);
    viteSocket.pipe(socket);
    socket.pipe(viteSocket);
  });
  viteSocket.on("error", () => socket.destroy());
});

function shutdown() {
  if (viteProcess && !viteProcess.killed) {
    viteProcess.kill("SIGTERM");
  }
  server.close(() => process.exit(0));
}

process.on("SIGINT", shutdown);
process.on("SIGTERM", shutdown);

server.listen(PORT, () => {
  console.log(`\n[SAJIVA Unified Server] Berjalan di http://localhost:${PORT}`);
  console.log(`  - Buyer (Marketplace) : http://localhost:${PORT}/`);
  console.log(`  - Seller (Dashboard)  : http://localhost:${PORT}/seller/`);
  console.log(
    `  - Mode                : ${IS_DEV ? "Development (Vite HMR + Buyer)" : "Production (buyer/seller + Buyer)"}\n`
  );
});
