# Live run checklist

Contract under test: `0xA377559c71afa0862E8696ccd0BEc9c2fa271f60`
Network: Studionet · chain 61999

Print this list and tick each item while you run the contract. Leave a box
empty if the observation is missing — do not fill it with expected values.

## Before you start

- [ ] Contract source matches the commit you intend to publish
- [ ] `deployments/active.json` holds the address of that deployment
- [ ] `node scripts/prepare-site.mjs` reports a valid record
- [ ] Two to five wallets are available and unlocked
- [ ] Artifacts are published at immutable addresses

## Identity

- [ ] `node scripts/verify-live.mjs` reports the expected schema
- [ ] The desk connection panel reports the same version
- [ ] The desk refuses to sign when the wallet is on another chain

Baseline already observed on 2026-12-05 — reproduce it before adding anything:

- [ ] `get_version` returns `meritsplit.v2`
- [ ] Stored source matches `contracts/merit_split.py`
- [ ] Registry currently holds `2` projects

## Project

- [ ] Project opened with your own roster and rubric
- [ ] Project identifier recorded
- [ ] Submission deadline and challenge window recorded

## Contributions

- [ ] Every roster wallet submitted exactly one contribution
- [ ] Each published address resolves over https
- [ ] Each digest matches the published bytes

## Assessment

- [ ] Round identifier recorded
- [ ] Verdict and reason recorded
- [ ] Allocation totals 10,000 basis points

## Challenge and consent

- [ ] Challenge recorded, or the window closed without one
- [ ] Every roster wallet confirmed the current round
- [ ] Confirmation count recorded

## Seal and verify

- [ ] Final decision hash recorded from the desk
- [ ] The same hash appears in the explorer
- [ ] Evidence pack exported and stored with the record
- [ ] `deployments/status.json` updated with the observations above
