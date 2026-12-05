import { deployment, networkLabel, shortAddress } from "../lib/config";
import type { Desk } from "../lib/useDesk";

interface Row {
  action: string;
  kind: "Read" | "Write";
  purpose: string;
  precondition: string;
}

const SURFACE: Row[] = [
  {
    action: "Read contract version",
    kind: "Read",
    purpose: "Confirms the linked address runs this schema before any state is shown.",
    precondition: "None",
  },
  {
    action: "List projects",
    kind: "Read",
    purpose: "Returns one page of project identifiers in creation order.",
    precondition: "Page size between 1 and 50",
  },
  {
    action: "Read project",
    kind: "Read",
    purpose: "Returns the full project record, its commitments and its state.",
    precondition: "Known project identifier",
  },
  {
    action: "Read assessment round",
    kind: "Read",
    purpose: "Returns a round receipt with verdict, allocation and evidence snapshots.",
    precondition: "Known round identifier",
  },
  {
    action: "Open project",
    kind: "Write",
    purpose: "Stores the roster, objective, three rubric criteria and the deadline window.",
    precondition: "Two to five distinct wallets, deadlines inside protocol limits",
  },
  {
    action: "Register contribution",
    kind: "Write",
    purpose: "Attaches one claim and one pinned artifact to the submitting wallet.",
    precondition: "Roster member, collecting state, before the submission deadline",
  },
  {
    action: "Run assessment",
    kind: "Write",
    purpose: "Executes the rubric consensus and stores a verifiable round receipt.",
    precondition: "Every roster member has contributed, deadline reached",
  },
  {
    action: "Raise challenge",
    kind: "Write",
    purpose: "Records counterevidence against one allocation and opens the dispute state.",
    precondition: "Proposed or disputed state, inside the challenge window",
  },
  {
    action: "Record confirmation",
    kind: "Write",
    purpose: "Confirms or withdraws a contributor's approval of the current round.",
    precondition: "Proposed state, current round, before the confirmation deadline",
  },
  {
    action: "Seal decision",
    kind: "Write",
    purpose: "Requires unanimous confirmation and stores the final decision hash.",
    precondition: "Challenge closed, all contributors confirmed",
  },
  {
    action: "Close stalled project",
    kind: "Write",
    purpose: "Recovers a project whose windows lapsed or exhausted its round budget.",
    precondition: "Resolution deadline passed or three rounds recorded",
  },
];

export default function ContractSurface({ desk }: { desk: Desk }) {
  const active = desk.address || deployment.contract;

  return (
    <section className="page-zone t-zone-dark" id="contract">
      <div className="t-shell">
        <div className="zone-head">
          <div>
            <div className="t-kicker">Contract surface · eleven entry points</div>
            <h2>
              What the desk <span>calls</span>
            </h2>
            <p>
              The same eleven entry points the contract exposes, with the
              precondition each one enforces. Reads are verifiable without a
              wallet; every write is re-checked against stored state after
              finalization.
            </p>
          </div>
          <span className="badge is-neutral">
            {deployment.version} · {deployment.status.replace("-", " ")}
          </span>
        </div>

        <div style={{ overflowX: "auto", marginBottom: 44 }}>
          <table className="spec-table">
            <thead>
              <tr>
                <th scope="col">Action</th>
                <th scope="col">Type</th>
                <th scope="col">Purpose</th>
                <th scope="col">Precondition</th>
              </tr>
            </thead>
            <tbody>
              {SURFACE.map((row) => (
                <tr key={row.action}>
                  <td>{row.action}</td>
                  <td className="kind">{row.kind}</td>
                  <td>{row.purpose}</td>
                  <td className="t-muted">{row.precondition}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        <div className="panel">
          <div className="panel-head">
            <h3>Address configuration</h3>
            <span className={`badge${active ? " is-live" : " is-warn"}`}>
              {active ? "Address resolved" : "No address set"}
            </span>
          </div>
          <dl className="facts" style={{ marginTop: 0 }}>
            <div>
              <dt>Active contract</dt>
              <dd className="is-mono">{active || "awaiting deployment"}</dd>
            </div>
            <div>
              <dt>Network</dt>
              <dd className="is-mono">{networkLabel()}</dd>
            </div>
            <div>
              <dt>Resolution order</dt>
              <dd>Build variable, then the connection panel, then the deployment record</dd>
            </div>
            <div>
              <dt>Deployment record</dt>
              <dd className="is-mono">deployments/active.json</dd>
            </div>
            <div>
              <dt>Source commit</dt>
              <dd className="is-mono">
                {deployment.sourceCommit ? deployment.sourceCommit.slice(0, 18) + "…" : "not recorded"}
              </dd>
            </div>
            <div>
              <dt>Explorer</dt>
              <dd>
                {active ? (
                  <a
                    className="tx-link"
                    href={desk.explorerUrl("address", active)}
                    target="_blank"
                    rel="noopener noreferrer"
                  >
                    Open {shortAddress(active)}
                  </a>
                ) : (
                  "available once deployed"
                )}
              </dd>
            </div>
          </dl>
          <p className="t-muted" style={{ fontSize: 14, lineHeight: 1.7, marginTop: 18 }}>
            One file decides which contract the desk talks to. Update the address
            there, rebuild, and every screen, script and verification step
            follows it — no component holds a hard-coded address.
          </p>
        </div>
      </div>
    </section>
  );
}
