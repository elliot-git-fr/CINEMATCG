import { series, brand } from "./tokens";
import { Mark } from "./Print";
import { useText } from "./context";
import { displaySize } from "../data/display";
import type { CSSProperties } from "react";
import "./display.css";

export function DisplayBox({
  index,
  back = false,
}: {
  index: number;
  back?: boolean;
}) {
  const s = series[index],
    t = useText(),
    code = "DX　/　0" + (index + 1);
  return (
    <div
      className="dxStage"
      aria-hidden
      style={{ "--stock": s.base, "--dx": s.ink } as CSSProperties}
    >
      <div className="dxCarton" data-back={back}>
        <div className="dxFront">
          <div className="dxLogo">
            <Mark />
            {brand}
          </div>
          <span>{code}</span>
          <img src={"/motif" + index + ".svg"} alt="" />
          <b>{s.name}</b>
          <div className="dxLine">
            <span>DISPLAY</span>
            <span>{displaySize} × 5　+　01 ✦</span>
          </div>
        </div>
        <div className="dxBack">
          <div className="dxLine">
            <Mark />
            {code}
          </div>
          <b>{s.name}</b>
          <div>
            {displaySize} {t("boosters de 5 cartes", "packs of 5 cards")}
            <br />+ 1 {t("carte exclusive", "exclusive card")}
          </div>
          <div className="dxLine">
            <div className="barcode" />
            CT—01
          </div>
        </div>
        {["dxLeft", "dxRight"].map((side) => (
          <div key={side} className={side}>
            <Mark />
            <span>{s.name}</span>
            <span>0{index + 1}</span>
          </div>
        ))}
        <div className="dxTop">
          <span>{brand}</span>
          <span>COLLECTOR　/　VOL. 01</span>
        </div>
        <div className="dxBottom" />
      </div>
    </div>
  );
}
