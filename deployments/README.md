# Deployment records

| File | Purpose |
| --- | --- |
| `active.json` | the address and network every screen, script and guide reads |
| `status.json` | verification record of the most recent live run; all fields pending until you fill them |
| `live-workflow.json` | ordered steps of a live run with the observation to record for each |

## Rules

1. `active.json` is the only place an address is stored.
2. Never copy a value from a previous project or another deployment into
   these files.
3. Set `verified` to `true` only after the explorer agrees with the desk.
4. Leave a field empty rather than filling it with a placeholder address.

## Updating

```text
node scripts/set-address.mjs 0xYourAddress --commit <source-commit>
node scripts/prepare-site.mjs
node scripts/verify-live.mjs
```

`prepare-site.mjs` validates the record (address format, chain id, schema,
date) and prints what the desk will resolve. `verify-live.mjs` reads the
contract and reports whether the stored record still matches the chain.
