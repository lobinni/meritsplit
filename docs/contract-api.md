# Contract API

The contract stores projects, assessment rounds and contributor consents as
canonical JSON documents keyed by content hashes. It never holds funds.

## Reads

| Entry point | Inputs | Returns |
| --- | --- | --- |
| `get_version` | none | schema string, currently `meritsplit.v2` |
| `get_project` | project identifier | canonical project record, or an empty string |
| `get_round` | round identifier | canonical round receipt, or an empty string |
| `list_projects` | offset, limit (1–50) | canonical list of project identifiers in creation order |

## Writes

| Entry point | Inputs | Preconditions | Returns |
| --- | --- | --- | --- |
| `create_project` | title, objective, roster list, rubric list, submission deadline, challenge seconds | two to five distinct wallets, three criteria, deadlines inside protocol limits | project identifier |
| `submit_contribution` | project id, claim, artifact address, artifact digest | sender is on the roster, collecting state, before the submission deadline, one per wallet | contribution identifier |
| `assess_project` | project id | every roster member contributed, deadline reached, fewer than three rounds, before the resolution deadline | round identifier |
| `challenge_allocation` | project id, target wallet, reason, evidence address, evidence digest | sender is on the roster, proposed or disputed state, inside the challenge window, one per wallet | challenge identifier |
| `set_approval` | project id, round id, approved flag | sender is on the roster, proposed state, current round, before the confirmation deadline, at most four changes | consent event identifier |
| `finalize_project` | project id | challenge window closed, confirmation window open, every roster wallet confirmed the current round | final decision hash |
| `recover_project` | project id | not finalized or closed, and either the resolution deadline passed or three rounds exist | project identifier |

## Project states

```
collecting ──► proposed ──► finalized
     │            │
     │            ▼
     │         disputed ──► proposed
     ▼
inconclusive ──► collecting (new round) or closed (recovery)
```

- **collecting** — contributions accepted until the submission deadline.
- **proposed** — a scored round exists; challenge and confirmation windows run.
- **disputed** — at least one challenge is recorded; a further assessment may run.
- **inconclusive** — sources could not be verified; another round may be attempted.
- **finalized** — unanimous confirmation recorded and the decision hash stored.
- **closed** — recovered after a lapsed or exhausted schedule.

## Commitments

| Value | Definition |
| --- | --- |
| config hash | SHA-256 of the canonical project configuration |
| project identifier | `msp_` + config hash |
| contribution identifier | `msc_` + SHA-256 of project id and contribution body |
| round identifier | `msr_` + SHA-256 of the receipt body |
| challenge identifier | `msq_` + SHA-256 of project id and challenge body |
| consent event identifier | `msa_` + SHA-256 of the event body |
| final decision hash | SHA-256 of domain, chain id, contract, project id, config hash, round id, approval identifiers and allocation |

Every identifier can be recomputed by the desk from stored state; a mismatch
stops the interface instead of displaying the value.

## Scoring

Each criterion is scored 0–4 and weighted `2 · 2 · 1`. Points are converted to
basis points with integer division, and the remainder is distributed by
descending fractional part, then by address, so the total is always exactly
10,000.

## Wallet contract

| Item | Value |
| --- | --- |
| Wallet | MetaMask, injected provider only |
| Network | GenLayer Studionet, chain 61999, RPC `https://studio.genlayer.com/api` |
| Methods requested | `eth_requestAccounts`, `eth_accounts`, `eth_chainId`, `wallet_switchEthereumChain`, `wallet_addEthereumChain` |
| Signing | `eth_sendTransaction` issued by the chain SDK on the injected provider |
| Never requested | `wallet_getSnaps`, `wallet_requestSnaps`, `wallet_invokeSnap`, any Snap or plugin install |

`guardProvider` in `src/lib/pure.mjs` wraps the injected wallet and rejects the
listed Snap methods before MetaMask sees them. The chain SDK's wallet helper,
which installs the GenLayer MetaMask Snap, is not used: the chain definition is
supplied when the client is created, so nothing has to be connected.
