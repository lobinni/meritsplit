# Board samples

Form-fill templates for the **New attribution project** panel. Loading a sample
fills the empty fields of the form; nothing is written to chain until the
steward chooses **Open project**.

| File | Purpose |
| --- | --- |
| `boards.json` | Title, objective, rubric, challenge window and submission window for each sample |

## Rules

1. A sample only fills fields that are still empty. Values you already typed
   are kept.
2. The roster is filled with the connected wallet first, then a placeholder
   address. Replace the placeholder with a wallet you control before opening
   the board — the contract requires two to five distinct contributors and
   every one of them must confirm the final round.
3. The submission deadline is computed as *now + the sample's submission
   window*, so it always satisfies the protocol limits.
4. Samples are English text shipped with the repository. They are not results:
   no round, allocation or decision exists until you run one on chain.

## Adding a sample

Append an object to `boards.json` with `id`, `name`, `title`, `objective`,
`rubric` (exactly three strings, up to 240 characters each), `challengeMinutes`
(between 2 and 1440) and `submissionHours` (between 1 and 168). The desk picks
it up on the next build.
