import { readFileSync } from "fs";
import { resolve } from "path";

// load .env if present (like getproducts.js)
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
  console.error(
    "❌  Env vars not found. Set VIREXA_API_KEY and VIREXA_SECRET_KEY in .env",
  );
  process.exit(1);
}

async function apiRequest(route, params = {}, options = {}, auth = true) {
  const url = new URL(BASE_URL);
  url.searchParams.set("route", route);
  for (const [k, v] of Object.entries(params)) {
    if (v !== undefined && v !== null && v !== "")
      url.searchParams.set(k, String(v));
  }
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

function pretty(obj) {
  console.log(JSON.stringify(obj, null, 2));
}

async function createOrder({
  product_id,
  variant_id,
  quantity = 1,
  payment_method_id,
  notes,
  billing_cycle,
}) {
  const body = {
    product_id,
    variant_id,
    quantity,
    payment_method_id,
    notes,
    billing_cycle,
  };
  return apiRequest(
    "orders",
    {},
    { method: "POST", body: JSON.stringify(body) },
  );
}

async function getOrderStatus(order_id) {
  return apiRequest("orders", { id: order_id });
}

async function checkStock(product_id, variant_id) {
  const params = { id: product_id };
  if (variant_id) params.variant_id = variant_id;
  return apiRequest("stock", params);
}

async function verifyPayment({ order_id, payment_proof_url }) {
  const body = { order_id, payment_proof_url };
  return apiRequest(
    "orders/verify",
    {},
    { method: "POST", body: JSON.stringify(body) },
  );
}

async function me() {
  return apiRequest("me");
}

function usage() {
  console.log("Usage:");
  console.log(
    "  node orders.js create <product_id> <quantity> <payment_method_id> [variant_id] [notes]",
  );
  console.log("  node orders.js status <order_id>");
  console.log("  node orders.js stock <product_id> [variant_id]");
  console.log("  node orders.js verify <order_id> <payment_proof_url>");
  console.log("  node orders.js me");
}

async function main() {
  const argv = process.argv.slice(2);
  const cmd = argv[0];
  try {
    if (!cmd) return usage();

    if (cmd === "create") {
      const product_id = argv[1];
      const quantity = parseInt(argv[2] ?? "1");
      const payment_method_id = argv[3];
      const variant_id = argv[4] || undefined;
      const notes = argv[5] || undefined;
      if (!product_id || !payment_method_id) {
        console.error("Missing required args for create");
        return usage();
      }
      const res = await createOrder({
        product_id,
        variant_id,
        quantity,
        payment_method_id,
        notes,
      });
      pretty(res);
      return;
    }

    if (cmd === "status") {
      const order_id = argv[1];
      if (!order_id) return usage();
      const res = await getOrderStatus(order_id);
      pretty(res);
      return;
    }

    if (cmd === "stock") {
      const product_id = argv[1];
      const variant_id = argv[2];
      if (!product_id) return usage();
      const res = await checkStock(product_id, variant_id);
      pretty(res);
      return;
    }

    if (cmd === "verify") {
      const order_id = argv[1];
      const payment_proof_url = argv[2];
      if (!order_id) return usage();
      const res = await verifyPayment({ order_id, payment_proof_url });
      pretty(res);
      return;
    }

    if (cmd === "me") {
      const res = await me();
      pretty(res);
      return;
    }

    usage();
  } catch (e) {
    console.error("Error:", e.message);
  }
}

main();
