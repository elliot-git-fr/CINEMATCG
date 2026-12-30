import { createContext, useContext } from "react";
import type { Piece } from "../data/draw";
export const English = createContext(false);
export function useText() {
  const en = useContext(English);
  return (fr: string, eng: string) => (en ? eng : fr);
}
export const DrawContext = createContext<
  ((index: number, count: number) => Promise<Piece[]>) | null
>(null);
