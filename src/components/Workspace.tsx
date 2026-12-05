import { useState, type FormEvent } from "react";
import sampleData from "../../samples/boards.json";
import type { Desk } from "../lib/useDesk";

function stamp(value: unknown): string {
  const seconds = Number(value);
  if (!Number.isFinite(seconds) || seconds <= 0) return "not started";
  return new Date(seconds * 1000).toLocaleString();
}

function asConfig(desk: Desk): Record<string, any> {
  return ((desk.project?.config as unknown) || {}) as Record<string, any>;
}

function Facts({ desk }: { desk: Desk }) {
  const config = asConfig(desk);
  const project = desk.project as Record<string, any>;
  const entries: Array<[string, string, boolean]> = [
    ["Project identifier", String(project.id || ""), true],
    ["Owner", String(config.owner || ""), true],
    ["Contract", String(config.contract || ""), true],
    ["Schema", String(config.schema || ""), true],
    ["Submission deadline", stamp(config.submission_deadline), false],
    [
      "Challenge deadline",
      project.challenge_deadline ? stamp(project.challenge_deadline) : "not started",
      false,
    ],
    [
      "Confirmation deadline",
      project.approval_deadline ? stamp(project.approval_deadline) : "not started",
      false,
    ],
    ["Recovery deadline", stamp(project.resolution_deadline), false],
    [
      "Rubric weights",
      Array.isArray(config.rubric) ? "40 · 40 · 20 percent" : "not set",
      false,
    ],
    [
      "Final decision hash",
      project.final_hash ? String(project.final_hash) : "not sealed",
      true,
    ],
  ];
  return (
    <dl className="facts">
      {entries.map(([label, value, mono]) => (
        <div key={label}>
          <dt>{label}</dt>
          <dd className={mono ? "is-mono" : undefined}>{value}</dd>
        </div>
      ))}
    </dl>
  );
}

interface SampleBoard {
  id: string;
  name: string;
  title: string;
  objective: string;
  rubric: string[];
  challengeMinutes: number;
  submissionHours: number;
}

const EMPTY_FIELDS = {
  title: "",
  objective: "",
  roster: "",
  criterion1: "",
  criterion2: "",
  criterion3: "",
  window: "",
  deadline: "",
};

const PLACEHOLDER_ONE = "0x0000000000000000000000000000000000000001";
const PLACEHOLDER_TWO = "0x0000000000000000000000000000000000000002";

function localStamp(ms: number): string {
  const date = new Date(ms - new Date(ms).getTimezoneOffset() * 60000);
  return date.toISOString().slice(0, 16);
}

