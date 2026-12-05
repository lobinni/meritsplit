# MeritSplit Desk for GenLayer

Challengeable contribution-attribution decisions for small teams of 2–5 named
wallets. The desk reads and writes a GenLayer contract that stores evidence,
runs a three-criterion assessment, accepts challenges and requires unanimous
contributor confirmation before a decision is sealed.

This is not an escrow, a payment executor, a formal-proof verifier or an
authorship oracle. No funds are held or transferred.

## Deployment

| Item | Value |
| --- | --- |
| Network | Studionet · chain 61999 |
| Contract | [`0xA377559c71afa0862E8696ccd0BEc9c2fa271f60`](https://explorer-studio.genlayer.com/address/0xA377559c71afa0862E8696ccd0BEc9c2fa271f60) |
| Schema returned | `meritsplit.v2` |
| Deployment transaction | `0x20e645dc099c2b2634b27a357d0970fd96b962fecf28c5ea7b4be14b970f8cfb` (finalized) |
| Deployer | `0xc782a9C1Ee1cFdc7D26AAa3c0649Cd6827fd6246` |
| Stored source matches this repository | yes |
| Projects on chain | 2 |

Verification is reproducible: `node scripts/verify-live.mjs --write` re-reads the
explorer and the chain and records what it observed in `deployments/status.json`.

## How it works

1. **Configure** — the wallet is MetaMask on GenLayer Studionet, chain 61999,
   added from the connection panel. No MetaMask Snap, no GenLayer wallet
   plugin, no second wallet extension and no backend are used anywhere in this
   project: the SDK helper that installs the GenLayer Snap is never called and a
   guard rejects any Snap request before it reaches the wallet. The address lives in one file, `deployments/active.json`.
   The desk resolves it at build time; a build variable or the connection panel
   can override it without editing code.
2. **Read** — the desk opens a read-only client, asks the contract for its
   schema, then pages through the project registry. Every record is recomputed
   from its content hash before it is displayed; a mismatch stops the interface.
3. **Collect** — an owner opens a board with a fixed roster of two to five
   wallets, an objective and three rubric criteria weighted 40 · 40 · 20. The
   **Load sample** buttons complete any fields left empty; the roster starts
   from the connected MetaMask account and its placeholder line is replaced
   before the board is opened. Each roster wallet then registers one claim with
   an immutable artifact address and the SHA-256 of its bytes, signed by
   MetaMask.
4. **Assess** — after the submission deadline the desk runs the assessment. The
   contract fetches every artifact, scores it against the rubric through the
   consensus leader/validator path and stores a round receipt whose allocation
   always totals 10,000 basis points.
5. **Challenge** — during the challenge window any roster wallet may register
   one challenge with pinned counterevidence, which is folded into the next
   round.
6. **Confirm** — after the challenge window every roster wallet confirms or
   withdraws its confirmation of the current round, up to four changes each.
7. **Seal** — with unanimous confirmation the desk seals the decision, then
   independently recomputes the decision hash from stored state and compares it
   with the value returned by the contract.

## What the steward should see after following the instructions

After `npm install && npm run dev` with the recorded address in place:

- **Header** — the MeritSplit Desk mark, three navigation tabs (Registry,
  Contract, Live guide) and an account button labelled `Connect MetaMask` (or
  `MetaMask not found` when MetaMask is unavailable) with `studionet · 61999`
  beneath it.
- **Hero** — a dark grid panel with the headline *Attribution you can
  challenge*, the summary `7 write actions · 4 read views · no funds held`, and
  eight floating workflow nodes connected by dashed mint paths.
- **Registry** — a connection panel whose badge reads `Reader ready`, the
  recorded address in the field, three actions (**Use contract**, **Connect
  MetaMask**, **Add Studionet network**) and a status line confirming the schema
  version. Because the deployment currently stores no projects, the grid is
  replaced by the designed empty state *Nothing on this page* with a
  **New board** action; the filter row and paging controls remain usable.
- **Decision desk** — the status line, then *No project open* with actions to
  open a new board or jump back to the registry. Choosing **New board** opens a
  form whose Samples row offers **Load sample · Release audit**,
  **Load sample · Documentation review**, **Load sample · Incident follow-up**
  and **Clear form**; each sample fills only the fields still empty. No invented
  project data is ever shown.
- **Contract** — a dark band listing the eleven entry points, then an address
  configuration panel showing the active address, `studionet · 61999`, the
  resolution order, `deployments/active.json` and a live **Open** link to the
  explorer entry for the address.
- **Live guide** — six numbered steps with their preconditions, an `Address
  ready` badge, and a record of the deployment showing the contract, schema,
  deployer, transaction and `Confirmed against explorer`.
- **Footer** — the scope disclaimer on a dark band.

Once a project is opened from the registry, the same workspace also shows the
fact grid, allocation bars, contributor confirmations, the contribution list,
and the contribution or challenge form that matches the project's state.

## Layout

```
contracts/merit_split.py    contract source (schema meritsplit.v2)
docs/                       guides, API reference, configuration, publishing
deployments/                address record, verification record, live workflow
samples/                    form-fill samples loaded by the Load sample buttons
examples/                   artifact templates to fill in before publishing
templates/                  checklist, project brief, verification record
scripts/                    record validation, address swap, live verification
tests/                      contract tests (pytest) and desk behavior tests
src/                        the desk application
.github/workflows/tests.yml continuous integration
```

## Run the desk

```text
npm install
npm run dev
```

The build inlines everything into a single page, so no asset is fetched from
the project at runtime.

## Tests

```text
pip install -r requirements-test.txt
python -m pytest tests -q
node --test tests/adapter.test.mjs
node scripts/prepare-site.mjs
node scripts/verify-live.mjs
```

## Live contract testing

Follow `docs/live-testing.md`. It is written for this deployment with your own
wallets and your own published artifacts — there is no sample data in it, and
none should be substituted. The manual walkthrough lives in
`examples/README.md` and the tick sheet in `templates/live-checklist.md`.

```text
node scripts/set-address.mjs 0xYourAddress --commit <source-commit>
node scripts/prepare-site.mjs
node scripts/verify-live.mjs --write
```

## Replacing the contract address

One file decides which contract the desk talks to:

```text
deployments/active.json
```

Update it with `scripts/set-address.mjs`, rebuild, and every screen, script,
guide link and verification step follows. A different deployment can also be
tried from the connection panel on the registry without touching the file, and
a build variable overrides both for CI. See `docs/configuration.md`.

## Documentation

| Topic | File |
| --- | --- |
| Live contract testing | `docs/live-testing.md` |
| Manual desk testing | `docs/manual-testing.md` |
| Contract API and states | `docs/contract-api.md` |
| Address and network configuration | `docs/configuration.md` |
| Publishing to GitHub and Vercel | `docs/publishing.md` |
| Milestone record | `MILESTONE-v2.md` |

## Scope limits

- Only MetaMask on chain 61999 signs anything. The desk requests no Snap
  approval, loads no GenLayer browser plugin and refuses `wallet_requestSnaps`
  by design (see `tests/wallet.test.mjs`).
- Wallet identity authenticates the submitter of a claim, not external
  authorship.
- Published artifacts and test reports are unverified claims until their
  digest matches the pinned bytes.
- The desk displays verified state only; it never renders raw records, source
  listings or console output.
