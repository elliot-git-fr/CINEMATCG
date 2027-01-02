import { artwork, stillFor, holoProof } from "../data/covers";
import { useText } from "./context";
import { useState, type ReactNode } from "react";
import { displaySeries } from "../data/display";
import { finishes, series } from "./tokens";
import { Mark } from "./Print";

import { image, type Film, type Config } from "../data/model";
export function Poster({
  config,
  path,
  eager = false,
  wide = false,
  alt,
  size,
}: {
  config: Config;
  path: string;
  eager?: boolean;
  wide?: boolean;
  alt: string;
  size: string;
}) {
  const [failed, setFailed] = useState(false);
  const [retry, again] = useState("");
  const t = useText();
  if (failed)
    return (
      <span role="img" aria-label={alt} className="posterFallback">
        {alt}
        <br />
        {t("Affiche indisponible", "Poster unavailable")}
      </span>
    );
  return (
    <img
      loading={eager ? "eager" : "lazy"}
      alt={alt}
      sizes={size}
      src={retry || image(config, path, 500, wide)}
      srcSet={
        retry
          ? undefined
          : (wide ? config.backdrop_sizes : config.poster_sizes)
              .filter((s) => s.startsWith("w"))
              .map(
                (s) =>
                  config.secure_base_url + s + path + " " + s.slice(1) + "w",
              )
              .concat(image(config, path, 9999, wide) + " 1800w")
              .join(", ")
      }
      onError={(e) => {
        if (retry) setFailed(true);
        else
          again(
            image(
              config,
              path,
              e.currentTarget.currentSrc.includes("/w500/") ? 342 : 500,
              wide,
            ),
          );
      }}
    />
  );
}
// Direction du cadrage liée au tirage, jamais à toutes les affiches du film.
const fullArt: Record<
  string,
  { focus?: string; low?: boolean; dark?: boolean }
> = {
  "/gEU2QniE6E77NI6lCU6MxlNBvIx.jpg": { low: true, dark: true },
  "/gajva2L0rPYkEWjzgFlBXCAVBE5.jpg": { focus: "50% 78%" },
  "/xazWoLealQwEgqZ89MLZklLZD3k.jpg": { low: true, dark: true },
  "/d5iIlFn5s0ImszYzBPb8JPIfbXD.jpg": { low: true, focus: "50% 15%" },
  "/HzrPn1gEHWixfMOvOehOTlHROo.jpg": { low: true, focus: "50% 30%" },
  "/eWdyYQreja6JGCzqHWXpWHDrrPo.jpg": { low: true, focus: "50% 20%" },
  "/8tZYtuWezp8JbcsvHYO0O46tFbo.jpg": { focus: "50% 25%" },
  "/vfrQk5IPloGg1v9Rzbh2Eg3VGyM.jpg": { low: true },
};
export function Card({
  film: f,
  index,
  finish,
  back,
  config,
  poster,
  preview,
  print,
  compact = false,
  large = false,
}: {
  film: Pick<
    Film,
    | "id"
    | "title"
    | "posters"
    | "date"
    | "language"
    | "countries"
    | "runtime"
    | "genres"
    | "overview"
  > & { director?: string };
  index: number;
  finish: number;
  back: boolean;
  config: Config;
  poster: number;
  preview?: ReactNode;
  print?: { path: string; x: number; y: number; caption?: boolean };
  compact?: boolean;
  large?: boolean;
}) {
  const full = finishes[finish] === "Full Art";
  const path =
    print?.path ??
    (full && poster >= 0
      ? f.posters[poster] || f.posters[0]
      : artwork(f, finish));
  const scene = !full && stillFor(f.id);
  const layout = full && !back ? fullArt[path] : undefined;
  const posterStyle = {
    objectPosition: print
      ? print.x + "% " + print.y + "%"
      : scene
        ? scene.focus + "% center"
        : layout?.focus,
    backgroundImage: !back && finish === 3 ? holoProof(path) : undefined,
  };
  const code =
    finish === 5
      ? "DX / " + String(index + 1).padStart(3, "0")
      : "CT / " + String(index + 1).padStart(3, "0");
  if (compact && !back)
    return (
      <div className={"card miniature f" + finish}>
        <div className="frame" />
        <div className="poster" style={posterStyle}>
          <Poster
            config={config}
            path={path}
            key={path}
            alt={f.title}
            size="110px"
          />
        </div>
      </div>
    );
  return (
    <div
      className={"card f" + finish + (back ? " back" : "")}
      style={
        finish === 5
          ? ({
              "--dx": series[displaySeries(f.id)].ink,
              "--stock": series[displaySeries(f.id)].base,
            } as React.CSSProperties)
          : undefined
      }
    >
      {finishes[finish] === "Holo" && <div className="diffraction" />}
      <div className="frame" />
      <div className="cardHead" data-low={layout?.low} data-dark={layout?.dark}>
        <span>
          <Mark />
        </span>
        {code}
      </div>
      {back ? (
        <div className="synopsis">
          <b>{f.director || f.title}</b>
          <p>
            {f.runtime} min · {f.language.toUpperCase()}
            <br />
            {f.countries}
            <br />
            {f.genres}
          </p>
          <p>
            {f.overview.length > 210
              ? f.overview.slice(0, 207).replace(/\s+\S*$/, "") + "…"
              : f.overview}
          </p>
        </div>
      ) : (
        <div className="poster" style={posterStyle}>
          {preview ??
            (scene ? (
              <img
                src={"/details" + scene.path.replace(/\.jpg$/, ".webp")}
                alt={f.title}
                loading={large ? "eager" : "lazy"}
              />
            ) : (
              <Poster
                eager={large}
                key={path}
                config={config}
                path={path}
                alt={f.title}
                size={
                  large ? "min(92vw, 680px)" : "(max-width: 620px) 90vw, 320px"
                }
              />
            ))}
          {!full && print?.caption !== false && (
            <div className="coverTitle" aria-hidden>
              <span
                style={{
                  fontSize:
                    (f.title.length <= 8
                      ? 13
                      : f.title.length <= 16
                        ? 9.8
                        : f.title.length <= 24
                          ? 8.3
                          : f.title.length <= 35
                            ? 7
                            : 5.7) + "cqw",
                }}
              >
                {f.title}
              </span>
            </div>
          )}
          {finish === 5 && <div className="dxStamp">DISPLAY　✦</div>}
          {finish === 3 && <span className="iris" aria-hidden />}
        </div>
      )}
      {(!full || back) && (
        <div className="cardFoot">
          {!back ? (
            <span>
              {f.language.toUpperCase()}　/　{f.runtime} MIN
            </span>
          ) : (
            <b
              style={{
                fontSize:
                  f.title.length > 50
                    ? "3.05cqw"
                    : f.title.length > 32
                      ? "3.5cqw"
                      : f.title.length > 20
                        ? "4cqw"
                        : undefined,
              }}
            >
              {f.title}
            </b>
          )}
          {f.date.slice(0, 4)}
        </div>
      )}
      <div className="grain" />

      <div className="glare" />
    </div>
  );
}
