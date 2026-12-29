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
  return (
    <div
      className={"pack p" + index}
      style={{ background: s.base, color: s.ink, clipPath: outline }}
    >
      {!bare && <Print index={index} back={back} />}
      {back && <div className="fold" />}
      <div
        className="foil"
        style={{ backgroundImage: "url(/foil" + index + ".webp)" }}
      />
      <div className="grain" />
      <div className="glare" />
    </div>
  );
}
