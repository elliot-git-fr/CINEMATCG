import { renderToStaticMarkup } from "react-dom/server";
import { writeFileSync } from "node:fs";
import { series } from "../art/tokens";
const repeat = (n: number, draw: (i: number) => React.ReactNode) =>
  Array.from({ length: n }, (_, i) => <g key={i}>{draw(i)}</g>);
const random = (i: number) =>
  ((Math.imul(i + 7, 2654435761) ^ Math.imul(i * i, 1597334677)) >>> 0) /
  4294967296;
function Eye() {
  return (
    <>
      {repeat(110, (i) => {
        const y = i * 1.65;
        return (
          <path
            strokeWidth={0.4 + random(i) * 1.6}
            d={`M-180 ${y - 75} Q-10 ${-255 + y * 1.5} 180 ${y - 75} M-190 ${75 - y} Q0 ${255 - y * 1.6} 190 ${75 - y}`}
            opacity={0.12 + random(i) * 0.45}
          />
        );
      })}
      <path d="M-148 6 Q-9 -113 148 2 Q-25 119 -148 6" fill="currentColor" />
      {repeat(85, (i) => (
        <path
          d={`M-150 ${i - 40} Q-10 ${i * 2 - 92} 155 ${i - 40}`}
          stroke="#190609"
          strokeWidth={random(i) * 1.5}
        />
      ))}
      <circle r="63" fill="#130406" strokeWidth="4" />
      {repeat(305, (i) => (
        <path
          transform={`rotate(${(i * 360) / 305})`}
          d={`M0 ${22 + random(i) * 14}l${random(i) * 5} ${10 + random(i + 44) * 22}`}
          strokeWidth={0.2 + random(i + 2) * 2}
        />
      ))}
      <circle cx="-16" cy="-19" r="7" fill="currentColor" />
      {repeat(90, (i) => (
        <path
          transform={`translate(${random(i) * 356 - 178} 0)`}
          strokeWidth={random(i + 2) * 2}
          opacity={random(i + 7) * 0.6}
          d={`M0 ${-random(i + 2) * 150}v${random(i) * 230}`}
        />
      ))}
    </>
  );
}
export function Motif({ index: i }: { index: number }) {
  const id = "eclipse";
  return (
    <svg
      xmlns="http://www.w3.org/2000/svg"
      viewBox="-180 -180 360 360"
      fill="none"
      stroke="currentColor"
      className="motif"
      aria-hidden
    >
      {i === 0 ? (
        repeat(48, (j) => (
          <g transform={`rotate(${j * 7.5})`}>
            <path
              d="M0 -150 C94 -116 101 -20 38 24 C89 -29 84 -107 0 -150"
              stroke="none"
              fill="currentColor"
            />
          </g>
        ))
      ) : i === 1 ? (
        <>
          <defs>
            <radialGradient id={id} cx=".74" cy=".78" r=".8">
              <stop offset=".58" stopColor="#06132c" />
              <stop offset=".87" stopColor="#285792" />
              <stop offset=".98" stopColor="#c0ddff" />
              <stop offset="1" stopColor="white" />
            </radialGradient>
          </defs>
          {repeat(480, (j) => (
            <circle
              cx={random(j) * 360 - 180}
              cy={random(j + 501) * 360 - 180}
              r={random(j + 99) ** 5 * 1.7 + 0.22}
              fill="currentColor"
              stroke="none"
            />
          ))}
          <g transform="rotate(-27)">
            {repeat(6, (j) => (
              <ellipse
                rx={132 + j * 19}
                ry={62 + j * 8}
                strokeWidth=".8"
                opacity=".8"
              />
            ))}
            <circle r="107" fill={`url(#${id})`} strokeWidth=".6" />
            {repeat(17, (j) => (
              <path
                d={`M${-230 + j * 3} 0a${230 - j * 3} ${28 + j * 1.3} 0 0 0 ${460 - j * 6} 0`}
                strokeWidth={j % 5 === 0 ? 1.8 : 0.5}
              />
            ))}
            <circle cx="130" cy="-60" r="8" fill="currentColor" />
          </g>
        </>
      ) : i === 2 ? (
        <Eye />
      ) : (
        <>
          {repeat(12, (j) => {
            const r = 142 - j * 6;
            return (
              <path
                d={`M${-r} 148V-12a${r} ${r} 0 0 1 ${r * 2} 0V148`}
                strokeWidth={j % 4 === 0 ? 3 : 1}
              />
            );
          })}
          {repeat(61, (j) => (
            <path
              d="M0 0L-1.6 -73H1.6Z"
              fill="currentColor"
              transform={`translate(0 13) rotate(${j * 3 - 90})`}
            />
          ))}
          <circle cy="13" r="29" fill="currentColor" />
          {repeat(16, (j) => (
            <path
              strokeWidth={3 - j * 0.12}
              d={`M-72 ${17 + j * 8}h144 M${-147 + j * 19.6} 148L0 15`}
            />
          ))}
          <path d="M-150 148H150M-150 154H150" strokeWidth="3" />
        </>
      )}
    </svg>
  );
}

series.forEach((s, index) =>
  writeFileSync(
    "public/motif" + index + ".svg",
    renderToStaticMarkup(<Motif index={index} />).replaceAll(
      "currentColor",
      s.ink,
    ),
  ),
);