function CreateForm({ desk }: { desk: Desk }) {
  const [fields, setFields] = useState({ ...EMPTY_FIELDS });
  const boards = (sampleData as { boards: SampleBoard[] }).boards;

  const update =
    (key: keyof typeof EMPTY_FIELDS) =>
    (event: { target: HTMLInputElement | HTMLTextAreaElement }) =>
      setFields((current) => ({ ...current, [key]: event.target.value }));

  /** Fills only the fields that are still empty; nothing is submitted here. */
  const loadSample = (board: SampleBoard) => {
    const filled = (value: string) => value.trim().length > 0;
    const roster = fields.roster
      .split(/\r?\n/)
      .map((line) => line.trim())
      .filter(Boolean);
    const next = { ...fields };
    if (!filled(next.title)) next.title = board.title;
    if (!filled(next.objective)) next.objective = board.objective;
    if (!filled(next.criterion1)) next.criterion1 = board.rubric[0] || "";
    if (!filled(next.criterion2)) next.criterion2 = board.rubric[1] || "";
    if (!filled(next.criterion3)) next.criterion3 = board.rubric[2] || "";
    if (!filled(next.window)) next.window = String(board.challengeMinutes);
    if (!filled(next.deadline)) {
      next.deadline = localStamp(Date.now() + board.submissionHours * 3600 * 1000);
    }
    if (!filled(next.roster)) {
      const first = desk.account || PLACEHOLDER_ONE;
      const second = PLACEHOLDER_TWO;
      next.roster = roster.length ? roster.join("\n") : `${first}\n${second}`;
    }
    const count = (Object.keys(EMPTY_FIELDS) as Array<keyof typeof EMPTY_FIELDS>).filter(
      (key) => !filled(fields[key]) && filled(next[key])
    ).length;
    setFields(next);
    desk.say(
      `Sample "${board.name}" loaded: ${count} empty field${count === 1 ? "" : "s"} filled. ` +
        "Review the roster, replace the placeholder wallet, then open the board.",
      "ok"
    );
  };

  const clearForm = () => {
    setFields({ ...EMPTY_FIELDS });
    desk.say("Form cleared. No board has been created.", "idle");
  };

  const submit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const roster = fields.roster
      .split(/\r?\n/)
      .map((line) => line.trim())
      .filter(Boolean);
    const rubric = [fields.criterion1, fields.criterion2, fields.criterion3].map((line) =>
      line.trim()
    );
    const deadline = Math.floor(new Date(fields.deadline).getTime() / 1000);
    const challengeSeconds = Number(fields.window) * 60;
    const now = Math.floor(Date.now() / 1000);

    if (!fields.title.trim() || fields.title.trim().length > 100) {
      desk.say("A title between 1 and 100 characters is required.", "error");
      return;
    }
    if (!fields.objective.trim() || fields.objective.trim().length > 1200) {
      desk.say("An objective between 1 and 1200 characters is required.", "error");
      return;
    }
    if (roster.length < 2 || roster.length > 5) {
      desk.say("A board needs between two and five contributor wallets.", "error");
      return;
    }
    if (roster.some((line) => !/^0x[0-9a-fA-F]{40}$/.test(line))) {
      desk.say("Every roster line must be a full 0x wallet address.", "error");
      return;
    }
    if (roster.some((line) => /^0x0{40}$/i.test(line))) {
      desk.say("The zero address cannot be a contributor.", "error");
      return;
    }
    if (new Set(roster.map((line) => line.toLowerCase())).size !== roster.length) {
      desk.say("The roster contains a duplicate wallet.", "error");
      return;
    }
    if (roster.some((line) => PLACEHOLDER_ONE === line || PLACEHOLDER_TWO === line)) {
      desk.say(
        "The roster still contains a placeholder wallet. Replace it with an address you control.",
        "error"
      );
      return;
    }
    if (rubric.some((line) => !line || line.length > 240)) {
      desk.say("All three rubric criteria are required, up to 240 characters.", "error");
      return;
    }
    if (!Number.isFinite(deadline) || deadline < now + 120 || deadline > now + 604800) {
      desk.say(
        "The submission deadline must fall between two minutes and seven days from now.",
        "error"
      );
      return;
    }
    if (challengeSeconds < 120 || challengeSeconds > 86400) {
      desk.say("The challenge window must be between two minutes and one day.", "error");
      return;
    }

    void desk.createProject({
      title: fields.title.trim(),
      objective: fields.objective.trim(),
      roster,
      rubric,
      submissionDeadline: deadline,
      challengeSeconds,
    });
  };

  return (
    <form className="panel" onSubmit={submit}>
      <div className="panel-head">
        <h3>New attribution board</h3>
        <button className="t-secondary" type="button" onClick={() => desk.setCreating(false)}>
          Cancel
        </button>
      </div>

      <div
        style={{
          border: "1px solid var(--t-line)",
          background: "#dff3eb75",
          padding: "16px 18px",
          marginBottom: 22,
        }}
      >
        <div style={{ display: "flex", gap: 10, alignItems: "center", flexWrap: "wrap" }}>
          <span className="t-kicker" style={{ color: "var(--t-accent-dark)" }}>
            Samples · fill the empty fields
          </span>
          {boards.map((board) => (
            <button
              key={board.id}
              type="button"
              className="t-secondary"
              disabled={desk.busy}
              onClick={() => loadSample(board)}
            >
              Load sample · {board.name}
            </button>
          ))}
          <button type="button" className="t-secondary" onClick={clearForm}>
            Clear form
          </button>
        </div>
        <p className="t-muted" style={{ margin: "12px 0 0", fontSize: 13, lineHeight: 1.6 }}>
          A sample only completes fields you have left empty: title, objective, the three
          rubric criteria, the challenge window, the submission deadline and an empty
          roster. Nothing is written to chain until you choose Open board, and the roster
          placeholder must be replaced with a wallet you control.
        </p>
      </div>

      <div className="form-grid">
        <div className="form-grid two">
          <label className="field">
            <span>Board title</span>
            <input
              name="title"
              maxLength={100}
              required
              value={fields.title}
              onChange={update("title")}
              placeholder="Release readiness audit"
            />
          </label>
          <label className="field">
            <span>Submission deadline</span>
            <input
              name="deadline"
              type="datetime-local"
              required
              value={fields.deadline}
              onChange={update("deadline")}
            />
          </label>
        </div>
        <label className="field">
          <span>Objective</span>
          <textarea
            name="objective"
            rows={2}
            maxLength={1200}
            required
            value={fields.objective}
            onChange={update("objective")}
            placeholder="What the roster is being credited for, in one paragraph."
          />
        </label>
        <label className="field">
          <span>Contributor wallets · one per line</span>
          <textarea
            name="roster"
            rows={3}
            required
            value={fields.roster}
            onChange={update("roster")}
            placeholder={"0x…\n0x…"}
            spellCheck={false}
          />
          <span className="hint">
            Two to five distinct wallets. Every one of them signs in with MetaMask and must
            confirm the current round before the decision can be sealed. Load a sample to
            start from your connected wallet, then replace the placeholder line.
          </span>
        </label>
        <div className="form-grid two">
          <label className="field">
            <span>Criterion one · 40%</span>
            <input
              name="criterion1"
              maxLength={240}
              required
              value={fields.criterion1}
              onChange={update("criterion1")}
            />
          </label>
          <label className="field">
            <span>Criterion two · 40%</span>
            <input
              name="criterion2"
              maxLength={240}
              required
              value={fields.criterion2}
              onChange={update("criterion2")}
            />
          </label>
        </div>
        <div className="form-grid two">
          <label className="field">
            <span>Criterion three · 20%</span>
            <input
              name="criterion3"
              maxLength={240}
              required
              value={fields.criterion3}
              onChange={update("criterion3")}
            />
          </label>
          <label className="field">
            <span>Challenge window · minutes</span>
            <input
              name="window"
              type="number"
              min={2}
              max={1440}
              required
              value={fields.window}
              onChange={update("window")}
            />
          </label>
        </div>
        <div className="actions">
          <button className="t-primary" type="submit" disabled={desk.busy}>
            Open board
          </button>
          <span className="t-muted" style={{ fontSize: 13, alignSelf: "center" }}>
            Opening a board stores configuration only; it holds no funds.
          </span>
        </div>
      </div>
    </form>
  );
}

