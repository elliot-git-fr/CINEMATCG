import extras from "./opening.json";
import groups from "./series.json";
import type { Film } from "./model";

export const packSize = 5;
export type Piece = { id: number; finish: number };
export type Inventory = Record<string, { qty: number; at: number }>;
export const keyOf = ({ id, finish }: Piece) => id + "-" + finish;
export function collect(old: Inventory, pieces: Piece[]) {
  const copy = { ...old };
  for (const item of pieces) {
    const key = keyOf(item);
    copy[key] = { qty: (copy[key]?.qty || 0) + 1, at: Date.now() };
  }
  return copy;
}
export function catalogue(films: Film[]) {
  return [...films, ...extras].map((film, index) => ({
    film,
    index,
    series: groups.findIndex((ids) => ids.includes(film.id)),
  }));
}
export function deal(series: number, random = Math.random): Piece[] {
  const pool = [...groups[series]];
  return Array.from({ length: packSize }, (_, finish) => ({
    id: pool.splice(Math.floor(random() * pool.length), 1)[0],
    finish,
  }));
}
export function draw(films: Film[], series: number, pieces = deal(series)) {
  const all = catalogue(films);
  return pieces.map(({ id, finish }) => ({
    ...all.find((row) => row.film.id === id)!,
    finish,
  }));
}

export const packCounts = [1, 5, 10];
export function batch(series: number, count: number, random = Math.random) {
  if (!packCounts.includes(count)) throw new RangeError("Invalid pack count");
  return Array.from({ length: count }, () => deal(series, random)).flat();
}
