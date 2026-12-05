# Configuration

## Single source of truth

The desk reads one file:

```
deployments/active.json
```

| Field | Meaning |
| --- | --- |
| `network` | short network name used in scripts and records |
| `networkName` | display name offered to MetaMask when the network is added |
| `chainId` | chain identifier the wallet must be connected to |
| `rpcUrl` | RPC endpoint handed to MetaMask for the network definition |
| `currency` | native currency symbol shown in MetaMask |
| `contract` | the contract address; empty until you deploy |
| `sourceCommit` | commit of the published contract source |
| `deploymentTransaction` | transaction that created the contract |
| `version` | schema the desk expects, `meritsplit.v2` |
| `status` | `awaiting-deployment`, `deployed` or `verified` |
| `verified` / `sourceMatched` | explorer confirmation flags |
| `explorer` | explorer origin used for address and transaction links |
| `updatedAt` | ISO date of the last change |

Nothing else in the repository holds an address. Components, scripts and
documentation links all resolve it from this record.

## Currently recorded values

| Field | Value |
| --- | --- |
| `network` | `studionet` |
| `chainId` | `61999` |
| `contract` | `0xA377559c71afa0862E8696ccd0BEc9c2fa271f60` |
| `deploymentTransaction` | `0x20e645dc099c2b2634b27a357d0970fd96b962fecf28c5ea7b4be14b970f8cfb` |
| `version` | `meritsplit.v2` |
| `status` | `verified` |
| `verified` / `sourceMatched` | `true` / `true` |
| `explorer` | `https://explorer-studio.genlayer.com` |

Re-check them at any time with `node scripts/verify-live.mjs`.

## Resolution order

1. `VITE_CONTRACT_ADDRESS` — build-time override, highest priority.
2. The connection panel on the registry — stored per browser, useful for
   trying another deployment.
3. `deployments/active.json` — the default.

## Replacing the address

```text
node scripts/set-address.mjs 0xYourNewAddress --commit <source-commit>
node scripts/prepare-site.mjs
```

Then rebuild the desk. No component, stylesheet or test needs editing.

`scripts/set-address.mjs` refuses malformed or zero addresses and rewrites
`updatedAt` so the change is visible in the record.

## Changing the network

Update `network`, `chainId` and `explorer` in the same record. The desk checks
`chainId` before every write and refuses to sign when the wallet is elsewhere.
