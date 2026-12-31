import { referralGoals } from "./contacts";
import { eligible, keyOf, type Inventory, type Piece } from "./draw";
import { daily, rates, type Wallet } from "./economy";
import groups from "./series.json";

export type Progress = {
  day: string;
  referrals?: number;
  cards: number;
  themes: number[];
  paid: string[];
  milestones: string[];
};
export function progress(day: string, old?: Progress): Progress {
  return old?.day === day
    ? old
    : {
        day,
        cards: 0,
        referrals: old?.referrals ?? 0,
        themes: [],
        paid: [],
        milestones: old?.milestones ?? [],
      };
}
export function record(p: Progress, series: number, pieces: Piece[]) {
  p.cards += pieces.length;
  if (!p.themes.includes(series)) p.themes.push(series);
}
const sets = groups.map((ids) =>
  ids.map((id) =>
    rates.flatMap((_, finish) =>
      eligible(id, finish) ? [keyOf({ id, finish })] : [],
    ),
  ),
);
export function collectionStats(inventory: Inventory) {
  return sets.map((films) => {
    const counts = films.map(
      (keys) => keys.filter((k) => inventory[k]?.qty > 0).length,
    );
    return {
      films: counts.filter(Boolean).length,
      total: films.length,
      variants: counts.reduce((s, n) => s + n, 0),
      capacity: films.reduce((s, k) => s + k.length, 0),
    };
  });
}
export function missions(wallet: Wallet, inventory: Inventory, old?: Progress) {
  const p = progress(wallet.day, old);
  const dailyGoals = [
    { id: "visit", value: 1, target: 1 },
    { id: "open", value: p.cards > 0 ? 1 : 0, target: 1 },
    { id: "cards", value: p.cards, target: 10 },
    { id: "themes", value: p.themes.length, target: 2 },
    { id: "free", value: daily - wallet.free, target: daily },
  ].map((g) => ({
    ...g,
    amount: 10,
    done: g.value >= g.target,
    paid: p.paid.includes(g.id),
  }));
  const completed = dailyGoals.filter((g) => g.done).length;
  const bonus = {
    id: "bonus",
    value: completed,
    target: dailyGoals.length,
    amount: 50,
    done: completed === dailyGoals.length,
    paid: p.paid.includes("bonus"),
  };
  const objectives = [...dailyGoals, bonus];
  const collections = collectionStats(inventory).map((stats, i) => {
    const goals = [10, 20, stats.total, stats.capacity].map((target, index) => {
      const id = i + "-" + index;
      return {
        id,
        target,
        amount: [25, 50, 100, 250][index],
        done: (index === 3 ? stats.variants : stats.films) >= target,
        paid: p.milestones.includes(id),
      };
    });
    return { ...stats, goals };
  });
  const sponsors = referralGoals.map((g) => ({
    ...g,
    id: "ref-" + g.target,
    done: (p.referrals ?? 0) >= g.target,
    paid: p.milestones.includes("ref-" + g.target),
  }));
  const available = [
    ...objectives,
    ...sponsors,
    ...collections.flatMap((c) => c.goals),
  ]
    .filter((g) => g.done && !g.paid)
    .reduce((s, g) => s + g.amount, 0);
  return { sponsors, dailyGoals, bonus, objectives, collections, available };
}
export function claim(wallet: Wallet, inventory: Inventory, p: Progress) {
  const { sponsors, objectives, collections, available } = missions(
    wallet,
    inventory,
    p,
  );
  if (!available) throw Error("price");
  for (const goal of objectives)
    if (goal.done && !goal.paid) p.paid.push(goal.id);
  for (const set of collections)
    for (const goal of set.goals)
      if (goal.done && !goal.paid) p.milestones.push(goal.id);
  for (const g of sponsors) if (g.done && !g.paid) p.milestones.push(g.id);
  wallet.balance += available;
  return sponsors.find((g) => g.card && g.done && !g.paid)?.card;
}
