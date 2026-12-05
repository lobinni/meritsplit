/**
 * Pure helpers shared by the desk and by the behavior tests.
 * Kept in plain JavaScript so the test runner can execute it directly.
 */

/** Deterministic JSON: sorted keys, no whitespace, ASCII-safe escapes. */
export function canonical(value) {
  const sort = (x) =>
    Array.isArray(x)
      ? x.map(sort)
      : x && typeof x === "object"
        ? Object.fromEntries(
            Object.keys(x)
              .sort()
              .map((k) => [k, sort(x[k])])
          )
        : x;
  return JSON.stringify(sort(value)).replace(
    /[\u007f-\uffff]/g,
    (c) => `\\u${c.charCodeAt(0).toString(16).padStart(4, "0")}`
  );
}

/** SHA-256 of a UTF-8 string, lowercase hex. */
export async function sha(text) {
  const bytes = await crypto.subtle.digest(
    "SHA-256",
    new TextEncoder().encode(text)
  );
  return [...new Uint8Array(bytes)]
    .map((v) => v.toString(16).padStart(2, "0"))
    .join("");
}

/** Validates and normalises a non-zero 20 byte address. */
export function address(value) {
  if (
    typeof value !== "string" ||
    !/^0x[0-9a-f]{40}$/i.test(value.trim()) ||
    /^0x0{40}$/i.test(value.trim())
  ) {
    throw Error("Invalid address.");
  }
  return value.trim().toLowerCase();
}

export function sameAddress(a, b) {
  try {
    return address(a) === address(b);
  } catch {
    return false;
  }
}

/**
 * Latest consent state of every roster member for the current round.
 * Returns one row per wallet, in roster order.
 */
export function approvalRows(project) {
  const roster = (project.config && project.config.roster) || [];
  const latest = new Map();
  for (const event of project.approval_events || []) {
    if (event.round_id === project.round_id) {
      latest.set(String(event.author), event);
    }
  }
  return roster.map((author) => ({ author, ...(latest.get(author) || {}) }));
}

/** Methods that would install or query a MetaMask Snap. Never issued here. */
export const FORBIDDEN_PROVIDER_METHODS = [
  "wallet_getSnaps",
  "wallet_requestSnaps",
  "wallet_installSnaps",
  "wallet_invokeSnap",
  "wallet_snap_manageState",
];

/**
 * Wraps an injected wallet so Snap-related requests never reach it.
 * MetaMask on Studionet stays the only wallet surface.
 */
export function guardProvider(provider) {
  if (!provider || typeof provider.request !== "function") {
    return provider;
  }
  const send = provider.request.bind(provider);
  return {
    ...provider,
    request: async (args) => {
      const method = String(args && args.method ? args.method : "");
      if (FORBIDDEN_PROVIDER_METHODS.includes(method)) {
        throw Error(
          `Refused to call ${method}. This desk uses MetaMask on Studionet only and never installs a Snap.`
        );
      }
      return send(args);
    },
  };
}

/** Identifier prefixes written by contracts/merit_split.py. */
export const ID_PREFIXES = Object.freeze({
  project: "msp_",
  contribution: "msc_",
  round: "msr_",
  challenge: "msq_",
  consent: "msa_",
});

const HEX64 = /^[0-9a-f]{64}$/;

/** True when an identifier carries the project prefix and a full hash. */
export function isValidProjectId(value) {
  return typeof value === "string" &&
    value.startsWith(ID_PREFIXES.project) &&
    HEX64.test(value.slice(ID_PREFIXES.project.length));
}
