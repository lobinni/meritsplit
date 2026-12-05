# Live contract testing guide

This guide exercises a **real deployment** on a real network. It ships with no
demo records: every value below is produced by your own deployment, your own
wallets and your own published artifacts.

If a step cannot be completed, stop and record the failure instead of
substituting sample data.

---

## 0. Preconditions

| Item | Value |
| --- | --- |
| Contract source | `contracts/merit_split.py` |
| Schema written by the contract | `meritsplit.v2` |
| Contract under test | `0xA377559c71afa0862E8696ccd0BEc9c2fa271f60` |
| Network | Studionet · chain 61999 |
| Explorer | `explorer-studio.genlayer.com/address/0xA377559c71afa0862E8696ccd0BEc9c2fa271f60` |
| Deployment transaction | `0x20e645dc099c2b2634b27a357d0970fd96b962fecf28c5ea7b4be14b970f8cfb` |
| Wallets | two to five distinct addresses you control |
| Artifacts | published over `https` at an immutable address, each with a SHA-256 of its bytes |

### Observed baseline (2026-12-05)

These are facts read from the explorer and the chain, not expectations. Your
run must reproduce them before it adds anything new.

| Check | Observed |
| --- | --- |
| Schema returned by the contract | `meritsplit.v2` |
| Chain id reported by the SDK | `61999` |
| Stored source versus this repository | identical |
| Transactions on the address | `1`, status `FINALIZED` |
| Projects in the registry | `2` |

The desk itself needs no installation and no browser plugin: it is a static
page that adds the GenLayer Studionet network (chain 61999) through MetaMask.

Maintainers running the contract suite install the test dependencies first:

```text
pip install -r requirements-test.txt
```

---

## 1. Point the desk at your deployment

The address below is already recorded, so this step is a check rather than a
change. Repeat it only after a redeploy.

1. Confirm the address in `deployments/active.json`.
2. Confirm the deployment transaction and the source commit are recorded, with
   `status` set to `deployed` or `verified`.
3. Run the record check:

```text
node scripts/prepare-site.mjs
```

The desk, the scripts and the verification steps all read that single file. To
try a different deployment without editing anything, paste its address into the
connection panel on the registry — the desk stores it for this browser only.

## 2. Confirm the contract identity

With the desk open and the address applied, the connection panel reports the
schema version returned by the contract. A different version stops the desk
before any state is read.

From the command line:

```text
node scripts/verify-live.mjs
```

Expected: the script reports the version, the chain id and the number of
projects currently stored, then compares them with `deployments/active.json`.

## 3. Connect with MetaMask

Network parameters to add in MetaMask (Settings → Networks → Add network):

| Field | Value |
| --- | --- |
| Network name | GenLayer Studionet |
| RPC URL | https://studio.genlayer.com/api |
| Chain ID | 61999 (0xF1EF) |
| Currency symbol | GEN |
| Block explorer | https://explorer-studio.genlayer.com |

1. In MetaMask, add the GenLayer Studionet network: choose **Add Studionet
   network** in the connection panel and approve the prompt, or enter the table
   above yourself under Settings → Networks → Add network. Chain 61999 is the
   only network this desk uses.
2. Nothing else is installed or added: no MetaMask Snap, no GenLayer wallet
   plugin, no second wallet extension, no wallet-connect service. The desk
   speaks to the MetaMask provider already present in the page, switches it to
   chain 61999 itself and reads contract state directly — there is no backend.
   The wallet helper inside the chain SDK that installs the GenLayer Snap is
   never called, and every wallet request passes a guard that refuses
   `wallet_requestSnaps` before it reaches MetaMask.
3. During a write MetaMask shows exactly two kinds of prompt: add/switch the
   network, and sign the transaction. A Snap approval prompt, a GenLayer plugin
   prompt or a request to install anything is a defect: stop and record it.
4. Choose **Connect MetaMask** and approve the connection. The header shows the
   connected account and `studionet · 61999`.
5. Switch the wallet to another network and attempt a write: the desk refuses to
   sign and reports the chain mismatch.
6. Every write in this guide is authenticated by a MetaMask signature from that
   account. Reads stay wallet-free.
7. Use a funded account: a write needs a small amount of GEN for the fee quoted
   by the network.

## 4. Open a board with your real roster

In the workspace choose **New project**, then either complete the form yourself
or choose one of the **Load sample** buttons. A sample only fills the fields you
left empty — title, objective, rubric, challenge window, submission deadline and
an empty roster — and never submits anything. Then supply:

| Field | Rule enforced by the contract |
| --- | --- |
| Title | 1–100 characters |
| Objective | 1–1200 characters |
| Roster | two to five distinct `0x` addresses, one per line |
| Rubric | three criteria, 1–240 characters each, weighted 40 · 40 · 20 |
| Submission deadline | between two minutes and seven days from now |
| Challenge window | between two minutes and one day |

Record the project identifier shown in the workspace header.

## 5. Register contributions

Each roster wallet submits **its own** contribution before the submission
deadline:

- a claim in that contributor's own words,
- an `https` address that is pinned to a commit or release, never a branch,
- the SHA-256 of the exact bytes at that address.

The contribution form can hash a local file so the digest matches the bytes you
upload. Submitting twice from the same wallet is rejected by the contract.

## 6. Run the assessment

When every roster member has contributed and the deadline has passed, choose
**Run assessment**. The desk waits for finalization, then re-reads the stored
round and verifies:

- the round receipt commitment,
- the bundle hash,
- every evidence snapshot against its digest,
- the allocation sums to 10,000 basis points in roster order.

Record the verdict, the reason and the round identifier.

## 7. Challenge the allocation

During the challenge window any roster member may register exactly one
challenge: a target wallet, a reason, a pinned counterevidence address and its
digest. The project moves to the disputed state.

## 8. Confirm and seal

After the challenge window closes:

1. Every roster wallet confirms the **current** round (or withdraws a previous
   confirmation, up to four changes per wallet).
2. When all confirmations are present, choose **Seal decision**.
3. The desk recomputes the decision hash from stored state and compares it with
   the value returned by the contract before reporting success.

## 9. Verify independently

- Open the project in the block explorer using the link in the address
  configuration panel.
- Confirm the deployment transaction, the source commit and the final decision
  hash match `deployments/active.json` and the workspace.
- Export the evidence pack from the workspace and store it next to the
  deployment record.

## 10. Record the result

Copy `templates/verification-record.json` to `deployments/`, fill in every
field with the values you observed, and set `verified` only when the explorer
agrees with the desk. Never copy a value from a previous run.

---

## Failure handling

| Situation | Action |
| --- | --- |
| Transaction not finalized | keep the hash, use **Check pending transaction**; never resubmit the write |
| Digest mismatch | republish the artifact, recompute the digest, submit a fresh contribution before the deadline |
| Approval expired | use **Close stalled project**, then open a new project with corrected deadlines |
| Wallet on the wrong chain | switch back and reconnect; no state was written |
| Explorer disagrees with the desk | leave `verified` false and record the discrepancy |
