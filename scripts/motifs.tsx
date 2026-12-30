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
function ShootingStar() {
  const night = "#24123f";
  return (
    <g stroke="none">
      {repeat(98, (j) => (
        <circle
          cx={random(j) * 350 - 175}
          cy={random(j + 122) * 290 - 145}
          r={random(j + 17) * 1.6 + 0.5}
          fill="#fff5db"
          opacity={random(j + 11) * 0.8}
        />
      ))}
      {["#63d5da", "#fff2b0", "#ffa64f", "#ff636a", "#d174d9"].map(
        (color, j) => (
          <path
            key={color}
            fill={color}
            d={`M-163 ${116 + j * 5} Q-108 ${-93 + j * 26} 30 ${-90 + j * 23} L30 ${-65 + j * 23} Q-108 ${-65 + j * 26} -163 ${122 + j * 5}`}
          />
        ),
      )}
      <g
        transform="translate(38 -25) rotate(12)"
        stroke={night}
        strokeWidth="6"
        strokeLinejoin="round"
      >
        <path
          fill="#ffd061"
          d="M-10 -106 Q0 -128 12 -105 L43 -52 L106 -45 Q131 -42 112 -22 L68 22 L77 83 Q80 107 57 96 L0 68 L-57 96 Q-80 107 -77 83 L-68 22 L-112 -22 Q-131 -42 -106 -45 L-43 -52Z"
        />
        <path
          fill="#fff6c1"
          stroke="none"
          d="M-100 -34L-37 -45L0 -103L-29 -36Z"
        />
        <path
          fill="#f69745"
          stroke="none"
          d="M-68 87L0 48L65 82L58 17L111 -33L64 22L74 85Q76 101 60 93L0 64Z"
        />
        {[-20, 31].map((x) => (
          <g key={x} transform={`translate(${x} -19)`} stroke="none">
            <ellipse rx="10" ry="20" fill={night} />
            <path d="M11 -12L-1 -5L11 -1Z" fill="#ffd061" />
          </g>
        ))}
        <path
          d="M-24 19Q3 35 36 11Q12 65 -24 19Z"
          fill={night}
          strokeWidth="3"
        />
        <path d="M-8 30Q3 24 17 31Q5 40 -8 30Z" stroke="none" fill="#ff7566" />
        <path
          d="M-30 20l9 -5M30 8l10 5"
          strokeLinecap="round"
          strokeWidth="4"
        />
        <g fill="#ff825c" stroke="none">
          <ellipse cx="-43" cy="9" rx="12" ry="6" />
          <ellipse cx="53" cy="4" rx="11" ry="6" />
        </g>
      </g>
      {[
        [-125, -74, 15],
        [-61, -126, 9],
        [121, -109, 12],
        [144, 72, 16],
        [-16, 119, 14],
        [-80, 88, 9],
        [66, 133, 6],
        [-160, 0, 6],
      ].map(([x, y, r], j) => (
        <path
          key={j}
          transform={`translate(${x} ${y}) scale(${r / 10})`}
          fill={j % 3 === 0 ? "#ffe17b" : "#fff7e2"}
          d="M0 -16Q1 -1 11 0Q1 1 0 16Q-1 1 -11 0Q-1 -1 0 -16"
        />
      ))}
    </g>
  );
}
function Paris() {
  const blue = "#112e62",
    paper = "#fff1d5",
    red = "#ee493e";
  return (
    <g stroke="none">
      <defs>
        <clipPath id="medallion">
          <circle r="144" />
        </clipPath>
      </defs>
      <circle r="151" stroke={paper} strokeWidth="1.5" />
      <g clipPath="url(#medallion)">
        <circle r="144" fill={paper} />
        <circle r="102" cy="-16" cx="30" fill={red} />
        {repeat(24, (j) => (
          <path
            d={`M-160 ${-53 + j * 6}h320`}
            stroke={paper}
            strokeWidth={j * 0.16}
          />
        ))}
        {repeat(25, (j) => {
          const h = 48 + random(j + 28) * 41;
          return (
            <g transform={`translate(${-160 + j * 13} ${h})`} fill={blue}>
              <path d="M0 0L3 -9H11L14 0V120H0ZM8 -14h2v8H8Z" />
              {repeat(4, (k) => (
                <path
                  d={`M3 ${k * 8 + 3}h2v4H3ZM9 ${k * 8 + 3}h2v4H9Z`}
                  fill={paper}
                />
              ))}
            </g>
          );
        })}
        <g fill={blue} transform="translate(-18 -8)">
          <path d="M-3 -124H3Q7 -8 75 110H49C30 62 -30 62 -49 110H-75Q-7 -8 -3 -124Z" />
          <path d="M-2 -151H2V-122H-2ZM-7 -125H7V-120H-7ZM-25 -14H25V-9H-25ZM-48 48H48V55H-48Z" />
          <path d="M0 -65L-10 -16H10ZM-11 -7H11L27 45H-27Z" fill={paper} />
          <path
            d="M-12 -7L19 19L-27 46M12 -7L-19 19L27 46M-21 19H21"
            stroke={blue}
            strokeWidth="3"
          />
          {[-1, 1].map((s) => (
            <path
              key={s}
              transform={`scale(${s} 1)`}
              d="M42 57L33 66L49 69L42 77L56 80L48 88"
              stroke={paper}
              strokeWidth="2"
            />
          ))}
        </g>
        <path d="M-160 105Q0 68 160 110V155H-160Z" fill={blue} />
        <path
          d="M-150 120Q-40 116 156 37L160 120Q-40 148 -150 130Z"
          fill={paper}
        />
        <path
          d="M-140 123Q-40 119 156 49L160 104Q-40 143 -140 128Z"
          fill={blue}
        />
        {repeat(22, (j) => (
          <g
            transform={`translate(${137 - 15 * j} ${63 + j * 5.25 - j * j * 0.091}) rotate(-17) scale(${1 - j * 0.038})`}
            fill={paper}
          >
            <rect width="8" height="5" />
            <rect y="36" width="8" height="5" />
            <rect y="9" width="13" height="23" fill={red} />
          </g>
        ))}
      </g>
      <g fill={blue}>
        {[
          [-93, -58, 1],
          [-69, -80, 0.68],
          [77, -99, 0.78],
        ].map(([x, y, r]) => (
          <path
            key={x}
            transform={`translate(${x} ${y}) scale(${r})`}
            d="M-18 -5Q-4 -5 0 1Q7 -7 20 -8Q6 -4 0 7Q-5 -2 -18 -5"
          />
        ))}
      </g>
    </g>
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
      {i === 4 ? (
        <ShootingStar />
      ) : i === 5 ? (
        <Paris />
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
