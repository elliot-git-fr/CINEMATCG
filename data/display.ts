import { batch, keyOf, type Inventory } from "./draw";
import { offers, type Wallet } from "./economy";

export const displaySize = 10;
export const bonusTier = 5;
// Fixed IDs keep existing editions stable if the catalogue order changes.
export const editions = [
  [550, 680, 13, 68718],
  [157336, 693134, 335984, 62],
  [346364, 694, 419430, 348],
  [238, 185, 510, 429],
  [150540, 14160, 10681, 862],
  [77338, 194, 406, 2899],
];
export function displayQuote(index: number, balance: number) {
  const retail = offers[index].price * displaySize;
  const cost = Math.round(retail * 0.8);
  return { retail, cost, missing: Math.max(0, cost - balance), free: 0 };
}
export function buyDisplay(
  wallet: Wallet,
  inventory: Inventory,
  index: number,
  expected: unknown,
  random = Math.random,
) {
  if (!Number.isInteger(index) || !editions[index]) throw Error("price");
  const { cost, missing } = displayQuote(index, wallet.balance);
  if (missing || cost !== expected) throw Error("price");
  const candidates = editions[index].map((id) => ({ id, finish: bonusTier }));
  const missingCards = candidates.filter(
    (piece) => !inventory[keyOf(piece)]?.qty,
  );
  const pool = missingCards.length ? missingCards : candidates;
  const pieces = batch(index, displaySize, random);
  pieces.push(pool[Math.floor(random() * pool.length)]);
  return { pieces, wallet: { ...wallet, balance: wallet.balance - cost } };
}
export function displaySeries(id: number) {
  return editions.findIndex((ids) => ids.includes(id));
}
