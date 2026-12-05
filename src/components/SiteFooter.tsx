import { networkLabel } from "../lib/config";

export default function SiteFooter() {
  return (
    <footer className="t-footer">
      <div className="t-shell t-footer-inner">
        <div>
          <strong>MeritSplit Desk</strong>
          <p style={{ marginTop: 10 }}>
            Consensus allocation decisions only. No funds are held, escrowed or
            transferred by this desk. A connected wallet authenticates the
            submitter of a claim, not external authorship, and a published
            artifact is an unverified claim until its digest matches the pinned
            content.
          </p>
        </div>
        <div style={{ display: "grid", gap: 8, justifyItems: "end" }}>
          <span className="t-micro">{networkLabel()}</span>
          <span className="t-micro">Schema meritsplit.v2</span>
          <span className="t-micro">Docs and templates in English</span>
        </div>
      </div>
    </footer>
  );
}
