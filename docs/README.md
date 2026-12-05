# MeritSplit Desk documentation

English-language documentation for the desk, the contract and the live
verification workflow.

| Document | Contents |
| --- | --- |
| `live-testing.md` | Step-by-step guide for exercising a deployed contract with your own data |
| `manual-testing.md` | Browser-level checks for every screen, form and failure path |
| `contract-api.md` | Every read and write entry point, its inputs and its preconditions |
| `configuration.md` | How the contract address is resolved and how to replace it |
| `publishing.md` | Commands for pushing to GitHub and building on Vercel (no database) |

## Conventions

- No document in this folder contains prefilled sample records. Values that
  depend on a deployment are marked as pending until you record them.
- Addresses, digests and hashes are written in full so they can be copied
  without ambiguity.
- Screens in the desk never render source listings, raw records or console
  output; they render verified state only.

## Related folders

- `../contracts/merit_split.py` — the contract source
- `../deployments/` — the address record and verification records
- `../templates/` — checklists and record templates used during a live run
- `../examples/` — artifact templates you fill in before publishing
