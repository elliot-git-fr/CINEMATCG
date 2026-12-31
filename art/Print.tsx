import { brand, series } from "./tokens";
const repeat = (n: number, draw: (i: number) => React.ReactNode) =>
  Array.from({ length: n }, (_, i) => <g key={i}>{draw(i)}</g>);
export function MarkPaths() {
  return (
    <g fill="none" stroke="currentColor" strokeWidth="4.3">
      {repeat(3, (i) => (
        <path
          d={`M44 ${3 + i * 6.6}H22a${19 - i * 6.6} ${19 - i * 6.6} 0 0 0 0 ${38 - i * 13.2}H44`}
        />
      ))}
    </g>
  );
}
export function Mark({ variant = 0 }: { variant?: number }) {
  return (
    <svg viewBox="0 0 48 44" width="1.15em" fill="currentColor" aria-hidden>
      {variant === 0 ? (
        <MarkPaths />
      ) : variant === 1 ? (
        repeat(4, (i) => (
          <path transform={`translate(${i * 10} 0)`} d="M1 41V12L9 3V32Z" />
        ))
      ) : (
        repeat(8, (i) => (
          <path
            transform={`rotate(${i * 45} 24 22)`}
            d="M24 1L36 6 28 14 17 14Z"
          />
        ))
      )}
    </svg>
  );
}
export function Motif({ index }: { index: number }) {
  return (
    <img
      width="100%"
      className="motif"
      src={"/motif" + index + ".svg"}
      alt=""
    />
  );
}
export function Print({ index: i, back }: { index: number; back: boolean }) {
  const s = series[i];
  return (
    <div className="print">
      <div className="signature">
        <Mark />
        {brand}
      </div>
      <div className="micro">CINEMA TRADING CARDS</div>
      {back ? (
        <div className="reverse">
          <b>SÉRIE 0{i + 1}</b>
          <h3>{s.name}</h3>
          <Motif index={i} />
          <p>
            ÉDITION CINÉMA
            <br />
            COLLECTION • VOL. 01
          </p>
          <div className="barcode" />
          CT—01 / 0{i + 1}
        </div>
      ) : (
        <>
          <Motif index={i} />
          <div className="packTitle">{s.name}</div>
          <div className="serial">SÉRIE 0{i + 1}</div>
        </>
      )}
      <div className="registration">
        +<span /> <Mark /> <span />+
      </div>
    </div>
  );
}
