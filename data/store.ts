import { eligible, keyOf, type Inventory, type Piece } from "./draw";
import type { Wallet } from "./economy";
import groups from "./series.json";

export const prices = [50, 125, 250, 500, 1000] as const;
const catalogueIds = new Set(groups.flat());
export function purchase(
  wallet: Wallet,
  inventory: Inventory,
  piece: Piece,
  expected: unknown,
): Wallet {
  const { id, finish } = piece;
  const price = prices[finish];
  if (
    !catalogueIds.has(id) ||
    !Number.isInteger(finish) ||
    !price ||
    !eligible(id, finish) ||
    inventory[keyOf(piece)]?.qty ||
    expected !== price ||
    wallet.balance < price
  )
    throw Error("price");
  return { ...wallet, balance: wallet.balance - price };
}
