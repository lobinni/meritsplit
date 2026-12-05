import grain from "../assets/paper-grain.jpg";
import { deployment, networkLabel } from "../lib/config";
import type { Desk } from "../lib/useDesk";

interface Step {
  title: string;
  body: string;
  meta: Array<[string, string]>;
}

const STEPS: Step[] = [
  {
    title: "Point the desk at your deployment",
    body: "Publish the contract, then write its address into the deployment record. Every screen, script and verification step reads that one value, so a redeployment never means editing components.",
    meta: [
      ["Where the address lives", "deployments/active.json"],
      ["Fallback overrides", "Build variable, then the connection panel"],
      ["After changing it", "Rebuild and reload the desk"],
    ],
  },
  {
    title: "Connect a wallet on the target chain",
    body: "Reads work without a wallet. Writing needs a browser wallet pointed at the same chain id the contract recorded at creation — the desk refuses to sign if the wallet drifts to another network.",
    meta: [
      ["Network", networkLabel()],
      ["Reads", "Available without a wallet"],
      ["Writes", "Wallet signature required"],
    ],
  },
  {
    title: "Open a project with your real roster",
    body: "List the actual contributor wallets, one per line, together with the objective and the three rubric criteria. The roster is fixed at creation and cannot be edited later, so use the addresses that will really take part.",
    meta: [
      ["Roster size", "Two to five distinct wallets"],
      ["Rubric", "Three criteria, weighted 40 · 40 · 20"],
      ["Submission window", "Two minutes to seven days"],
    ],
  },
  {
    title: "Register contributions with pinned artifacts",
    body: "Each contributor submits their own claim together with an immutable artifact address and the digest of its bytes. Publish the artifact first, then hash exactly the bytes you uploaded — a branch address or a changed file will not verify.",
    meta: [
      ["Required per claim", "Claim, https address, SHA-256"],
      ["Who may submit", "Roster members only, once each"],
      ["Local hashing", "Available in the contribution form"],
    ],
  },
  {
    title: "Assess, challenge and confirm",
    body: "Run the assessment once every contribution is registered. Roster members may raise one challenge each during the challenge window, then each wallet confirms or withdraws its approval of the current round.",
    meta: [
      ["Assessment rounds", "Up to three per project"],
      ["Challenge window", "Two minutes to one day"],
      ["Confirmations", "Unanimous, current round only"],
    ],
  },
  {
    title: "Seal the decision and verify it",
    body: "After the challenge window closes and every contributor has confirmed, seal the decision. The desk re-reads the stored record, recomputes the decision hash independently and only then reports success.",
    meta: [
      ["Result", "Final decision hash"],
      ["Independent check", "Recomputed from stored state"],
      ["Explorer", deployment.explorer.replace("https://", "")],
    ],
  },
];

export default function LiveGuide({ desk }: { desk: Desk }) {
  const active = desk.address || deployment.contract;

  return (
    <section
      className="page-zone"
      id="guide"
      style={{
        backgroundImage: `linear-gradient(rgba(243,245,240,0.9), rgba(243,245,240,0.94)), url(${grain})`,
        backgroundSize: "cover",
        backgroundPosition: "center",
        borderTop: "1px solid var(--t-line)",
      }}
    >
      <div className="t-shell">
        <div className="zone-head">
          <div>
            <div className="t-kicker">Live contract testing · bring your own data</div>
            <h2>
              Run it <span>live</span>
            </h2>
            <p>
              This guide ships with no prefilled sample records. Every value
              below comes from your own deployment and your own artifacts, so
              the result you record is a real on-chain result rather than a
              rehearsal.
            </p>
          </div>
          <span className={`badge${active ? " is-live" : " is-warn"}`}>
            {active ? "Address ready" : "Address pending"}
          </span>
        </div>

        <div className="steps">
          {STEPS.map((step, index) => (
            <article className="step" key={step.title}>
              <div className="step-index">{String(index + 1).padStart(2, "0")}</div>
              <div>
                <h3>{step.title}</h3>
                <p>{step.body}</p>
              </div>
              <dl className="step-meta">
                {step.meta.map(([label, value]) => (
                  <div key={label}>
                    <dt>{label}</dt>
                    <dd>{value}</dd>
                  </div>
                ))}
              </dl>
            </article>
          ))}
        </div>

        <div className="panel" style={{ marginTop: 44 }}>
          <div className="panel-head">
            <h3>Record of this deployment</h3>
            <span className="badge is-neutral">{deployment.status.replace("-", " ")}</span>
          </div>
          <dl className="facts" style={{ marginTop: 0 }}>
            <div>
              <dt>Contract</dt>
              <dd className="is-mono">{active || "not deployed yet"}</dd>
            </div>
            <div>
              <dt>Schema</dt>
              <dd className="is-mono">{deployment.version}</dd>
            </div>
            <div>
              <dt>Source commit</dt>
              <dd className="is-mono">{deployment.sourceCommit || "recorded at publish time"}</dd>
            </div>
            <div>
              <dt>Deployment transaction</dt>
              <dd className="is-mono">
                {deployment.deploymentTransaction
                  ? deployment.deploymentTransaction.slice(0, 22) + "…"
                  : "recorded at publish time"}
              </dd>
            </div>
            <div>
              <dt>Source matched</dt>
              <dd>{deployment.sourceMatched ? "Confirmed against explorer" : "Not yet confirmed"}</dd>
            </div>
            <div>
              <dt>Last updated</dt>
              <dd>{deployment.updatedAt || "not yet updated"}</dd>
            </div>
          </dl>
          <div className="actions">
            <a
              className="t-secondary"
              href={`${deployment.explorer}`}
              target="_blank"
              rel="noopener noreferrer"
            >
              Open explorer
            </a>
            <button
              className="t-secondary"
              type="button"
              disabled={desk.busy || !desk.adapter}
              onClick={() => void desk.connect()}
            >
              Reconnect MetaMask
            </button>
          </div>
        </div>
      </div>
    </section>
  );
}
