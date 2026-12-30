import { offers } from "./economy";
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
// Families are nested. A film with ceiling 2 stops at Gold.
const ceilings: Record<number, number> = {};
export function eligible(id: number, finish: number) {
  return finish <= (ceilings[id] ?? 4);
}
export function roll(weights: number[], random = Math.random) {
  let n = random() * 100;
  for (const [i, w] of weights.entries()) if ((n -= w) < 0) return i;
  throw Error("Invalid distribution");
}
export function deal(series: number, random = Math.random): Piece[] {
  const pool = new Set(groups[series]);
  // Reserve scarce families first so a standard pick cannot consume a rare slot.
  const tiers = Array.from({ length: packSize }, () =>
    roll(offers[series].rates, random),
  ).sort((a, b) => b - a);
  return tiers
    .map((finish) => {
      const possible = Array.from(pool).filter((id) => eligible(id, finish));
      if (!possible.length)
        throw Error("Each active family needs at least five films");
      const id = possible[Math.floor(random() * possible.length)];
      pool.delete(id);
      return { id, finish };
    })
    .reverse();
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

// For each possible composition, rarer films leave the pool first.
// A film still available has equal odds among the remaining eligible IDs.
export function filmOdds(series: number) {
  const pool = groups[series],
    weights = offers[series].rates;
  const sizes = weights.map(
    (_, i) => pool.filter((id) => eligible(id, i)).length,
  );
  const result = new Map(pool.map((id) => [id, weights.map(() => 0)]));
  const counts = weights.map(() => 0);
  function visit(left: number, last: number, prob: number) {
    if (left) {
      for (let i = last; i < weights.length; i++) {
        if (!weights[i]) continue;
        counts[i]++;
        visit(left - 1, i, (prob * left * weights[i]) / (100 * counts[i]));
        counts[i]--;
      }
      return;
    }
    for (const [id, row] of result) {
      let remain = prob,
        removed = 0;
      for (let i = weights.length - 1; i >= 0; i--) {
        if (counts[i] && eligible(id, i)) {
          const chance = (remain * counts[i]) / (sizes[i] - removed);
          row[i] += chance;
          remain -= chance;
        }
        removed += counts[i];
      }
    }
  }
  visit(packSize, 0, 1);
  return result;
}
