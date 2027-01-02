import { createContext, useContext } from "react";
import type { Wallet } from "../data/economy";
import type { Piece, Inventory } from "../data/draw";
export const English = createContext(false);
export function useText() {
  const en = useContext(English);
  return (fr: string, eng: string) => (en ? eng : fr);
}
export const DrawContext = createContext<{
  wallet: Wallet;
  inventory: Inventory;
  open: (index: number, count: number, display?: boolean) => Promise<Piece[]>;
} | null>(null);
