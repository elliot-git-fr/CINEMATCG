import { useState } from "react";
import { Mark } from "./Print";
import { brand } from "./tokens";
import { image, type Film, type Config } from "../data/model";
export function Poster({
  config,
  path,
  wide = false,
  alt,
  size,
}: {
  config: Config;
  path: string;
  wide?: boolean;
  alt: string;
  size: string;
}) {
  const [failed, setFailed] = useState(false);
  if (failed)
    return (
      <span role="img" aria-label={alt}>
        Visuel indisponible
      </span>
    );
  return (
    <img
      loading="lazy"
      alt={alt}
      sizes={size}
      src={image(config, path, 500, wide)}
      srcSet={(wide ? config.backdrop_sizes : config.poster_sizes)
        .filter((s) => s.startsWith("w"))
        .map((s) => config.secure_base_url + s + path + " " + s.slice(1) + "w")
        .concat(image(config, path, 9999, wide) + " 1800w")
        .join(", ")}
      onError={() => setFailed(true)}
    />
  );
}
export function Card({
  film: f,
  index,
  finish,
  back,
  config,
  poster,
  large = false,
}: {
  film: Film;
  index: number;
  finish: number;
  back: boolean;
  config: Config;
  poster: number;
  large?: boolean;
}) {
  const path =
    f.posters[poster < 0 && finish === 3 ? 1 : poster] || f.posters[0];
  const code = "CT / " + String(index + 1).padStart(3, "0");
  return (
    <div className={"card f" + finish + (back ? " back" : "")}>
      <div className="frame" />
      <div className="cardHead">
        <span>
          <Mark /> {brand}
        </span>
        {code}
      </div>
      {back ? (
        <div className="synopsis">
          <b>{f.director}</b>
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
        <div className="poster">
          <Poster
            key={path}
            config={config}
            path={path}
            alt={f.title}
            size={large ? "min(92vw, 680px)" : "(max-width: 620px) 90vw, 320px"}
          />
        </div>
      )}
      <div className="cardFoot">
        <b style={{ fontSize: f.title.length > 20 ? "4cqw" : undefined }}>
          {f.title}
        </b>
        {f.date.slice(0, 4)}
      </div>
      <div className="grain" />
      <div className="varnish" />
      <div className="holo" />
      <div className="glare" />
    </div>
  );
}
