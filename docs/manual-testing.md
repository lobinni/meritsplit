# Manual desk testing

Browser-level checks for the published desk. No data is pre-filled: every
observation comes from your own wallet and your own artifacts.

Contract under test: `0xA377559c71afa0862E8696ccd0BEc9c2fa271f60` ·
Studionet · chain 61999.

## A. Load and identity

| # | Action | Expected observation |
| --- | --- | --- |
| A1 | Open the desk | Header, hero and footer render; no blank panel, no console error |
| A2 | Read the hero summary | `7 write actions · 4 read views · no funds held` |
| A3 | Watch the connection panel | Status reports the schema version and `Reader ready` |
| A4 | Clear the address field and apply an empty value | Error: a valid forty-character address is required; no state is shown |
| A5 | Apply a different valid address | Status reports the new version, or refuses if the schema differs |

## B. Registry

| # | Action | Expected observation |
| --- | --- | --- |
| B1 | Click **Refresh registry** | Brief busy state, then the same page is re-read |
| B2 | Step through the pages with **‹ Previous** / **Next ›** | Buttons disable at the ends; page content changes when projects exist |
| B3 | Apply each state filter | The card list is filtered; the empty state appears when nothing matches |
| B4 | Read the empty state | *Nothing on this page* with a **New project** action — no invented cards |

## C. Workspace

| # | Action | Expected observation |
| --- | --- | --- |
| C1 | Choose **New project** | The creation form appears with title, deadline, objective, roster, three criteria and challenge window |
| C2 | Submit a roster of one wallet | Error: two to five contributors required |
| C3 | Submit a duplicate wallet | Error: duplicate wallet |
| C4 | Submit a deadline beyond seven days | Error: deadline outside protocol limits |
| C5 | Submit a valid project | Fact grid shows identifier, owner, contract, schema, deadlines and `not sealed` |
| C6 | Choose **Close workspace** | The desk returns to *No project open* |
| C7 | Choose **Export evidence pack** while closed | Nothing happens; no error dialog |

## D. Contributions and rounds

| # | Action | Expected observation |
| --- | --- | --- |
| D1 | Open a collecting project | The contribution form appears; the challenge form does not |
| D2 | Submit a non-https artifact address | Error: the artifact must be served over https |
| D3 | Submit a digest that is not 64 hex characters | Error: digest required |
| D4 | Pick a local file in **Hash a local file instead** | The digest field fills with 64 lowercase hex characters |
| D5 | Submit a valid contribution | Contribution count increments; the claim, artifact link and digest prefix are listed |
| D6 | Submit again from the same wallet | Error: one contribution per wallet |
| D7 | Run the assessment before the deadline | Error: assessment not open |
| D8 | Run the assessment after the deadline with a full roster | A round identifier appears and the allocation rows total `100.00%` |
| D9 | Open a proposed project | The challenge form appears and the confirmation panel shows `0 / n confirmed` |

## E. Consent and sealing

| # | Action | Expected observation |
| --- | --- | --- |
| E1 | Choose **Confirm current round** without a wallet | Nothing is signed; the status asks for a connection |
| E2 | Confirm from one wallet | The row reads *Confirmed the current round*; the count increments |
| E3 | Withdraw the confirmation | The row reads *Confirmation withdrawn*; the count decrements |
| E4 | Seal with an incomplete set of confirmations | Error: all contributor approvals required |
| E5 | Seal with unanimous confirmation | The state reads `finalized` and the fact grid shows a final decision hash |
| E6 | Reopen the project from the registry | The desk re-derives the same hash; a mismatch would stop the interface |

## F. Samples and MetaMask

| # | Action | Expected observation |
| --- | --- | --- |
| G1 | Choose **New board** with an empty form | Every field is empty; a Samples row lists three **Load sample** buttons and **Clear form** |
| G2 | Choose **Load sample · Release audit** | Title, objective, three criteria, challenge window, submission deadline and a two-line roster are filled; the status line reports how many empty fields were completed |
| G3 | Type a title, then load a different sample | Your title is kept — only fields that were still empty change |
| G4 | Choose **Clear form** | All fields return to empty; no board is created and nothing is signed |
| G5 | Submit while a placeholder wallet is still in the roster | Error asking to replace the placeholder with an address you control |
| G6 | Open the desk where MetaMask is unavailable | The header reads `MetaMask not found`; connecting reports that MetaMask with chain 61999 is required |
| G7 | Choose **Add Studionet network** | MetaMask asks to add or switch to chain 61999 with RPC `https://studio.genlayer.com/api` and symbol `GEN` |
| G8 | Choose **Connect MetaMask** | MetaMask asks for approval; the header shows the shortened account and `studionet · 61999` |
| G9 | Confirm the roster from a second MetaMask account | The second wallet signs its own contribution and its own confirmation |
| G10 | Complete one full write from start to finish | MetaMask shows only the network add/switch prompt and the transaction signature — no Snap approval, no GenLayer plugin prompt, no second extension |
| G11 | Run `node --test tests/wallet.test.mjs` | 4 tests pass, including one asserting that a Snap request never reaches the wallet |

## G. Network safety

| # | Action | Expected observation |
| --- | --- | --- |
| F1 | Switch the wallet to another chain and attempt any write | The desk refuses to sign and reports the chain mismatch |
| F2 | Reload the page | The address is restored and identity is verified again |
| F3 | Run `node scripts/verify-live.mjs` | Explorer and chain agree with the deployment record |

Record anything that differs from these expectations in
`deployments/status.json` rather than adjusting the expectation.
