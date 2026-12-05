import assert from "node:assert/strict";
import test from "node:test";

const { guardProvider, FORBIDDEN_PROVIDER_METHODS } = await import(
  "../src/lib/pure.mjs"
);

function recordingProvider(initialChain = "0xf1ef") {
  const calls = [];
  return {
    calls,
    request: async (args) => {
      calls.push(String(args?.method));
      switch (args?.method) {
        case "eth_requestAccounts":
        case "eth_accounts":
          return ["0xAb5801a7d398351b8be11c439e05c5b3259aec9b"];
        case "eth_chainId":
          return initialChain;
        case "eth_sendTransaction":
          return "0x" + "9".repeat(64);
        default:
          throw Error(`unexpected method ${args?.method}`);
      }
    },
  };
}

test("the guard lists the Snap installation methods", () => {
  for (const method of ["wallet_getSnaps", "wallet_requestSnaps"]) {
    assert.ok(FORBIDDEN_PROVIDER_METHODS.includes(method), `${method} must be blocked`);
  }
});

test("ordinary wallet methods pass through unchanged", async () => {
  const wallet = recordingProvider();
  const guarded = guardProvider(wallet);
  const accounts = await guarded.request({ method: "eth_requestAccounts" });
  assert.equal(accounts[0], "0xAb5801a7d398351b8be11c439e05c5b3259aec9b");
  assert.deepEqual(wallet.calls, ["eth_requestAccounts"]);
});

test("Snap installation is refused before reaching the provider", async () => {
  const wallet = recordingProvider();
  const guarded = guardProvider(wallet);
  await assert.rejects(
    () => guarded.request({ method: "wallet_requestSnaps", params: { "npm:genlayer-wallet-plugin": {} } }),
    /never installs a Snap/
  );
  await assert.rejects(
    () => guarded.request({ method: "wallet_getSnaps" }),
    /never installs a Snap/
  );
  assert.deepEqual(wallet.calls, [], "no Snap request may reach the wallet");
});

test("a provider without request support is left untouched", () => {
  assert.equal(guardProvider(undefined), undefined);
  assert.equal(guardProvider(null), null);
  assert.deepEqual(guardProvider({}), {});
});
