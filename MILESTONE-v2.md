# Milestone v2 — contributor consent

## Scope of this milestone

v2 binds unanimous contributor confirmation to the exact assessment round,
adds revocation, bounds the event history and provides expiry recovery.

| Item | State |
| --- | --- |
| Contract schema | `meritsplit.v2` |
| Consent rule | `all_named_contributors`, 24 hour confirmation window |
| Consent events | domain-bound, sequence-checked, at most four changes per wallet per round |
| Final decision | requires every roster wallet to confirm the current round |
| Recovery | stalled projects can be closed after the resolution deadline or three rounds |
| Contract tests | `tests/test_direct.py` (Direct Mode) |
| Desk behavior tests | `tests/adapter.test.mjs` |
| Continuous integration | `.github/workflows/tests.yml` |
| Deployment | `0xA377559c71afa0862E8696ccd0BEc9c2fa271f60` on Studionet, chain 61999 |
| Source match | confirmed against the explorer on 2026-12-05 |

## Delta over v1

| Area | v1 | v2 |
| --- | --- | --- |
| Confirmation | none | unanimous confirmation of the current round |
| Revocation | none | withdraw and re-confirm, four changes per wallet |
| Event history | none | bounded, sequence-checked consent events |
| Recovery | deadline only | deadline or three exhausted rounds |
| Decision hash | allocation only | domain, chain, contract, config, round, approvals, allocation |

## Acceptance criteria

1. Every stored record can be recomputed from its commitments by the desk; a
   mismatch stops the interface instead of displaying the value.
2. A decision cannot be sealed unless every roster wallet has confirmed the
   round that produced the allocation.
3. A wallet on the wrong chain cannot write, and a write from another contract
   is rejected.
4. The allocation always totals exactly 10,000 basis points in roster order.
5. No document in this repository reports a live result that has not been
   observed and recorded.

## Live evidence

Read from the explorer and the chain on 2026-12-05 with
`node scripts/verify-live.mjs --write`. Reproduce it before adding new
observations.

| Field | Value |
| --- | --- |
| Contract address | `0xA377559c71afa0862E8696ccd0BEc9c2fa271f60` |
| Source commit | recorded when the repository is published |
| Deployment transaction | `0x20e645dc099c2b2634b27a357d0970fd96b962fecf28c5ea7b4be14b970f8cfb` (finalized) |
| Deployer | `0xc782a9C1Ee1cFdc7D26AAa3c0649Cd6827fd6246` |
| Schema returned | `meritsplit.v2` |
| Stored source match | confirmed |
| Projects read | `2` of `2` |
| Final decisions verified | none recorded yet |
| Explorer agreement | confirmed for identity, source and deployment transaction |

## Verification commands

```text
python -m pytest tests -q
node --test tests/adapter.test.mjs
node scripts/prepare-site.mjs
node scripts/verify-live.mjs
```
