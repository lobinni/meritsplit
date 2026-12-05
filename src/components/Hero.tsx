import type { CSSProperties } from "react";
import lattice from "../assets/hero-lattice.jpg";
import { networkLabel } from "../lib/config";

interface NodeSpec {
  key: string;
  size: string;
  delay: string;
  glyph: string;
  placement: CSSProperties;
  infoLeft?: boolean;
  title?: string;
  detail?: string;
}

const NODES: NodeSpec[] = [
  {
    key: "n1",
    size: "58px",
    delay: "0s",
    glyph: "01",
    placement: { top: "13%", left: "7%" },
    title: "Roster locked",
    detail: "Two to five wallets",
  },
  { key: "n2", size: "44px", delay: "-1.4s", glyph: "02", placement: { top: "31%", left: "16%" } },
  { key: "n3", size: "52px", delay: "-2.6s", glyph: "03", placement: { top: "67%", left: "11%" } },
  {
    key: "n4",
    size: "66px",
    delay: "-0.8s",
    glyph: "04",
    placement: { top: "18%", right: "8%" },
    infoLeft: true,
    title: "Evidence pinned",
    detail: "Digest committed",
  },
  { key: "n5", size: "46px", delay: "-3.4s", glyph: "05", placement: { top: "50%", right: "12%" } },
  {
    key: "n6",
    size: "54px",
    delay: "-4.8s",
    glyph: "06",
    placement: { top: "74%", right: "10%" },
    infoLeft: true,
    title: "Decision sealed",
    detail: "Final hash stored",
  },
  { key: "n7", size: "42px", delay: "-5.9s", glyph: "07", placement: { top: "45%", left: "3%" } },
  {
    key: "n8",
    size: "60px",
    delay: "-2.1s",
    glyph: "08",
    placement: { top: "82%", left: "26%" },
    title: "Consent recorded",
    detail: "Unanimous confirmation",
  },
];

export default function Hero() {
  return (
    <section className="t-hero t-shell" aria-labelledby="heroTitle" id="top">
      <img className="t-hero-texture" src={lattice} alt="" aria-hidden="true" />

      <div className="hero-copy">
        <div className="t-kicker">GenLayer {networkLabel()}</div>
        <h1 id="heroTitle">
          Attribution you can <span>challenge</span>
        </h1>
        <p>Collect. Assess. Challenge. Confirm. Seal.</p>
        <div className="hero-proof" aria-label="Contract surface summary">
          <span>
            <i />7 write actions
          </span>
          <span>
            <i />4 read views
          </span>
          <span>
            <i />No funds held
          </span>
        </div>
      </div>

      <div className="community-network" aria-hidden="true">
        <svg
          className="community-paths"
          viewBox="0 0 1200 680"
          preserveAspectRatio="none"
        >
          <path d="M76 92 C205 150 128 262 226 324 S104 523 204 607" />
          <path d="M1124 108 C1005 164 1088 260 984 334 S1106 502 1002 596" />
        </svg>

        {NODES.map((node) => (
          <div
            key={node.key}
            className={`community-node${node.infoLeft ? " info-left" : ""}`}
            style={
              {
                "--node-size": node.size,
                "--node-delay": node.delay,
                ...node.placement,
              } as CSSProperties
            }
          >
            <span className="node-glyph">{node.glyph}</span>
            {node.title ? (
              <span className="community-info">
                <strong>{node.title}</strong>
                <small>{node.detail}</small>
              </span>
            ) : null}
          </div>
        ))}
      </div>

      <div className="hero-corner-meta">
        <span>Bounded round history</span>
        <span>UTC</span>
        <span>Live network</span>
      </div>
    </section>
  );
}
