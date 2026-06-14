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

async function apiRequest(route, params = {}, options = {}, auth = false) {
  const url = new URL(BASE_URL);
  url.searchParams.set("route", route);
  for (const [k, v] of Object.entries(params))
    if (v !== undefined && v !== null && v !== "")
      url.searchParams.set(k, String(v));
  const headers = { "Content-Type": "application/json" };
  if (auth) {
    if (!API_KEY || !SECRET_KEY)
      throw new Error("API credentials missing for authenticated request");
    headers["X-API-Key"] = API_KEY;
    headers["X-Secret-Key"] = SECRET_KEY;
  }
  const resp = await fetch(url.toString(), { ...options, headers });
  const json = await resp.json().catch(() => ({}));
  if (!resp.ok)
    throw new Error(
      `[${resp.status}] ${json.error?.message || json.message || resp.statusText}`,
    );
  return json;
}

async function listProductsAll(limitPerPage = 100) {
  const all = [];
  let page = 1;
  while (true) {
    const res = await apiRequest(
      "products",
      { page, limit: limitPerPage },
      {},
      false,
    );
    const items = res.data ?? [];
    all.push(...items);
    const total = res.pagination?.total ?? items.length;
    const pages = Math.ceil(total / limitPerPage) || 1;
    if (page >= pages || items.length === 0) break;
    page++;
  }
  return all;
}

async function listPaymentMethods() {
  // attempt authenticated call; API may not expose this route publicly
  return apiRequest("payment_methods", {}, {}, true);
}

function printProductIds(products) {
  console.log("Products and variants:");
  for (const p of products) {
    console.log(`- ${p.id}  ${p.name ?? ""}`);
    if (Array.isArray(p.variants) && p.variants.length) {
      for (const v of p.variants) {
        console.log(`    - variant: ${v.id}  ${v.name ?? ""}`);
      }
    }
  }
}

async function main() {
  try {
    console.log("Fetching products...");
    const products = await listProductsAll(100);
    console.log(`Found ${products.length} products`);
    printProductIds(products);

    console.log("\nAttempting to fetch payment methods (requires API key)...");
    try {
      const pm = await listPaymentMethods();
      console.log("Payment methods:");
      console.log(JSON.stringify(pm, null, 2));
    } catch (e) {
      console.warn("Could not fetch payment methods:", e.message);
    }
  } catch (e) {
    console.error("Error:", e.message);
  }
}

main();
