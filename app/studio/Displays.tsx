import { series } from "../../art/tokens";
import { Opening } from "../../art/Opening";
import { DisplayBox } from "../../art/DisplayBox";
import { Frame } from "../../art/Frame";
import { useText } from "../../art/context";
import { displayQuote, displaySize } from "../../data/display";
import type { Config, Film } from "../../data/model";
export function Displays({
  back,
  films,
  config,
  selected,
}: {
  back: boolean;
  films: Film[];
  config: Config;
  selected?: number;
}) {
  const t = useText();
  return (
    <div className="dxGrid">
      {series.map((s, index) => {
        const { retail, cost } = displayQuote(index, 0);
        return (
          <Opening
            key={index}
            index={index}
            config={config}
            films={films}
            display
            autoOpen={selected === index}
            trigger={(open) => (
              <button
                className="dxEntry"
                onClick={open}
                aria-label={
                  t("Voir le display ", "View display ") +
                  s.name +
                  " · " +
                  displaySize +
                  " boosters · " +
                  cost +
                  " Frames"
                }
              >
                <DisplayBox index={index} back={back} />
                <div className="dxDetails">
                  <small>
                    {displaySize} boosters · 1{" "}
                    {t("exclusive", "exclusive card")}
                  </small>
                  <small>
                    <s>{retail}</s>　−20 %
                  </small>
                </div>
                <div className="dxDetails">
                  <strong>{s.name}</strong>
                  <Frame amount={cost} />
                </div>
              </button>
            )}
          />
        );
      })}
    </div>
  );
}
