import { MeritAdapter, type AdapterDeps } from "./core";
import { FORBIDDEN_PROVIDER_METHODS, guardProvider } from "./pure.mjs";

export { FORBIDDEN_PROVIDER_METHODS, guardProvider };

/**
 * Loads the chain SDK at runtime and binds it to the local adapter.
 *
 * The remote modules are resolved from a variable so the desk can be pointed
 * at any registry mirror without touching the build configuration.
 *
 * The SDK is used for reads, fee estimates, calldata encoding and decoding
 * only. Its wallet helpers are deliberately not used: they install the
 * GenLayer MetaMask Snap, and this desk must not ask for it.
 */
async function loadRemote(url: string): Promise<Record<string, any>> {
  return (await import(/* @vite-ignore */ url)) as Record<string, any>;
}

const SDK = "https://esm.sh";
const SDK_VERSION = "2.0.0";

export interface AdapterHandle {
  adapter: MeritAdapter;
}

export async function makeAdapter(
  contract: string,
  provider: unknown
): Promise<AdapterHandle> {
  const [sdk, chains, types, utils] = await Promise.all([
    loadRemote(`${SDK}/genlayer-js@${SDK_VERSION}?bundle`),
    loadRemote(`${SDK}/genlayer-js@${SDK_VERSION}/chains?bundle`),
    loadRemote(`${SDK}/genlayer-js@${SDK_VERSION}/types?bundle`),
    loadRemote(`${SDK}/viem@2.58.8?bundle`),
  ]);

  const deps: AdapterDeps = {
    createClient: sdk.createClient,
    chain: chains.studionet || chains.testnet || {},
    toChecksumAddress: utils.getAddress,
    finalVariant: types.TransactionHashVariant.LATEST_FINAL,
    decode: (bytes: Uint8Array) => sdk.abi.calldata.decode(bytes),
  };
  // Block every Snap request at the boundary, whatever the SDK tries.
  (deps as { provider?: unknown }).provider = guardProvider(provider);

  return { adapter: new MeritAdapter(contract, provider, deps) };
}

export function browserProvider(): unknown {
  const injected = (globalThis as { ethereum?: unknown }).ethereum;
  return injected || null;
}
