import { randomUUID } from "node:crypto";
import { database, digest, limited } from "./accounts";
import alternatives from "./alternatives.json";
import {
  validDraft,
  validPath,
  type Draft,
  type Subject,
} from "../data/workshop";

type Principal = { name: string; otp: string | null };
export function ownsWorkshop(user?: Principal) {
  return (
    !!user?.otp &&
    !!database()
      .prepare("SELECT 1 FROM atelier_owner WHERE name=? AND binding=?")
      .get(user.name, digest(user.otp))
  );
}
type Hit = {
  id: number;
  title: string;
  release_date?: string;
  runtime?: number;
  original_language: string;
  poster_path: string;
  backdrop_path: string;
  images?: Record<string, { file_path: string }[]>;
};
function subject(m: Hit): Subject {
  const images = (key: string, path: string) =>
    [
      ...new Set(
        [path, ...(m.images?.[key] ?? []).map((i) => i.file_path)].filter(
          validPath,
        ),
      ),
    ].slice(0, 30);
  return {
    id: m.id,
    title: m.title,
    date: m.release_date || "",
    language: m.original_language,
    runtime: m.runtime || 0,
    posters: images("posters", m.poster_path),
    backdrops: images("backdrops", m.backdrop_path),
  };
}
async function tmdb(q: string, byId: boolean) {
  const endpoint = byId
    ? "movie/" +
      q +
      "?append_to_response=images&include_image_language=fr,en,null"
    : "search/movie?query=" + encodeURIComponent(q);
  const res = await fetch(
    "https://api.themoviedb.org/3/" + endpoint + "&language=fr-FR",
    {
      headers: { Authorization: "Bearer " + process.env.TMDB_API_TOKEN },
      signal: AbortSignal.timeout(7000),
      cache: "no-store",
    },
  );
  if (!res.ok) throw Error();
  const data = await res.json();
  return (byId ? [data] : (data.results as Hit[]))
    .map(subject)
    .filter((f) => f.posters.length)
    .slice(0, 15);
}
export async function workshop(
  user: Principal | undefined,
  body: {
    op: string;
    id: string | null;
    revision: number;
    draft: Draft;
    q: string;
  },
) {
  const fail = (error: string, status: number) =>
    Response.json(
      { error },
      { status, headers: { "Cache-Control": "no-store" } },
    );
  const ok = (data: object) =>
    Response.json(data, { headers: { "Cache-Control": "no-store" } });
  if (!user || !ownsWorkshop(user)) return fail("forbidden", 403);
  const db = database();
  if (body.op === "list") {
    const items = db
      .prepare(
        "SELECT id,revision,updated,body FROM atelier_drafts WHERE owner=? ORDER BY updated DESC",
      )
      .all(user.name)
      .map(({ body, ...r }) => ({ ...r, draft: JSON.parse(String(body)) }));
    return ok({ items, alternatives, online: !!process.env.TMDB_API_TOKEN });
  }
  if (
    typeof body.q === "string" &&
    (body.op === "search" ||
      (body.op === "detail" && /^[1-9]\d{0,9}$/.test(body.q))) &&
    body.q.trim() &&
    body.q.length <= 120 &&
    process.env.TMDB_API_TOKEN
  ) {
    if (limited("atelier:search", 120)) return fail("limit", 429);
    try {
      return ok({ films: await tmdb(body.q.trim(), body.op === "detail") });
    } catch {
      return fail("tmdb", 502);
    }
  }
  if (body.op !== "save" || !validDraft(body.draft))
    return fail("invalid", 400);
  const json = JSON.stringify(body.draft);
  if (json.length > 180000) return fail("invalid", 400);
  const updated = Date.now();
  if (body.id === null && body.revision === 0) {
    const id = randomUUID();
    db.prepare("INSERT INTO atelier_drafts VALUES(?,?,1,?,?)").run(
      id,
      user.name,
      updated,
      json,
    );
    return ok({ id, revision: 1, updated });
  }
  if (typeof body.id !== "string" || !Number.isSafeInteger(body.revision))
    return fail("invalid", 400);
  const saved = db
    .prepare(
      "UPDATE atelier_drafts SET revision=revision+1,updated=?,body=? WHERE id=? AND owner=? AND revision=?",
    )
    .run(updated, json, body.id, user.name, body.revision);
  return saved.changes
    ? ok({ id: body.id, revision: body.revision + 1, updated })
    : fail("conflict", 409);
}
