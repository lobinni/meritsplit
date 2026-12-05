import { readFile } from "node:fs/promises";

const record = JSON.parse(
  await readFile(new URL("../deployments/active.json", import.meta.url), "utf8")
);

const problems = [];

if (typeof record.network !== "string" || !record.network.trim()) {
  problems.push("network must be a non-empty string");
}
if (!Number.isInteger(record.chainId) || record.chainId <= 0) {
  problems.push("chainId must be a positive integer");
}
if (typeof record.version !== "string" || !record.version.startsWith("meritsplit.")) {
  problems.push("version must start with meritsplit.");
}
if (typeof record.rpcUrl !== "string" || !record.rpcUrl.startsWith("https://")) {
  problems.push("rpcUrl must be an https endpoint offered to the wallet");
}
if (typeof record.networkName !== "string" || !record.networkName.trim()) {
  problems.push("networkName must be a non-empty display name");
}
if (typeof record.currency !== "string" || !record.currency.trim()) {
  problems.push("currency must be a non-empty symbol");
}
if (record.contract && !/^0x[0-9a-fA-F]{40}$/.test(record.contract)) {
  problems.push("contract must be a 40 character hexadecimal address");
}
if (record.contract && /^0x0{40}$/i.test(record.contract)) {
  problems.push("contract must not be the zero address");
}
if (record.updatedAt && Number.isNaN(Date.parse(record.updatedAt))) {
  problems.push("updatedAt must be an ISO date");
}

if (problems.length) {
  console.error("Deployment record is not valid:");
  for (const problem of problems) console.error(` - ${problem}`);
  process.exit(1);
}

console.log("Deployment record is valid.");
console.log(`  network   ${record.network} (${record.chainId})`);
console.log(`  contract  ${record.contract || "not deployed yet"}`);
console.log(`  schema    ${record.version}`);
console.log(`  status    ${record.status}`);
console.log("The desk resolves the address from this file at build time.");
