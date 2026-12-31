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
// One featured film per set has one quarter of the normal draw weight.
const featured = new Set([680, 157336, 694, 238, 10681, 406]);
export const weight = (id: number) => (featured.has(id) ? 1 : 4);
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
      let ticket = random() * possible.reduce((sum, id) => sum + weight(id), 0);
      const id = possible.find((id) => (ticket -= weight(id)) < 0)!;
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

// Within one eligibility and weight class the films are interchangeable.
// Enumerate finish compositions, then follow the same weighted removals as deal.
export function filmOdds(series: number) {
  const pool = groups[series],
    rates = offers[series].rates;
  const buckets = new Map<string, number[]>();
  for (const id of pool) {
    const key = weight(id) + ":" + (ceilings[id] ?? 4);
    if (!buckets.has(key)) buckets.set(key, []);
    buckets.get(key)!.push(id);
  }
  const classes = [...buckets.values()].map((ids) => ({
    ids,
    left: ids.length,
    odds: rates.map(() => 0),
    weight: weight(ids[0]),
  }));
  const tiers: number[] = [],
    counts = rates.map(() => 0);
  function pick(slot: number, prob: number) {
    if (slot < 0) return;
    const tier = tiers[slot];
    const possible = classes.filter((c) => c.left && eligible(c.ids[0], tier));
    const total = possible.reduce((s, c) => s + c.left * c.weight, 0);
    for (const c of possible) {
      const chance = (prob * c.left * c.weight) / total;
      c.odds[tier] += chance / c.ids.length;
      c.left--;
      pick(slot - 1, chance);
      c.left++;
    }
  }
  function visit(left: number, last: number, prob: number) {
    if (!left) {
      pick(packSize - 1, prob);
      return;
    }
    for (let i = last; i < rates.length; i++) {
      if (!rates[i]) continue;
      tiers.push(i);
      counts[i]++;
      visit(left - 1, i, (prob * left * rates[i]) / (100 * counts[i]));
      counts[i]--;
      tiers.pop();
    }
  }
  visit(packSize, 0, 1);
  return new Map(
    classes.flatMap((c) => c.ids.map((id) => [id, c.odds] as const)),
  );
}
