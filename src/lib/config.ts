import record from "../../deployments/active.json";

export interface DeploymentRecord {
  network: string;
  networkName: string;
  chainId: number;
  rpcUrl: string;
  currency: string;
  contract: string;
  sourceCommit: string;
  deploymentTransaction: string;
  version: string;
  status: string;
  verified: boolean;
  sourceMatched: boolean;
  explorer: string;
  updatedAt: string;
}

/**
 * Single source of truth for the deployed contract.
 *
 * Replace the address in `deployments/active.json` (or point the desk at
 * another deployment with the field in the connection panel) — no other file
 * has to change. `VITE_CONTRACT_ADDRESS` wins over the record for CI builds.
 */
export const deployment: DeploymentRecord = { ...(record as DeploymentRecord) };

const STORAGE_KEY = "meritsplit.contract";

function fromEnv(): string {
  const value = (import.meta as unknown as { env?: Record<string, string> }).env?.VITE_CONTRACT_ADDRESS;
  return typeof value === "string" ? value.trim() : "";
}

export function storedAddress(): string {
  try {
    return (localStorage.getItem(STORAGE_KEY) || "").trim();
  } catch {
    return "";
  }
}

export function storeAddress(value: string): void {
  try {
    if (value) localStorage.setItem(STORAGE_KEY, value);
    else localStorage.removeItem(STORAGE_KEY);
  } catch {
    /* storage is optional */
  }
}

export function resolveContractAddress(): string {
  return fromEnv() || storedAddress() || deployment.contract.trim();
}

export function isAddress(value: unknown): value is string {
  return (
    typeof value === "string" &&
    /^0x[0-9a-fA-F]{40}$/.test(value.trim()) &&
    !/^0x0{40}$/i.test(value.trim())
  );
}

export function shortAddress(value: string): string {
  if (!value) return "not set";
  const clean = value.trim();
  return clean.length > 14 ? `${clean.slice(0, 6)}…${clean.slice(-4)}` : clean;
}

export function explorerUrl(path: "address" | "tx", value: string): string {
  const base = deployment.explorer.replace(/\/$/, "");
  return `${base}/${path}/${value}`;
}

export function networkLabel(): string {
  return `${deployment.network} · ${deployment.chainId}`;
}
