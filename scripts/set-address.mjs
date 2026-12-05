import { readFile, writeFile } from "node:fs/promises";

const args = process.argv.slice(2);
const address = args.find((value) => !value.startsWith("--"));
const flag = (name, fallback = "") => {
  const index = args.indexOf(name);
  return index >= 0 && args[index + 1] ? args[index + 1] : fallback;
};

if (!address || !/^0x[0-9a-fA-F]{40}$/.test(address) || /^0x0{40}$/i.test(address)) {
  console.error("Usage: node scripts/set-address.mjs 0xAddress [--commit <sha>] [--network <name>] [--chain <id>]");
  process.exit(1);
}

const path = new URL("../deployments/active.json", import.meta.url);
const record = JSON.parse(await readFile(path, "utf8"));

record.contract = address;
record.updatedAt = new Date().toISOString();
record.status = "deployed";
record.verified = false;
record.sourceMatched = false;

const commit = flag("--commit");
const network = flag("--network");
const chain = flag("--chain");

if (commit) record.sourceCommit = commit;
if (network) record.network = network;
if (chain) record.chainId = Number(chain);

await writeFile(path, `${JSON.stringify(record, null, 2)}\n`);

console.log("Deployment record updated.");
console.log(`  contract  ${record.contract}`);
console.log(`  network   ${record.network} (${record.chainId})`);
console.log(`  commit    ${record.sourceCommit || "not recorded"}`);
console.log("Rebuild the desk so every screen picks up the new address.");
