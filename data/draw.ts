import extras from "./opening.json";
import type { Film } from "./model";

export const packSize = 5;
// TMDB ids stay stable when the catalogue switches language.
const pools = [
  [],
  [157336, 693134, 335984, 62, 348, 419704, 10681, 76341, 329],
  [348, 694, 4488, 539, 9552, 274],
  [62, 238, 539, 567, 426, 346, 147, 269],
  [129, 10681, 862, 2062, 4935, 2011],
  [194, 406, 531428, 147, 269, 77338, 2011],
];

export function draw(films: Film[], series: number) {
  const pool = [...films, ...extras];
  const options = pool
    .map((film, index) => ({ film, index }))
    .filter(({ film }) => !series || pools[series].includes(film.id));
  return Array.from({ length: packSize }, (_, finish) => {
    const [pick] = options.splice(
      Math.floor(Math.random() * options.length),
      1,
    );
    return { ...pick, finish };
  });
}
