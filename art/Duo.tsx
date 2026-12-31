import { useId } from "react";
import { Inspect } from "./Inspect";
import { MarkPaths } from "./Print";
export function Duo({ back = false }: { back?: boolean }) {
  const id = useId();
  return (
    <svg viewBox="0 0 630 880" className="duoArt" aria-hidden>
      <defs>
        <linearGradient id={id} x2="95%" y2="65%">
          {["#bb9672", "#fff6d8", "#bd8056", "#fbe3bb", "#9f6849"].map(
            (c, i) => (
              <stop key={c} offset={i / 4} stopColor={c} />
            ),
          )}
        </linearGradient>
      </defs>
      <rect width="630" height="880" fill="#171719" />
      <g
        fill={"url(#" + id + ")"}
        fontFamily="monospace"
        fontSize="20"
        letterSpacing="3"
      >
        <rect
          x="14"
          y="14"
          width="602"
          height="852"
          rx="18"
          stroke={"url(#" + id + ")"}
          fill="none"
        />
        {back ? (
          <>
            <text x="315" y="545" textAnchor="middle">
              CINÉTYPE · HORS SÉRIE
            </text>
            <g color="#f0d7b6" transform="translate(255 340) scale(2.5)">
              <MarkPaths />
            </g>
          </>
        ) : (
          <>
            <g color="#f0d7b6" transform="translate(38 36) scale(.765)">
              <MarkPaths />
            </g>
            <text x="590" y="61" textAnchor="end">
              HS / 001
            </text>
            <g fill="none" stroke={"url(#" + id + ")"} strokeWidth="2.4">
              {Array.from({ length: 38 }, (_, i) => (
                <ellipse
                  key={i}
                  cx="315"
                  cy="413"
                  rx={95 + i * 2.7}
                  ry="269"
                  transform={"rotate(" + (i * 3.1 - 57) + " 315 413)"}
                />
              ))}
            </g>
            <text
              x="315"
              y="765"
              fontFamily="Arial,sans-serif"
              fontSize="80"
              letterSpacing="-5"
              fontWeight="bold"
              textAnchor="middle"
            >
              Duo
            </text>
            <text x="315" y="827" textAnchor="middle">
              ÉDITION PARRAINAGE
            </text>
          </>
        )}
      </g>
    </svg>
  );
}
export function DuoTile() {
  return (
    <Inspect
      label="Duo"
      caption="HS / 001"
      quantity={1}
      tilt
      thumbnail={<Duo />}
      render={(back) => <Duo back={back} />}
    />
  );
}
