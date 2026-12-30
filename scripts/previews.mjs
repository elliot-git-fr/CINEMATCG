// Optional local build step. Only the two poster choices used in the album.
import { readFile, writeFile } from "node:fs/promises";
import { execFile } from "node:child_process";
import { promisify } from "node:util";
import sharp from "sharp";
const run = promisify(execFile);
const films = (
  await Promise.all(
    ["sample", "opening"].map(async (name) =>
      JSON.parse(await readFile("data/" + name + ".json", "utf8")),
    ),
  )
).flat();
const paths = [...new Set(films.flatMap((f) => f.posters.slice(0, 2)))];
const width = 112,
  height = 168,
  columns = 12,
  rows = Math.ceil(paths.length / columns);
const tiles = [],
  lookup = {};
let next = 0;
async function worker() {
  while (next < paths.length) {
    const i = next++,
      path = paths[i];
    if (!/^\/[a-zA-Z0-9_-]+\.jpg$/.test(path))
      throw Error("Invalid poster path");
    for (const size of ["w185", "w342", "w500"]) {
      try {
        const { stdout } = await run(
          "curl",
          [
            "-fsS",
            "--max-time",
            "15",
            "https://image.tmdb.org/t/p/" + size + path,
          ],
          { encoding: "buffer", maxBuffer: 3000000 },
        );
        const input = await sharp(stdout)
          .resize(width, height)
          .png()
          .toBuffer();
        tiles.push({
          input,
          left: (i % columns) * width,
          top: Math.floor(i / columns) * height,
        });
        lookup[path] = i;
        break;
      } catch (error) {
        if (size === "w500") console.warn(path, error.message);
      }
    }
  }
}
await Promise.all(Array.from({ length: 6 }, worker));
if (!tiles.length) throw Error("No posters available");
await sharp({
  create: {
    width: columns * width,
    height: rows * height,
    channels: 3,
    background: "#191917",
  },
})
  .composite(tiles)
  .webp({ quality: 72 })
  .toFile("public/album.webp");
await writeFile(
  "data/previews.json",
  JSON.stringify(
    {
      columns,
      rows,
      paths: paths.map((p) => (lookup[p] === undefined ? null : p)),
    },
    null,
    2,
  ) + "\n",
);
console.log(tiles.length, paths.length);
