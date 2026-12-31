import { finishes } from "../art/tokens";

export type Subject = {
  id: number;
  title: string;
  date: string;
  runtime: number;
  language: string;
  posters: string[];
  backdrops: string[];
};
export type Print = {
  rejected?: string[];
  caption?: boolean;
  path: string;
  x: number;
  y: number;
  status: "pending" | "yes" | "no" | "off";
};
export type Entry = { film: Subject; prints: Print[]; note: string };
export type Draft = {
  version: 1;
  title: string;
  brief: string;
  source: number | null;
  entries: Entry[];
};
export type RecordDraft = {
  id: string;
  revision: number;
  updated: number;
  draft: Draft;
};
export type Desk = {
  items: RecordDraft[];
  alternatives: Record<string, string[]>;
  online: boolean;
};
export const complete = (row: Entry) =>
  row.prints.every((p) => p.status === "yes" || p.status === "off");
export const validPath = (v: unknown): v is string =>
  typeof v === "string" && /^\/[\w-]{1,100}\.(jpg|png|webp)$/.test(v);
function short(v: unknown, n: number) {
  return typeof v === "string" && v.length <= n;
}
function validSubject(f: Subject) {
  return (
    f &&
    Number.isSafeInteger(f.id) &&
    f.id > 0 &&
    short(f.title, 240) &&
    f.title.trim() &&
    short(f.date, 12) &&
    Number.isInteger(f.runtime) &&
    f.runtime >= 0 &&
    short(f.language, 10) &&
    [f.posters, f.backdrops].every(
      (list) =>
        Array.isArray(list) && list.length <= 30 && list.every(validPath),
    ) &&
    f.posters.length > 0
  );
}
export function validDraft(d: Draft) {
  if (
    !d ||
    d.version !== 1 ||
    !short(d.title, 100) ||
    !short(d.brief, 1200) ||
    !(
      d.source === null ||
      (Number.isInteger(d.source) && d.source >= 0 && d.source < 6)
    ) ||
    !Array.isArray(d.entries) ||
    d.entries.length > 30
  )
    return false;
  const seen = new Set<number>();
  for (const e of d.entries) {
    if (
      !e ||
      !validSubject(e.film) ||
      seen.has(e.film.id) ||
      !short(e.note, 600) ||
      !Array.isArray(e.prints) ||
      e.prints.length !== finishes.length
    )
      return false;
    seen.add(e.film.id);
    if (
      !e.prints.every(
        (p) =>
          p &&
          validPath(p.path) &&
          (p.caption === undefined || typeof p.caption === "boolean") &&
          (p.rejected === undefined ||
            (Array.isArray(p.rejected) &&
              p.rejected.length <= 100 &&
              p.rejected.every(validPath))) &&
          [p.x, p.y].every((v) => Number.isInteger(v) && v >= 0 && v <= 100) &&
          ["pending", "yes", "no", "off"].includes(p.status),
      ) ||
      e.prints.every((p) => p.status === "off")
    )
      return false;
  }
  return true;
}
