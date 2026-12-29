import test from "node:test";
import assert from "node:assert/strict";
import { catalogue } from "../server/tmdb";
import sample from "../data/sample.json";
import { image } from "../data/model";
test("TMDB : secret serveur, résolution, dédoublonnage et repli individuel", async (t) => {
  const old = process.env.TMDB_API_TOKEN;
  process.env.TMDB_API_TOKEN = "test-only";
  t.after(() => {
    if (old === undefined) delete process.env.TMDB_API_TOKEN;
    else process.env.TMDB_API_TOKEN = old;
  });
  const calls: string[] = [];
  const auth: unknown[] = [];
  t.mock.method(globalThis, "fetch", async (url: string, opts: RequestInit) => {
    calls.push(url);
    auth.push(new Headers(opts.headers).get("Authorization"));
    if (url.endsWith("/configuration"))
      return Response.json({
        images: {
          secure_base_url: "https://example.org/",
          poster_sizes: ["w300", "w600"],
          backdrop_sizes: ["w780"],
        },
      });
    if (!url.includes("/movie/157336?"))
      return new Response(null, { status: 503 });
    return Response.json({
      id: 157336,
      title: "Titre localisé",
      original_title: "Interstellar",
      release_date: "2014-11-05",
      runtime: 169,
      genres: [],
      overview: "Résumé",
      production_countries: [],
      original_language: "en",
      poster_path: "/p",
      backdrop_path: "/b",
      images: {
        posters: [{ file_path: "/p" }, { file_path: "/a" }],
        backdrops: [],
      },
      external_ids: { imdb_id: sample[0].imdb },
      credits: { crew: [{ job: "Director", name: "Christopher Nolan" }] },
    });
  });
  const { films, config, error } = await catalogue();
  assert.equal(calls.length, 21);
  assert.ok(auth.every((v) => v === "Bearer test-only"));
  assert.ok(!JSON.stringify({ films, config }).includes("test-only"));
  assert.equal(films[0].title, "Titre localisé");
  assert.deepEqual(films[0].posters, ["/p", "/a"]);
  assert.equal(image(config, "/p", 400), "https://example.org/w600/p");
  assert.equal(
    image(config, "/b", 900, true),
    "https://example.org/original/b",
  );
  assert.deepEqual(films[1], sample[1]);
  assert.equal(error, true);
});
