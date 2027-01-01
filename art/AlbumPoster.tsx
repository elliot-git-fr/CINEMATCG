import { useEffect, useRef, type SyntheticEvent } from "react";
import { artwork, holoProof, sceneRows, stillFor } from "../data/covers";
import sample from "../data/sample.json";
import atlas from "../data/previews.json";
import { image, type Config } from "../data/model";

const editions = new Map(sample.map((film) => [film.id, film]));
const cells = new Map(atlas.paths.map((path, i) => [path, i]));
type Entry = {
  film: { id: number; posters: string[]; title: string };
  finish: number;
  qty: number;
};
const pathOf = (r: Entry) => artwork(r.film, r.finish);
const locked = (r: Entry) => r.finish === 4 && !r.qty;
const local = (path: string) => "/details" + path.replace(/\.jpg$/, ".webp");

export function crop(r: Entry, miniature = false): React.ReactNode {
  const scene = r.finish !== 4 && stillFor(r.film.id);
  const path = pathOf(r),
    i = scene ? scene.index : cells.get(path);
  const columns = scene ? 12 : atlas.columns,
    rows = scene ? sceneRows : atlas.rows;
  if (i === undefined) {
    const edition = miniature && r.finish === 4 && editions.get(r.film.id);
    return edition ? crop({ ...r, film: edition }) : null;
  }
  const proof = miniature && r.finish === 3 ? holoProof(path) : undefined;
  return (
    <span
      aria-hidden="true"
      className="albumCrop"
      style={{
        backgroundImage: proof
          ? "url(/scenes.webp)," + proof
          : scene
            ? "url(/scenes.webp)"
            : undefined,
        backgroundSize:
          columns * 100 + "% " + rows * 100 + "%" + (proof ? ",100% 100%" : ""),
        backgroundPosition:
          ((i % columns) * 100) / (columns - 1) +
          "% " +
          (Math.floor(i / columns) * 100) / (rows - 1) +
          "%" +
          (proof ? ",center" : ""),
      }}
    />
  );
}

// Never replace a visible layer before the next image has decoded.
async function decoded(event: SyntheticEvent<HTMLImageElement>) {
  const img = event.currentTarget;
  try {
    await img.decode();
  } catch {
    if (!img.naturalWidth) return;
  }
  if (img.isConnected) img.dataset.ready = "";
}
type Level = "grid" | "reading" | "book" | "zoom";
// A live TMDB poster can change. Keep the local edition underneath until it decodes.
export function albumPoster(r: Entry, level: Level, config: Config) {
  const path = pathOf(r);
  const thumb = crop(r);
  const edition = !thumb && r.finish === 4 && editions.get(r.film.id);
  const fallback = edition ? crop({ ...r, film: edition }) : null;
  if (locked(r))
    return thumb ?? fallback ?? <span className="albumCrop unavailable" />;
  if (level === "grid" && (thumb || fallback)) return thumb ?? fallback;
  const priority = level === "book" || level === "zoom";
  const source = thumb ? local(path) : image(config, path, 500);
  return (
    <>
      {thumb ?? fallback}
      <img
        key={source}
        className="progressive"
        alt={r.film.title}
        loading={priority ? "eager" : "lazy"}
        decoding="async"
        fetchPriority={priority ? "high" : "low"}
        src={source}
        onLoad={decoded}
        onError={(e) => {
          const img = e.currentTarget;
          if (thumb && !img.dataset.retry) {
            img.dataset.retry = "true";
            img.src = image(config, path, 500);
          }
        }}
      />
      {level === "zoom" && (
        <img
          className="progressive originalPoster"
          alt=""
          aria-hidden="true"
          loading="eager"
          decoding="async"
          fetchPriority="high"
          src={config.secure_base_url + "original" + path}
          onLoad={decoded}
        />
      )}
    </>
  );
}

// A short dwell avoids prefetching a whole row as the pointer crosses the grid.
export function usePosterIntent() {
  const timer = useRef<number | undefined>(undefined);
  const cancel = () => window.clearTimeout(timer.current);
  useEffect(() => cancel, []);
  return (r: Entry) => {
    const path = pathOf(r);
    if (locked(r) || (r.finish === 4 && !cells.has(path))) return {};
    function warm() {
      cancel();
      const connection = (
        navigator as Navigator & {
          connection?: { saveData?: boolean; effectiveType?: string };
        }
      ).connection;
      if (connection?.saveData || connection?.effectiveType?.includes("2g"))
        return;
      const img = new Image();
      img.fetchPriority = "low";
      img.src = local(path);
      void img.decode().catch(() => {});
    }
    return {
      onPointerEnter: (e: React.PointerEvent) => {
        cancel();
        if (e.pointerType === "mouse")
          timer.current = window.setTimeout(warm, 130);
      },
      onPointerLeave: cancel,
      onPointerDown: warm,
      onFocus: warm,
      onBlur: cancel,
    };
  };
}
