// Optional companion to previews.mjs. Build only the detailed album images.
import { readFile, mkdir, access } from "node:fs/promises";
import { execFile } from "node:child_process";
import { promisify } from "node:util";
import sharp from "sharp";
const run = promisify(execFile);
const { paths } = JSON.parse(await readFile("data/previews.json", "utf8"));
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
    for (const size of ["w780", "w500"]) {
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
        await sharp(stdout).webp({ quality: 84 }).toFile(file);
        break;
      } catch (error) {
        if (size === "w500") throw error;
      }
    }
  }
}
await Promise.all(Array.from({ length: 5 }, worker));
