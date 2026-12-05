import { useState } from "react";
import type { Desk } from "../lib/useDesk";

const FILTERS = [
  { key: "all", label: "All" },
  { key: "collecting", label: "Collecting" },
  { key: "proposed", label: "Proposed" },
  { key: "disputed", label: "Disputed" },
  { key: "inconclusive", label: "Inconclusive" },
  { key: "finalized", label: "Finalized" },
  { key: "closed", label: "Closed" },
];

function stateTone(state: string): string {
  if (state === "disputed" || state === "inconclusive") return " is-warn";
  if (state === "finalized") return "";
  return "";
}

function stamp(value: unknown): string {
  const seconds = Number(value);
  if (!Number.isFinite(seconds) || seconds <= 0) return "not set";
  return new Date(seconds * 1000).toLocaleString();
}

export default function Registry({ desk }: { desk: Desk }) {
  const [filter, setFilter] = useState("all");
  const visible = desk.items.filter(
    (p) => filter === "all" || String(p.state) === filter
  );

  return (
    <section className="task-zone" id="registry">
      <div className="t-shell">
        <div className="zone-head">
          <div>
            <div className="t-kicker">Registry · paged on-chain read</div>
            <h2>
              Project <span>Registry</span>
            </h2>
            <p>
              Every project the contract has recorded, read directly from chain
              state and re-verified against its commitment hash before it is
              shown. Nothing on this page is stored locally.
            </p>
          </div>
          <div style={{ display: "grid", gap: 10, justifyItems: "end" }}>
            <span className="t-kicker">
              {desk.address ? "Contract linked" : "Contract not linked"}
            </span>
              <button
                className="t-secondary"
                type="button"
                disabled={desk.busy || !desk.adapter}
                onClick={() => void desk.applyAddress(desk.address)}
              >
                Refresh registry
              </button>
          </div>
        </div>

        <div className="panel" style={{ marginBottom: 34 }}>
          <div className="panel-head">
            <h3>Connection</h3>
            <span className={`badge${desk.adapter ? " is-live" : " is-neutral"}`}>
              {desk.adapter ? "Reader ready" : "Awaiting address"}
            </span>
          </div>
          <div className="form-grid two">
            <label className="field">
              <span>Contract address</span>
              <input
                value={desk.field}
                onChange={(event) => desk.setField(event.target.value)}
                placeholder="0x…"
                spellCheck={false}
                autoComplete="off"
              />
              <span className="hint">
                Replace it in the deployment record once, or paste any other
                deployment here — the desk re-reads version and schema before
                showing state.
              </span>
            </label>
            <div className="field">
              <span>Actions</span>
              <div style={{ display: "flex", gap: 10, flexWrap: "wrap" }}>
                <button
                  className="t-primary"
                  type="button"
                  disabled={desk.busy}
                  onClick={() => void desk.applyAddress(desk.field)}
                >
                  Use contract
                </button>
                <button
                  className="t-secondary"
                  type="button"
                  disabled={desk.busy || !desk.adapter}
                  onClick={() => void desk.connect()}
                >
                  Connect MetaMask
                </button>
                <button
                  className="t-secondary"
                  type="button"
                  disabled={desk.busy}
                  onClick={() => void desk.addNetwork()}
                >
                  Add Studionet network
                </button>
              </div>
              <span className="hint">
                Reads work without a wallet. Every write is signed by the MetaMask
                account on chain {desk.deployment.chainId} — use Add Studionet
                network if the wallet is elsewhere. MetaMask only: no Snap, no
                GenLayer plugin, no second wallet.
              </span>
            </div>
          </div>

          <div
            className={`status-line${desk.status.tone === "error" ? " is-error" : desk.status.tone === "ok" ? " is-live" : ""}`}
            style={{ marginTop: 18 }}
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

          {desk.tx ? (
            <div className="actions" style={{ marginTop: 14 }}>
              <a
                className="t-secondary tx-link"
                href={desk.explorerUrl("tx", desk.tx.hash)}
                target="_blank"
                rel="noopener noreferrer"
              >
                Follow transaction {desk.tx.hash.slice(0, 18)}…
              </a>
              <button
                className="t-secondary"
                type="button"
                disabled={desk.busy}
                onClick={() => void desk.resume()}
              >
                Check pending transaction
              </button>
            </div>
          ) : null}
        </div>

        <div className="task-controls" aria-label="Registry filters">
          <div className="filter-row">
            {FILTERS.map((entry) => (
              <button
                key={entry.key}
                type="button"
                className={`filter-button${filter === entry.key ? " is-active" : ""}`}
                onClick={() => setFilter(entry.key)}
              >
                {entry.label}
              </button>
            ))}
          </div>
          <div className="filter-row">
            <button
              className="filter-button"
              type="button"
              disabled={desk.busy || desk.page === 0}
              onClick={() => void desk.gotoPage(desk.page - 1)}
            >
              ‹ Previous
            </button>
            <button
              className="filter-button"
              type="button"
              disabled={desk.busy}
              onClick={() => void desk.gotoPage(desk.page + 1)}
            >
              Next ›
            </button>
          </div>
        </div>

        {!desk.adapter ? (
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
                <rect x="3" y="3" width="18" height="18" />
                <path d="M3 9h18M9 21V9" />
              </svg>
            </span>
            <h3>No contract linked</h3>
            <p>
              Paste the address of a deployed contract in the connection panel
              above. The desk verifies the contract version, then lists real
              projects page by page.
            </p>
          </div>
        ) : visible.length === 0 ? (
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
                <path d="M4 6h16M4 12h16M4 18h10" />
              </svg>
            </span>
            <h3>Nothing on this page</h3>
            <p>
              The current page holds no projects for the selected state. Step
              through the pages, clear the filter, or open the workspace to
              record the first project for your roster.
            </p>
            <div className="actions" style={{ justifyContent: "center" }}>
              <button
                className="t-primary"
                type="button"
                onClick={() => desk.setCreating(true)}
              >
                New board
              </button>
            </div>
          </div>
        ) : (
          <div className="task-grid">
            {visible.map((project) => {
              const config = (project.config || {}) as Record<string, unknown>;
              const state = String(project.state);
              const roster = (config.roster as string[]) || [];
              const rounds = (project.round_ids as string[]) || [];
              return (
                <button
                  key={String(project.id)}
                  type="button"
                  className={`task-card${desk.project?.id === project.id ? " is-selected" : ""}`}
                  onClick={() => void desk.openProject(String(project.id))}
                >
                  <div className="task-card-head">
                    <span className="t-id">
                      {String(project.id).slice(0, 14)}…
                    </span>
                    <span className={`t-frequency${stateTone(state)}`}>{state}</span>
                  </div>
                  <h3>{String(config.title)}</h3>
                  <p>{String(config.objective)}</p>
                  <div className="task-card-meta">
                    <span className="t-chip">{roster.length} contributors</span>
                    <span className="t-chip is-neutral">
                      {rounds.length} assessment round{rounds.length === 1 ? "" : "s"}
                    </span>
                    <span className="t-chip is-neutral">
                      Closes {stamp(config.submission_deadline)}
                    </span>
                  </div>
                  <div className="task-card-foot">
                    <span className="task-points">
                      {project.final_hash ? "Decision sealed" : "Open workspace"}
                    </span>
                    <span className="task-action" aria-hidden="true">
                      Open
                    </span>
                  </div>
                </button>
              );
            })}
          </div>
        )}
      </div>
    </section>
  );
}
