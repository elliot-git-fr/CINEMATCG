import proofs from "./proofs.json";
import scenes from "./scenes.json";
const stills = new Map(
  Object.entries(scenes).map(([id, s], index) => [Number(id), { ...s, index }]),
);
export const sceneRows = Math.ceil(stills.size / 12);
export const stillFor = (id: number) => stills.get(id);
export function artwork(
  film: { id: number; posters: string[] },
  finish: number,
) {
  return finish === 4
    ? film.posters[1] || film.posters[0]
    : stillFor(film.id)?.path || film.posters[0];
}

export function holoProof(path: string) {
  const proof = (proofs as Record<string, string>)[path];
  return proof ? "url(data:image/webp;base64," + proof + ")" : undefined;
}
