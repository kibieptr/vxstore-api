import { readFileSync } from "fs";
import { resolve } from "path";

try {
  const lines = readFileSync(resolve(process.cwd(), ".env"), "utf8").split(
    "\n",
  );
  for (const line of lines) {
    const trimmed = line.trim();
    if (!trimmed || trimmed.startsWith("#")) continue;
    const idx = trimmed.indexOf("=");
    if (idx === -1) continue;
    const key = trimmed.slice(0, idx).trim();
    const val = trimmed.slice(idx + 1).trim();
    if (key && !(key in process.env)) process.env[key] = val;
  }
} catch {}

const API_KEY = process.env.VIREXA_API_KEY;
const SECRET_KEY = process.env.VIREXA_SECRET_KEY;
const BASE_URL =
  process.env.VIREXA_BASE_URL ??
  "https://store.virexaseeks.my.id/api/marketplace";

if (!API_KEY || !SECRET_KEY) {
  console.error("❌  Env vars tidak ditemukan!");
  console.error("    Set VIREXA_API_KEY dan VIREXA_SECRET_KEY di file .env");
  process.exit(1);
}

async function apiRequest(route, params = {}, options = {}, auth = true) {
  const url = new URL(BASE_URL);
  url.searchParams.set("route", route);

  for (const [key, value] of Object.entries(params)) {
    if (value !== undefined && value !== null && value !== "") {
      url.searchParams.set(key, value);
    }
  }

  const headers = { "Content-Type": "application/json" };
  if (auth) {
    headers["X-API-Key"] = API_KEY;
    headers["X-Secret-Key"] = SECRET_KEY;
  }

  const response = await fetch(url.toString(), { ...options, headers });

  if (!response.ok) {
    const err = await response.json().catch(() => ({}));
    throw new Error(
      `[${response.status}] ${err.message || response.statusText}`,
    );
  }

  return response.json();
}

async function getProducts(filters = {}) {
  return apiRequest("products", filters, {}, false);
}

async function getProduct(id) {
  if (!id) throw new Error("product id is required");
  return apiRequest("products", { id });
}

async function getAllProducts(filters = {}, maxPages = 10) {
  const allProducts = [];
  let page = 1;

  while (page <= maxPages) {
    const result = await getProducts({ ...filters, page, limit: 50 });
    const products = result.data ?? [];
    allProducts.push(...products);

    const totalPages = Math.ceil((result.pagination?.total ?? 0) / 50);
    console.log(
      `  → Halaman ${page}/${totalPages} | Diambil: ${products.length} produk`,
    );

    if (page >= totalPages || products.length === 0) break;
    page++;
  }

  return allProducts;
}

async function getMe() {
  return apiRequest("me");
}

function formatPrice(price) {
  return new Intl.NumberFormat("id-ID", {
    style: "currency",
    currency: "IDR",
    minimumFractionDigits: 0,
  }).format(price);
}

function printTable(products) {
  if (!products.length) {
    console.log("  (tidak ada produk)");
    return;
  }

  const rows = products.map((p, i) => ({
    No: i + 1,
    ID: p.id.slice(0, 8) + "…",
    Nama: p.name.slice(0, 30).padEnd(30),
    Kategori: (() => {
      const category = p.category;
      if (Array.isArray(category)) {
        return category
          .map((item) => item?.name || String(item))
          .join(", ")
          .slice(0, 15)
          .padEnd(15);
      }
      if (category && typeof category === "object") {
        return (category.name || JSON.stringify(category))
          .slice(0, 15)
          .padEnd(15);
      }
      return String(category ?? "-")
        .slice(0, 15)
        .padEnd(15);
    })(),
    Harga: formatPrice(p.price).padStart(14),
    Stok: String(p.stock).padStart(5),
    Varian: p.variants?.length ?? 0,
  }));

  const header = ["No", "ID", "Nama", "Kategori", "Harga", "Stok", "Varian"];
  const widths = header.map((h) =>
    Math.max(h.length, ...rows.map((r) => String(r[h]).length)),
  );

  const line = widths.map((w) => "─".repeat(w + 2)).join("┼");
  const fmt = (row) =>
    header.map((h, i) => ` ${String(row[h]).padEnd(widths[i])} `).join("│");

  console.log("┌" + line.replace(/\┼/g, "┬") + "┐");
  console.log("│" + fmt(Object.fromEntries(header.map((h) => [h, h]))) + "│");
  console.log("├" + line + "┤");
  rows.forEach((r) => console.log("│" + fmt(r) + "│"));
  console.log("└" + line.replace(/\┼/g, "┴") + "┘");
}

async function main() {
  console.log("╔══════════════════════════════════════════╗");
  console.log("║        Virexa Store — API Client         ║");
  console.log("╚══════════════════════════════════════════╝\n");
  console.log();

  try {
    console.log("Produk (halaman 1, limit 10)");
    console.log("─".repeat(44));
    const result = await getProducts({ page: 1, limit: 10 });
    const total = result.pagination?.total ?? 0;
    const currentPage = result.pagination?.page ?? 1;
    console.log(`  Total produk: ${total} | Halaman: ${currentPage}\n`);
    printTable(result.data ?? []);
  } catch (e) {
    console.error("  ✗ Gagal mengambil produk:", e.message);
  }

  console.log();

  try {
    const categoryArg = process.argv[2];
    const filters = { limit: 5 };
    let filterLabel = "Filter kategori: semua produk";

    if (categoryArg) {
      if (/^\d+$/.test(categoryArg)) {
        filters.category = categoryArg;
        filterLabel = `Filter kategori ID: "${categoryArg}"`;
      } else {
        filters.search = categoryArg;
        filterLabel = `Cari produk: "${categoryArg}"`;
      }
    }

    console.log(filterLabel);
    console.log("─".repeat(44));
    const result = await getProducts(filters);
    const totalFiltered = result.pagination?.total ?? 0;
    console.log(`  Ditemukan: ${totalFiltered} produk\n`);
    printTable(result.data ?? []);
  } catch (e) {
    console.error("  ✗ Gagal filter produk:", e.message);
  }

  console.log();

  try {
    console.log("Auto-paginate Ambil Semua Produk");
    console.log("─".repeat(44));
    const all = await getAllProducts({}, 3);
    console.log(`\n  ✅  Total berhasil diambil: ${all.length} produk`);
  } catch (e) {
    console.error("  ✗ Gagal auto-paginate:", e.message);
  }

  console.log("\n✔  Selesai.");
}

main().catch((err) => {
  console.error("\n❌  Fatal error:", err.message);
  process.exit(1);
});
