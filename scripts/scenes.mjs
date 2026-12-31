// Cache landscape stills and build the local cover sheet.
import { readFile, writeFile, mkdir, access } from "node:fs/promises";
import { execFile } from "node:child_process";
import { promisify } from "node:util";
import sharp from "sharp";
const run = promisify(execFile);
const scenes = Object.values(
  JSON.parse(await readFile("data/scenes.json", "utf8")),
);
const paths = scenes.map((s) => s.path);
await mkdir("public/details", { recursive: true });
let next = 0;
async function worker() {
  while (next < paths.length) {
    const path = paths[next++];
    if (!path) continue;
    if (!/^\/[a-zA-Z0-9_-]+\.jpg$/.test(path))
      throw Error("Invalid poster path");
    const file = "public/details" + path.replace(".jpg", ".webp");
    if (
      await access(file).then(
        () => true,
        () => false,
      )
    )
      continue;
    for (const size of ["w1280", "w780", "original", "w500"]) {
      try {
        const { stdout } = await run(
          "curl",
          [
            "-fsS",
            "--max-time",
            "18",
            "https://image.tmdb.org/t/p/" + size + path,
          ],
          { encoding: "buffer", maxBuffer: 5000000 },
        );
        await sharp(stdout)
          .resize({ width: 1280, withoutEnlargement: true })
          .webp({ quality: 84 })
          .toFile(file);
        break;
      } catch (error) {
        if (size === "w500") throw error;
      }
    }
  }
}
await Promise.all(Array.from({ length: 8 }, worker));
const tiles = [];
const proofs = {};
const columns = 12,
  width = 112,
  height = 140;
for (const [i, { path, focus }] of scenes.entries()) {
  const file = "public/details" + path.replace(".jpg", ".webp");
  const info = await sharp(file).metadata();
  const w = Math.min(info.width, Math.round((info.height * width) / height));
  const input = await sharp(file)
    .extract({
      left: Math.round(((info.width - w) * focus) / 100),
      top: 0,
      width: w,
      height: info.height,
    })
    .resize(width, height)
    .png()
    .toBuffer();
  // An embedded first paint for Holo, independent of the atlas and detail requests.
  proofs[path] = (
    await sharp(input).resize(56, 70).webp({ quality: 60 }).toBuffer()
  ).toString("base64");
  tiles.push({
    input,
    left: (i % columns) * width,
    top: Math.floor(i / columns) * height,
  });
}
await sharp({
  create: {
    width: columns * width,
    height: Math.ceil(scenes.length / columns) * height,
    channels: 3,
    background: "#161617",
  },
})
  .composite(tiles)
  .webp({ quality: 79 })
  .toFile("public/scenes.webp");

await writeFile("data/proofs.json", JSON.stringify(proofs, null, 2) + "\n");