function Allocation({ desk }: { desk: Desk }) {
  if (!desk.round) {
    return (
      <div className="panel">
        <div className="panel-head">
          <h3>Allocation</h3>
          <span className="badge is-neutral">No consensus assessment</span>
        </div>
        <p className="t-muted" style={{ margin: 0, fontSize: 14, lineHeight: 1.7 }}>
          Once every contribution is registered and the submission deadline has
          passed, run the assessment to store a round receipt with a verdict and
          a basis-point allocation for each contributor.
        </p>
      </div>
    );
  }

  const assessment = (desk.round.assessment || {}) as Record<string, any>;
  const rows = (assessment.allocation as Array<Record<string, any>>) || [];

  return (
    <div className="panel">
      <div className="panel-head">
        <h3>Allocation</h3>
        <span
          className={`badge${assessment.verdict === "scored" ? " is-live" : " is-warn"}`}
        >
          {String(assessment.verdict)} · {String(assessment.reason)}
        </span>
      </div>
      {rows.length === 0 ? (
        <p className="t-muted" style={{ margin: 0, fontSize: 14 }}>
          This round produced no allocation; the sources could not be verified.
        </p>
      ) : (
        rows.map((row) => (
          <div className="allocation-row" key={String(row.address)}>
            <span>{String(row.address)}</span>
            <strong>{(Number(row.basis_points) / 100).toFixed(2)}%</strong>
            <div className="bar">
              <i style={{ width: `${Number(row.basis_points) / 100}%` }} />
            </div>
          </div>
        ))
      )}
    </div>
  );
}

