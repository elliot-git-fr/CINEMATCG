"use client";
import { useEffect, useRef, useState } from "react";
import { Print } from "./Print";
import { series } from "./tokens";
const teeth = Array.from({ length: 121 }, (_, j) => j);
const outline =
  "polygon(" +
  [
    ...teeth.map((j) => j / 1.2 + "% " + (j % 2) * 0.47 + "%"),
    "99.5% 7%",
    "99.1% 47%",
    "99.6% 94%",
    ...teeth.map((j) => 100 - j / 1.2 + "% " + (100 - (j % 2) * 0.47) + "%"),
    ".6% 94%",
    ".95% 58%",
    ".5% 7%",
  ].join(",") +
  ")";
export function Booster({
  index,
  back = false,
  bare = false,
}: {
  index: number;
  back?: boolean;
  bare?: boolean;
}) {
  const s = series[index];
  const pack = useRef<HTMLDivElement>(null);
  const key = [index, back, bare].join("-");
  const [ready, setReady] = useState("");
  const [failed, setFailed] = useState("");
  useEffect(() => {
    const el = pack.current!;
    let stale = false;
    // Decode the very elements used for painting, including both texture layers.
    const layers = [...el.querySelectorAll("img")].map((img) => img.decode());
    const fonts = bare
      ? []
      : [
          '800 24px "Archivo Variable"',
          '16px "IBM Plex Mono"',
          ...(index === 3 || index === 5 ? ['32px "Bodoni Moda"'] : []),
        ].map((font) => document.fonts.load(font, "Cinétype SÉRIE"));
    Promise.all([...layers, ...fonts]).then(
      () => {
        if (!stale) setReady(key);
      },
      () => {
        if (!stale) setFailed(key);
      },
    );
    return () => {
      stale = true;
    };
  }, [key, index, bare]);
  if (failed === key)
    return <div className="pack missing">Visuel indisponible</div>;

  return (
    <div
      ref={pack}
      aria-busy={ready !== key}
      className={"pack p" + index}
      style={{ background: s.base, color: s.ink, clipPath: outline }}
    >
      {!bare && <Print index={index} back={back} />}
      {back && <div className="fold" />}
      <img className="foil" src={"/foil" + index + ".webp"} alt="" />
      <img className="grain" src="/grain.webp" alt="" />
      <div className="glare" />
    </div>
  );
}
