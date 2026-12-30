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
// The same disc seen directly, then curved around the central shadow.
function Horizon() {
  return (
    <>
      {repeat(175, (j) => {
        const x = random(j) * 360 - 180,
          y = random(j + 187) * 300 - 150;
        if (x * x + y * y < 125 ** 2) return null;
        return (
          <circle
            cx={x}
            cy={y}
            r={0.35 + random(j + 51) ** 4 * 1.35}
            fill="currentColor"
            stroke="none"
          />
        );
      })}
      <g transform="rotate(-13)">
        {repeat(24, (j) => {
          const r = 56 + j * 1.8 + j * j * 0.052;
          const edge = 4 + j * 0.48;
          return (
            <path
              strokeWidth={j < 4 ? 1.8 : 1.35}
              opacity={1 - j * 0.025}
              d={`M-226 -${edge} C-54 -${edge} ${-r * 0.91} -${r} 0 -${r} S54 -${edge} 226 -${edge}`}
            />
          );
        })}
        {repeat(18, (j) => {
          const r = 55 + j * 1.3 + j * j * 0.059;
          return (
            <path
              strokeWidth={j < 5 ? 1.55 : 1}
              opacity={1 - j * 0.04}
              d={`M-216 7 C-42 7 ${-r * 0.86} ${r} 0 ${r} S42 7 216 7`}
            />
          );
        })}
        <circle r="50" strokeWidth="2" />
        {repeat(15, (j) => {
          const y = -6 + j * 1.65;
          return (
            <path
              strokeWidth={j < 7 ? 1.6 : 1}
              d={`M-230 ${y * 0.54} Q0 ${y * 1.8} 230 ${y * 0.54}`}
            />
          );
        })}
        <path d="M-225 0Q-25 -5 225 0Q-25 7 -225 0" fill="currentColor" />
      </g>
    </>
  );
}

// Successive wing positions converge on one body like drawings on a light table.
function Flight() {
  return (
    <g
      transform="translate(18 -3) scale(.83) rotate(-17)"
      stroke="none"
      fill="currentColor"
    >
      {repeat(16, (j) => {
        const a = j / 15;
        const x = -76 - 114 * Math.sin(a * 1.83),
          y = -190 + 196 * a;
        return (
          <path
            d={`M33 5 C-40 ${-27 + a * 28} ${x + 86} ${y + 3} ${x} ${y} C${x + 77} ${y - 15} -36 ${-61 + a * 53} 33 5`}
          />
        );
      })}
      {repeat(14, (j) => {
        const a = j / 13;
        const x = -115 - 53 * Math.sin(a * 2.7),
          y = 50 + 103 * a;
        return (
          <path
            d={`M27 5 Q${-35 + a * 42} ${28 + 64 * a} ${x} ${y} Q${-33 + a * 42} ${39 + 64 * a} 27 5`}
          />
        );
      })}
      <path d="M-146 -31Q-59 -24 -2 -18Q35 -14 62 -31 Q100 -54 124 -38 L163 -32 L121 -24 Q94 -18 66 8 Q27 38 -34 22 L-154 63 L-58 6Z" />
      <path d="M19 -1 Q59 -12 97 -34 Q66 -8 19 -1" fill={series[4].base} />
      <circle cx="106" cy="-35" r="3" fill={series[4].base} />
      <path d="M126 -130Q127 -104 142 -104Q127 -103 126 -78Q125 -103 110 -104Q125 -104 126 -130" />
    </g>
  );
}

// Optical repetitions of a profile, cut out of a circular projection.
function NouvelleVague() {
  return (
    <>
      <defs>
        <clipPath id="screen">
          <circle r="150" />
        </clipPath>
      </defs>
      <g clipPath="url(#screen)">
        {repeat(12, (j) => (
          <path
            transform={`translate(${j * 11 - 148} 0)`}
            strokeWidth={1.6 + j * 0.39}
            d="M-55 -165 Q59 -136 56 -56 Q54 -43 65 -29 L89 0 Q91 6 76 8 Q68 10 69 14 L74 23 Q74 27 62 29 Q74 33 69 38 L63 44 Q59 48 62 57 Q69 82 32 77 L14 75 Q-14 72 -22 108 L-33 160"
          />
        ))}
        <path
          d="M-55 -165 Q59 -136 56 -56 Q54 -43 65 -29 L89 0 Q91 6 76 8 Q68 10 69 14 L74 23 Q74 27 62 29 Q74 33 69 38 L63 44 Q59 48 62 57 Q69 82 32 77 L14 75 Q-14 72 -22 108 L-33 160 H174V-165Z"
          fill="currentColor"
        />
      </g>
    </>
  );
}
export function Motif({ index: i }: { index: number }) {
  return (
    <svg
      xmlns="http://www.w3.org/2000/svg"
      viewBox="-180 -180 360 360"
      fill="none"
      stroke="currentColor"
      className="motif"
      aria-hidden
    >
      {i === 4 ? (
        <Flight />
      ) : i === 5 ? (
        <NouvelleVague />
      ) : i === 0 ? (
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
        <Horizon />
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
