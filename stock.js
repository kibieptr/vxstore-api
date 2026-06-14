#!/usr/bin/env node
import { checkStock } from "./api_check_status.js";

async function usage() {
  console.log("Usage: node stock.js <product_id> [variant_id]");
}

async function main() {
  const argv = process.argv.slice(2);
  const productId = argv[0];
  const variantId = argv[1];
  if (!productId) return usage();
  try {
    const res = await checkStock(productId, variantId);
    console.log(JSON.stringify(res, null, 2));
  } catch (e) {
    console.error("Error:", e.message);
  }
}

main();
