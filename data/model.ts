import type sample from "./sample.json";
export type Film = (typeof sample)[number] & { live?: boolean };
export type Config = {
  secure_base_url: string;
  poster_sizes: string[];
  backdrop_sizes: string[];
};
export function image(
  config: Config,
  path: string,
  width: number,
  wide = false,
) {
  const sizes = wide ? config.backdrop_sizes : config.poster_sizes;
  return (
    config.secure_base_url +
    (sizes.find((s) => s.startsWith("w") && Number(s.slice(1)) >= width) ||
      "original") +
    path
  );
}
export function links(f: Pick<Film, "id" | "imdb">) {
  return {
    TMDB: "https://www.themoviedb.org/movie/" + f.id,
    IMDb: "https://www.imdb.com/title/" + f.imdb + "/",
    Letterboxd: "https://letterboxd.com/tmdb/" + f.id + "/",
  };
}
