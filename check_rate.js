import { readFileSync } from "fs";
import { resolve } from "path";

// load .env like other scripts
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

async function checkRate() {
  const info = await apiRequest("me");
  const rate = info.rate_limit ?? info.data?.rate_limit;
  const used = info.requests_today ?? info.data?.requests_today;
  const remaining =
    typeof rate === "number" && typeof used === "number"
      ? Math.max(0, rate - used)
      : null;
  return { rate, used, remaining, raw: info };
}

async function main() {
  try {
    const res = await checkRate();
    console.log("API Rate Info:");
    console.log(`  limit     : ${res.rate ?? "unknown"}`);
    console.log(`  used today: ${res.used ?? "unknown"}`);
    console.log(`  remaining : ${res.remaining ?? "unknown"}`);
    console.log("\nFull response:");
    console.log(JSON.stringify(res.raw, null, 2));
  } catch (e) {
    console.error("Error:", e.message);
    process.exit(1);
  }
}

main();
