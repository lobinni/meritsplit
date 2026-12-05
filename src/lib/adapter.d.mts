export const FORBIDDEN_PROVIDER_METHODS = [
  "wallet_getSnaps",
  "wallet_requestSnaps",
  "wallet_installSnaps",
  "wallet_invokeSnap",
  "wallet_snap_manageState",
];

export function guardProvider(provider: unknown): any;
