import sample from "../data/sample.json";
import type { Config, Film } from "../data/model";
type Still = { file_path: string };
type Movie = {
  id: number;
  title: string;
  original_title: string;
  release_date: string;
  runtime: number;
  genres: { name: string }[];
  overview: string;
  production_countries: { name: string }[];
  original_language: string;
  poster_path: string;
  backdrop_path: string;
  images: { posters: Still[]; backdrops: Still[] };
  external_ids: { imdb_id: string };
  credits: { crew: { job: string; name: string }[] };
};
async function api<T>(path: string): Promise<T> {
  const res = await fetch("https://api.themoviedb.org/3/" + path, {
    headers: { Authorization: "Bearer " + process.env.TMDB_API_TOKEN },
    next: { revalidate: 86400 },
    signal: AbortSignal.timeout(6000),
  });
  if (!res.ok) throw Error("TMDB " + res.status);
  return res.json();
}
const paths = (cover: string, all: Still[]) =>
  Array.from(new Set([cover, ...all.map((i) => i.file_path)].filter(Boolean)));
async function load(f: Film): Promise<Film> {
  try {
    const m = await api<Movie>(
      "movie/" +
        f.id +
        "?language=fr-FR&append_to_response=images,external_ids,credits&include_image_language=fr,en,null," +
        f.language,
    );
    if (m.id !== f.id || m.external_ids.imdb_id !== f.imdb) return f;
    const posters = paths(m.poster_path, m.images.posters);
    if (!posters.length) return f;
    return {
      ...f,
      title: m.title,
      french: m.title,
      original: m.original_title,
      date: m.release_date,
      runtime: m.runtime,
      genres: m.genres.map((g) => g.name).join(", "),
      overview: m.overview || f.overview,
      director:
        m.credits.crew
          .filter((c) => c.job === "Director")
          .map((c) => c.name)
          .join(", ") || f.director,
      countries: m.production_countries.map((c) => c.name).join(", "),
      language: m.original_language,
      posters,
      backdrops: paths(m.backdrop_path, m.images.backdrops),
      live: true,
    };
  } catch {
    return f;
  }
}
export const localEdition = {
  films: sample,
  config: {
    secure_base_url: "https://image.tmdb.org/t/p/",
    poster_sizes: ["w185", "w342", "w500", "w780"],
    backdrop_sizes: ["w300", "w780", "w1280"],
  },
  error: false,
};
export async function catalogue() {
  if (!process.env.TMDB_API_TOKEN) return localEdition;
  const fallback = { ...localEdition, error: true };
  try {
    const { images } = await api<{ images: Config }>("configuration");
    const { secure_base_url, poster_sizes, backdrop_sizes } = images;
    const films = await Promise.all(sample.map(load));
    return {
      films,
      config: { secure_base_url, poster_sizes, backdrop_sizes },
      error: films.some((f) => !f.live),
    };
  } catch {
    return fallback;
  }
}