function Consents({ desk }: { desk: Desk }) {
  const project = desk.project as Record<string, any>;
  if (project.config?.schema !== "meritsplit.v2") return null;
  return (
    <div className="panel">
      <div className="panel-head">
        <h3>Contributor confirmations</h3>
        <span className="badge">
          {desk.approvedCount} / {desk.rows.length} confirmed
        </span>
      </div>
      <p className="t-muted" style={{ margin: "0 0 16px", fontSize: 14 }}>
        Bound to round {String(project.round_id || "none recorded")}. Each wallet
        on the roster must confirm the current round before the decision can be
        sealed, and may withdraw up to four times.
      </p>
      <div className="stack">
        {desk.rows.map((row) => (
          <div className="item" key={String(row.author)}>
            <strong>{String(row.author)}</strong>
            <p>
              {row.approved === true
                ? "Confirmed the current round"
                : row.id
                  ? "Confirmation withdrawn"
                  : "Awaiting confirmation"}
            </p>
          </div>
        ))}
      </div>
      <div className="actions">
        <button
          className="t-primary"
          type="button"
          disabled={desk.busy || !desk.account}
          onClick={() => void desk.recordConsent(true)}
        >
          Confirm current round
        </button>
        <button
          className="t-secondary"
          type="button"
          disabled={desk.busy || !desk.account}
          onClick={() => void desk.recordConsent(false)}
        >
          Withdraw confirmation
        </button>
      </div>
    </div>
  );
}

function ContributionForm({ desk }: { desk: Desk }) {
  const [digest, setDigest] = useState("");
  const project = desk.project as Record<string, any>;

  const onFile = async (event: { target: HTMLInputElement }) => {
    const file = event.target.files?.[0];
    if (!file) return;
    setDigest(await desk.hashFile(file));
  };

  const submit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const data = new FormData(event.currentTarget);
    const url = String(data.get("url") || "").trim();
    const sha256 = String(data.get("sha256") || digest).trim();
    if (!/^https:\/\//.test(url)) {
      desk.say("The artifact must be served over https from a public host.", "error");
      return;
    }
    if (!/^[0-9a-f]{64}$/.test(sha256)) {
      desk.say("Provide the SHA-256 of the artifact, or pick the file to hash it.", "error");
      return;
    }
    void desk.submitContribution({
      claim: String(data.get("claim") || "").trim(),
      url,
      sha256,
    });
  };

  return (
    <form className="panel" onSubmit={submit}>
      <div className="panel-head">
        <h3>Register your contribution</h3>
        <span className="badge is-neutral">Open to the roster</span>
      </div>
      <div className="form-grid">
        <label className="field">
          <span>Claim</span>
          <textarea
            name="claim"
            rows={2}
            maxLength={1200}
            required
            placeholder="What you delivered, in your own words."
          />
        </label>
        <div className="form-grid two">
          <label className="field">
            <span>Pinned artifact address</span>
            <input
              name="url"
              type="url"
              required
              placeholder="https://host/path@commit"
              spellCheck={false}
            />
            <span className="hint">
              Commit-pinned, not a branch address — the contract refetches it on
              every later round.
            </span>
          </label>
          <label className="field">
            <span>SHA-256 of the artifact</span>
            <input
              name="sha256"
              maxLength={64}
              pattern="[0-9a-fA-F]{64}"
              value={digest}
              onChange={(event) => setDigest(event.target.value.toLowerCase())}
              required
              placeholder="64 hexadecimal characters"
              spellCheck={false}
            />
            <span className="hint">
              Or pick the local file and the digest is computed on your device.
            </span>
          </label>
        </div>
        <label className="field">
          <span>Hash a local file instead</span>
          <input type="file" accept=".txt,.md,.json,.py,.js,.ts,.csv" onChange={onFile} />
        </label>
        <div className="actions">
          <button className="t-primary" type="submit" disabled={desk.busy}>
            Submit contribution
          </button>
        </div>
      </div>
      <p className="t-muted" style={{ fontSize: 13, marginTop: 16 }}>
        Registered for {String(project.id)}.
      </p>
    </form>
  );
}

