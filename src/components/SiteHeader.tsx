import { networkLabel } from "../lib/config";
import type { Desk } from "../lib/useDesk";

function Mark() {
  return (
    <svg
      className="t-brand-mark"
      viewBox="0 0 34 34"
      fill="none"
      aria-hidden="true"
    >
      <rect x="0.5" y="0.5" width="33" height="33" fill="#07110e" />
      <path d="M0 34 L34 0 L34 34 Z" fill="#35d5b4" />
      <path d="M0 0 L17 0 L0 17 Z" fill="#087f71" />
      <rect
        x="6.5"
        y="6.5"
        width="21"
        height="21"
        stroke="#fbfcf9"
        strokeOpacity="0.7"
      />
    </svg>
  );
}

export default function SiteHeader({ desk }: { desk: Desk }) {
  const connected = Boolean(desk.account);

  return (
    <header className="t-header">
      <div className="t-shell">
        <nav className="t-nav" aria-label="Desk navigation">
          <a className="t-brand" href="#top">
            <Mark />
            <span>
              <strong>MeritSplit Desk</strong>
              <span>Contribution attribution</span>
            </span>
          </a>

          <div className="t-nav-links">
            <a href="#registry" className="active">
              Registry
            </a>
            <a href="#contract">Contract</a>
            <a href="#guide">Live guide</a>
          </div>

          <div className="t-account-wrap">
            <button
              className="t-account"
              type="button"
              onClick={() => void desk.connect()}
              disabled={desk.busy || !desk.adapter}
            >
              <span className="dot" aria-hidden="true">
                <svg
                  width="16"
                  height="16"
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="2"
                  strokeLinecap="round"
                >
                  <path d="M3 7h14a4 4 0 0 1 0 8H7" />
                  <circle cx="17" cy="11" r="1.6" fill="currentColor" />
                </svg>
              </span>
              <span>
                <strong>
                  {desk.busy
                    ? "Working…"
                    : connected
                      ? `${desk.account.slice(0, 6)}…${desk.account.slice(-4)}`
                      : desk.hasWallet
                        ? "Connect MetaMask"
                        : "MetaMask not found"}
                </strong>
                <small>{networkLabel()}</small>
              </span>
            </button>
          </div>
        </nav>
      </div>
    </header>
  );
}
