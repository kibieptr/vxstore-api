#!/usr/bin/env node
import { verifyPayment, checkOrderStatus } from "./api_check_status.js";

async function usage() {
  console.log("Usage:");
  console.log("  node payment.js verify <order_id> <payment_proof_url>");
  console.log("  node payment.js status <order_id>");
}

async function main() {
  const argv = process.argv.slice(2);
  const cmd = argv[0];
  if (!cmd) return usage();
  try {
    if (cmd === "verify") {
      const orderId = argv[1];
      const proof = argv[2] || null;
      if (!orderId) return usage();
      const res = await verifyPayment(orderId, proof);
      console.log(JSON.stringify(res, null, 2));
      return;
    }
    if (cmd === "status") {
      const orderId = argv[1];
      if (!orderId) return usage();
      const res = await checkOrderStatus(orderId);
      console.log(JSON.stringify(res, null, 2));
      return;
    }
    usage();
  } catch (e) {
    console.error("Error:", e.message);
  }
}

main();
