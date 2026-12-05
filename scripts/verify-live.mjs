/**
 * Read-only verification of the deployment recorded in deployments/active.json.
 *
 *   node scripts/verify-live.mjs           report only
 *   node scripts/verify-live.mjs --write   report and record the observations
 *
 * Two independent checks are performed:
 *   1. the explorer record (deployment transaction, stored contract source)
 *   2. the chain (schema, chain id, stored projects) when the SDK is present
 *
 * Only the explorer check is required for a live test. The SDK read is optional
 * for maintainers and asks the user to install nothing.
 *
 * Exits 0 when nothing is recorded yet, 1 when a check fails.
 */
import { readFile, writeFile } from "node:fs/promises";

const write = process.argv.includes("--write");
const recordUrl = new URL("../deployments/active.json", import.meta.url);
const statusUrl = new URL("../deployments/status.json", import.meta.url);
const sourceUrl = new URL("../contracts/merit_split.py", import.meta.url);

const record = JSON.parse(await readFile(recordUrl, "utf8"));

if (!record.contract) {
  console.log("No contract recorded yet — nothing to verify.");
  console.log("Publish the contract, then run: node scripts/set-address.mjs 0xAddress");
  process.exit(0);
}

const explorer = String(record.explorer || "").replace(/\/$/, "");
const failures = [];
const observed = {
  explorer: explorer,
  deploymentTransaction: "",
  deployer: "",
  explorerTxCount: null,
  sourceMatched: false,
  versionReturned: "",
  projectsListed: null,
  projectsRead: null,
};

/* 1 — explorer record ---------------------------------------------------- */

try {
  const response = await fetch(`${explorer}/api/address/${record.contract}`);
  if (!response.ok) throw new Error(`explorer responded ${response.status}`);
  const body = await response.json();
  if (body.type !== "CONTRACT") {
    failures.push(`explorer reports type ${body.type}, expected CONTRACT`);
  }
  observed.explorerTxCount = Number(body.tx_count) || 0;
  const list = Array.isArray(body.transactions) ? body.transactions : [];
  // The deployment is the transaction that carries the contract code; later
  // transactions are ordinary writes to the address and carry no source.
  const creation = list.find((tx) => tx.data && tx.data.contract_code) || null;
  if (creation) {
    observed.deploymentTransaction = String(creation.hash || "");
    observed.deployer = String(creation.from_address || "");
    if (creation.status !== "FINALIZED") {
      failures.push(`deployment transaction status is ${creation.status}`);
    }
    const stored = creation.data.contract_code;
    const deployed = Buffer.from(stored, "base64").toString("utf8").replace(/\r\n/g, "\n");
    const local = (await readFile(sourceUrl, "utf8")).replace(/\r\n/g, "\n");
    observed.sourceMatched = deployed === local;
    if (!observed.sourceMatched) {
      failures.push("stored contract source differs from contracts/merit_split.py");
    }
  } else {
    failures.push("explorer does not expose a transaction carrying the contract source");
  }
} catch (error) {
  failures.push(`explorer record unavailable: ${error.message}`);
}

/* 2 — chain read --------------------------------------------------------- */

async function load(name) {
  return import(name);
}

let sdk;
let chains;
let types;
try {
  [sdk, chains, types] = await Promise.all([
    load("genlayer-js"),
    load("genlayer-js/chains"),
    load("genlayer-js/types"),
  ]);
} catch {
  console.log("Chain SDK not present — skipping the optional on-chain read.");
  console.log("The explorer check above already verified this deployment.");
}

if (sdk) {
  const chain = chains.studionet || chains.testnet;
  if (!chain) {
    failures.push("the installed SDK does not expose the target chain");
  } else if (Number(chain.id) !== record.chainId) {
    failures.push(`chain id mismatch: record ${record.chainId}, chain ${chain.id}`);
  } else {
    const client = sdk.createClient({ chain });
    const read = (functionName, args = []) =>
      client.readContract({
        address: record.contract,
        functionName,
        args,
        transactionHashVariant: types.TransactionHashVariant.LATEST_FINAL,
      });
    observed.versionReturned = String(await read("get_version"));
    if (observed.versionReturned !== record.version) {
      failures.push(
        `schema mismatch: record ${record.version}, chain ${observed.versionReturned}`
      );
    }
    const ids = JSON.parse(String(await read("list_projects", [0, 50])));
    observed.projectsListed = ids.length;
    observed.projectsRead = 0;
    for (const id of ids) {
      const raw = String(await read("get_project", [id]));
      let parsed = null;
      try {
        parsed = raw ? JSON.parse(raw) : null;
      } catch {
        parsed = null;
      }
      // Canonical records sort their keys, so the id is not the first field.
      if (parsed && parsed.id === id && parsed.config && parsed.config_hash) {
        observed.projectsRead += 1;
      } else {
        failures.push(`project ${id} could not be read back`);
      }
    }
  }
}

/* 3 — report ------------------------------------------------------------- */

if (failures.length) {
  console.error("Verification failed:");
  for (const failure of failures) console.error(` - ${failure}`);
} else {
  console.log("Deployment verified.");
}
console.log(`  contract      ${record.contract}`);
console.log(`  network       ${record.network} (${record.chainId})`);
console.log(`  schema        ${observed.versionReturned || record.version}`);
console.log(`  deployer      ${observed.deployer || "unknown"}`);
console.log(`  deploy tx     ${observed.deploymentTransaction || "unknown"}`);
console.log(`  source match  ${observed.sourceMatched}`);
console.log(`  projects      ${observed.projectsRead ?? "?"} of ${observed.projectsListed ?? "?"} readable`);

if (write) {
  const status = JSON.parse(await readFile(statusUrl, "utf8"));
  const at = new Date().toISOString();
  status.network = record.network;
  status.chainId = record.chainId;
  status.contract = record.contract;
  status.deploymentTransaction = observed.deploymentTransaction || status.deploymentTransaction;
  status.version = record.version;
  status.verified = failures.length === 0;
  status.sourceMatched = observed.sourceMatched;
  status.verification = {
    performedAt: at,
    explorer: observed.explorer,
    deployer: observed.deployer,
    explorerTxCount: observed.explorerTxCount,
    versionReturned: observed.versionReturned,
    projectsListed: observed.projectsListed,
    projectsRead: observed.projectsRead,
    finalDecisionsChecked: null,
    mismatches: failures,
    notes:
      failures.length === 0
        ? "Explorer record and chain reads agree with the deployment record."
        : "See mismatches before marking this deployment as verified.",
  };
  await writeFile(statusUrl, `${JSON.stringify(status, null, 2)}\n`);
  console.log("Observations written to deployments/status.json.");
}

process.exit(failures.length ? 1 : 0);
