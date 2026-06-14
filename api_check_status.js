import { readFileSync } from "fs";
import { resolve } from "path";

// Load .env like other scripts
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
  console.error("Env vars VIREXA_API_KEY and VIREXA_SECRET_KEY are required");
  process.exit(1);
}

async function apiRequest(route, params = {}, options = {}, auth = true) {
  const url = new URL(BASE_URL);
  url.searchParams.set("route", route);
  for (const [k, v] of Object.entries(params))
    if (v !== undefined && v !== null && v !== "")
      url.searchParams.set(k, String(v));
  const headers = { "Content-Type": "application/json" };
  if (auth) {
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

export async function checkOrderStatus(orderId) {
  if (!orderId) throw new Error("orderId is required");
  const res = await apiRequest("orders", { id: orderId });
  return res;
}

export async function checkStock(productId, variantId) {
  if (!productId) throw new Error("productId is required");
  const params = { id: productId };
  if (variantId) params.variant_id = variantId;
  return apiRequest("stock", params);
}

export async function verifyPayment(orderId, paymentProofUrl) {
  if (!orderId) throw new Error("orderId is required");
  return apiRequest(
    "orders/verify",
    {},
    {
      method: "POST",
      body: JSON.stringify({
        order_id: orderId,
        payment_proof_url: paymentProofUrl,
      }),
    },
  );
}
