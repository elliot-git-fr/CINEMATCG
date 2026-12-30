import { createContext, useContext } from "react";
import type { Wallet } from "../data/economy";
import type { Piece } from "../data/draw";
export const English = createContext(false);
export function useText() {
  const en = useContext(English);
  return (fr: string, eng: string) => (en ? eng : fr);
}
export const DrawContext = createContext<{
  wallet: Wallet;
  open: (index: number, count: number) => Promise<Piece[]>;
} | null>(null);
