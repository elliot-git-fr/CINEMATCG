"use client";
import { useText } from "./context";
import "./loader.css";

export function Loader({ inline = false }: { inline?: boolean }) {
  const t = useText();
  return (
    <span
      className={inline ? "ctLoader inlineLoader" : "ctLoader"}
      role="status"
      aria-label={t("Chargement", "Loading")}
    >
      <FlowMark />
    </span>
  );
}
// Each stroke travels on its own closed track. Extend the straight ends
// only at rest so adjacent strokes never cross during the handoff.
export function FlowMark() {
  return (
    <svg viewBox="0 0 48 44" aria-hidden="true">
      <g fill="none" stroke="currentColor" strokeWidth="4.3">
        {[19, 12.4, 5.8].map((r) => (
          <g key={r}>
            <path
              pathLength="100"
              strokeDasharray={`${50 + 200 / (Math.PI * r + 4)} ${50 - 200 / (Math.PI * r + 4)}`}
              d={`M26 ${22 - r}H22a${r} ${r} 0 0 0 0 ${2 * r}H26a${r} ${r} 0 0 0 0 ${-2 * r}Z`}
            />
            {[22 - r, 22 + r].map((y) => (
              <path
                key={y}
                className="rightArm"
                pathLength="18"
                strokeDasharray="18 18"
                d={`M25.5 ${y}H44`}
              />
            ))}
            {[22 - r, 22 + r].map((y) => (
              <path
                key={y}
                className="leftArm"
                pathLength="18"
                strokeDasharray="18 18"
                strokeDashoffset="18"
                d={`M22.5 ${y}H4`}
              />
            ))}
          </g>
        ))}
      </g>
    </svg>
  );
}