function ChallengeForm({ desk }: { desk: Desk }) {
  const config = asConfig(desk);
  const roster: string[] = config.roster || [];

  const submit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const data = new FormData(event.currentTarget);
    const url = String(data.get("url") || "").trim();
    const sha256 = String(data.get("sha256") || "").trim();
    if (!/^https:\/\//.test(url)) {
      desk.say("Counterevidence must be served over https from a public host.", "error");
      return;
    }
    if (!/^[0-9a-f]{64}$/.test(sha256)) {
      desk.say("Provide the SHA-256 of the counterevidence artifact.", "error");
      return;
    }
    void desk.raiseChallenge({
      target: String(data.get("target")),
      reason: String(data.get("reason") || "").trim(),
      url,
      sha256,
    });
  };

  return (
    <form className="panel" onSubmit={submit}>
      <div className="panel-head">
        <h3>Challenge the allocation</h3>
        <span className="badge is-warn">One per contributor</span>
      </div>
      <div className="form-grid">
        <div className="form-grid two">
          <label className="field">
            <span>Target contributor</span>
            <select name="target" required defaultValue={roster[0] || ""}>
              {roster.map((wallet) => (
                <option key={wallet} value={wallet}>
                  {wallet}
                </option>
              ))}
            </select>
          </label>
          <label className="field">
            <span>Counterevidence SHA-256</span>
            <input
              name="sha256"
              maxLength={64}
              pattern="[0-9a-fA-F]{64}"
              required
              placeholder="64 hexadecimal characters"
              spellCheck={false}
            />
          </label>
        </div>
        <label className="field">
          <span>Reason</span>
          <textarea
            name="reason"
            rows={2}
            maxLength={1200}
            required
            placeholder="Why the proposed share understates or overstates this contributor."
          />
        </label>
        <label className="field">
          <span>Counterevidence address</span>
          <input
            name="url"
            type="url"
            required
            placeholder="https://host/path@commit"
            spellCheck={false}
          />
        </label>
        <div className="actions">
          <button className="t-primary" type="submit" disabled={desk.busy}>
            Register challenge
          </button>
        </div>
      </div>
    </form>
  );
}

