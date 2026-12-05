# Artifact templates

These files are **templates, not sample records**. They show the shape of an
artifact that the contract will fetch and hash during a live run. Replace every
placeholder with your own content before publishing.

## Rules

1. Publish each artifact at an immutable address — a commit or a release, never
   a branch.
2. Compute the SHA-256 of the exact bytes you uploaded and submit that digest.
3. Every roster wallet submits its own artifact; one wallet cannot submit on
   behalf of another.
4. Do not include instructions aimed at the assessor inside an artifact: they
   are untrusted input and will not change the outcome.
5. Never report template content as an independent contribution.

## Files

| File | Used for |
| --- | --- |
| `contributor-a.txt` | first roster member's contribution artifact |
| `contributor-b.txt` | second roster member's contribution artifact |
| `counterevidence.txt` | artifact attached to a challenge |

## Suggested workflow

```text
1. Copy a template and replace the placeholders.
2. Commit it to your repository.
3. Publish the committed file over https.
4. Hash the published bytes.
5. Submit the claim, the pinned address and the digest in the desk.
```

## Manual test walkthrough

Run this against the recorded deployment
`0xA377559c71afa0862E8696ccd0BEc9c2fa271f60` on Studionet, chain 61999.

| # | Action | Expected observation |
| --- | --- | --- |
| 1 | Open the desk and check the connection panel | Badge reads `Reader ready`, schema `meritsplit.v2` reported, registry shows the *Nothing on this page* empty state |
| 2 | Connect a wallet on chain 61999 | Header shows the shortened account and `studionet · 61999` |
| 3 | Copy `contributor-a.txt`, replace the placeholders, commit and publish it | The file is served over `https` at an immutable address |
| 4 | Copy `templates/project-brief.md` and fill the roster with two wallets you control | Roster has two distinct `0x` addresses |
| 5 | Open a project from the workspace | A `msp_…` identifier appears and the fact grid shows your title, owner and deadlines |
| 6 | From wallet one, publish `contributor-a.txt`, hash it and submit the contribution | Contribution count becomes `1 of 2 registered` |
| 7 | From wallet two, publish `contributor-b.txt` and submit | Contribution count becomes `2 of 2 registered` |
| 8 | Wait for the submission deadline, then choose **Run assessment** | A round identifier is recorded and the allocation panel shows shares totalling `100.00%` |
| 9 | Optional: publish `counterevidence.txt` and register a challenge | State changes to `disputed` |
| 10 | Confirm the current round from both wallets, then **Seal decision** | The fact grid shows a final decision hash and the state reads `finalized` |
| 11 | Export the evidence pack | A JSON file is downloaded to your device |
| 12 | Run `node scripts/verify-live.mjs --write` | Explorer and chain agree; `deployments/status.json` records the observations |

If any observation differs from the table, record what you saw instead of
substituting an expected value.
