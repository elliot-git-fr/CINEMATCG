import type { Inventory } from "./draw";

export const daily = 3;
export const rates = [65, 23, 8, 3, 1];
export const returns = [3, 8, 20, 50, 100, 125];
export const offers = [100, 120, 110, 100, 110, 100].map((price) => ({
  price,
  free: true,
  rates,
}));
export type Wallet = { day: string; free: number; balance: number };
export function today(old?: Wallet, now = new Date()): Wallet {
  const day = now.toISOString().slice(0, 10);
  return old?.day === day
    ? old
    : { day, free: daily, balance: old?.balance ?? 840 };
}
export function quote(wallet: Wallet, index: number, count: number) {
  const offer = offers[index];
  const free = offer.free ? Math.min(wallet.free, count) : 0;
  const cost = (count - free) * offer.price;
  return {
    free,
    cost,
    missing: Math.max(0, cost - wallet.balance),
    available:
      (offer.free ? wallet.free : 0) + Math.floor(wallet.balance / offer.price),
  };
}
export function spend(
  wallet: Wallet,
  index: number,
  count: number,
  expected?: number,
) {
  const { free, cost, missing } = quote(wallet, index, count);
  if (missing || (expected !== undefined && expected !== cost))
    throw Error("price");
  return {
    ...wallet,
    balance: wallet.balance - cost,
    free: wallet.free - free,
  };
}
export function salvage(inventory: Inventory, tiers: number[]) {
  const counts = returns.map(() => 0);
  const next = { ...inventory };
  for (const [key, entry] of Object.entries(inventory)) {
    const tier = Number(key.split("-")[1]);
    if (entry.qty > 1 && tiers.includes(tier)) {
      counts[tier] += entry.qty - 1;
      next[key] = { ...entry, qty: 1 };
    }
  }
  return {
    inventory: next,
    counts,
    credit: counts.reduce((sum, n, i) => sum + n * returns[i], 0),
  };
}