export default function Workspace({ desk }: { desk: Desk }) {
  const project = desk.project as Record<string, any> | null;
  const config = asConfig(desk);
  const state = String(project?.state || "");

  return (
    <section className="task-zone" id="workspace">
      <div className="t-shell">
        <div className="zone-head">
          <div>
            <div className="t-kicker">Workspace · one project at a time</div>
            <h2>
              Decision <span>desk</span>
            </h2>
            <p>
              Open a project to inspect its commitments, run the assessment,
              record confirmations and seal the decision. Every panel below is
              rendered from verified chain state.
            </p>
          </div>
          <div style={{ display: "flex", gap: 10, flexWrap: "wrap" }}>
            <button
              className="t-secondary"
              type="button"
              disabled={desk.busy}
              onClick={() => desk.setCreating(true)}
            >
              New board
            </button>
            {project ? (
              <button
                className="t-secondary"
                type="button"
                onClick={desk.closeProject}
              >
                Close workspace
              </button>
            ) : null}
          </div>
        </div>

        <div
          className={`status-line${desk.status.tone === "error" ? " is-error" : desk.status.tone === "ok" ? " is-live" : ""}`}
          style={{ marginBottom: 22 }}
          role="status"
        >
          <svg
            width="16"
            height="16"
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth="2"
            style={{ marginTop: 3, flex: "none" }}
            aria-hidden="true"
          >
            <circle cx="12" cy="12" r="9" />
            <path d="M12 8h.01M11 12h1v4h1" />
          </svg>
          <span>{desk.status.text}</span>
        </div>

        {desk.creating ? (
          <CreateForm desk={desk} />
        ) : !project ? (
          <div className="empty-state">
            <span className="empty-glyph" aria-hidden="true">
              <svg
                width="24"
                height="24"
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="1.6"
              >
                <path d="M4 19V5M4 19h16" />
                <path d="M8 15l4-6 3 3 4-7" />
              </svg>
            </span>
            <h3>No project open</h3>
            <p>
              Pick a project from the registry above, or open a new one for your
              own roster. The desk never invents a workspace: until a project is
              read from chain, this panel stays empty.
            </p>
            <div className="actions" style={{ justifyContent: "center" }}>
              <button
                className="t-primary"
                type="button"
                onClick={() => desk.setCreating(true)}
              >
                New board
              </button>
              <a className="t-secondary" href="#registry">
                Go to registry
              </a>
            </div>
          </div>
        ) : (
          <div style={{ display: "grid", gap: 0 }}>
            <div className="panel">
              <div className="section-head">
                <div>
                  <span className="t-kicker">{String(project.id)}</span>
                  <h3
                    style={{
                      fontFamily: "var(--font-display)",
                      fontSize: "clamp(30px, 3.4vw, 46px)",
                      letterSpacing: "-0.05em",
                      margin: "10px 0 0",
                      fontWeight: 800,
                    }}
                  >
                    {String(config.title)}
                  </h3>
                </div>
                <span
                  className={`badge${state === "disputed" || state === "inconclusive" ? " is-warn" : state === "finalized" ? " is-live" : ""}`}
                >
                  {state}
                </span>
              </div>
              <p className="t-muted" style={{ margin: "14px 0 0", lineHeight: 1.7 }}>
                {String(config.objective)}
              </p>
              <Facts desk={desk} />
              <div className="actions">
                <button
                  className="t-primary"
                  type="button"
                  disabled={desk.busy || !["collecting", "disputed", "inconclusive"].includes(state)}
                  onClick={() => void desk.runAssessment()}
                >
                  Run assessment
                </button>
                <button
                  className="t-secondary"
                  type="button"
                  disabled={desk.busy || !desk.account || state !== "proposed"}
                  onClick={() => void desk.finalize()}
                >
                  Seal decision
                </button>
                <button
                  className="t-secondary"
                  type="button"
                  disabled={desk.busy || !desk.account || ["finalized", "closed"].includes(state)}
                  onClick={() => void desk.recover()}
                >
                  Close stalled project
                </button>
                <button
                  className="t-secondary"
                  type="button"
                  disabled={desk.busy}
                  onClick={desk.exportPack}
                >
                  Export evidence pack
                </button>
              </div>
            </div>

            <Allocation desk={desk} />
            <Consents desk={desk} />

            <div className="panel">
              <div className="panel-head">
                <h3>Contributions</h3>
                <span className="badge is-neutral">
                  {
                    ((config.roster as string[]) || []).filter((wallet) =>
                      ((desk.project?.contributions as Array<Record<string, any>>) || []).some(
                        (item) => item.author === wallet
                      )
                    ).length
                  }{" "}
                  of {((config.roster as string[]) || []).length} registered
                </span>
              </div>
              <div className="stack">
                {((config.roster as string[]) || []).map((wallet) => {
                  const item = ((desk.project?.contributions as Array<Record<string, any>>) || []).find(
                    (entry) => entry.author === wallet
                  );
                  return (
                    <div className="item" key={wallet}>
                      <strong>{wallet}</strong>
                      <p>{item ? String(item.claim) : "Awaiting contribution"}</p>
                      {item ? (
                        <a
                          href={String(item.url)}
                          target="_blank"
                          rel="noopener noreferrer"
                        >
                          Pinned artifact · digest {String(item.sha256).slice(0, 18)}…
                        </a>
                      ) : null}
                    </div>
                  );
                })}
              </div>
            </div>

            {state === "collecting" && <ContributionForm desk={desk} />}
            {(state === "proposed" || state === "disputed") && (
              <ChallengeForm desk={desk} />
            )}
          </div>
        )}
      </div>
    </section>
  );
}
