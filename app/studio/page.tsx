import { after } from "next/server";
import { catalogue, localEdition } from "../../server/tmdb";
import Studio from "./Studio";
export const dynamic = "force-dynamic";

// Keep the last edition for the lifetime of the server. No TMDB round trip on the render path.
let edition: Awaited<ReturnType<typeof catalogue>> = localEdition;
let refreshAt = 0;
let refreshing: Promise<void> | undefined;
async function refresh() {
  if (refreshing) return refreshing;
  if (Date.now() < refreshAt) return;
  refreshing = catalogue()
    .then((next) => {
      if (
        !next.error ||
        edition === localEdition ||
        next.films.some((f) => "live" in f && f.live)
      )
        edition = next;
      refreshAt = Date.now() + (next.error ? 300_000 : 86_400_000);
    })
    .finally(() => {
      refreshing = undefined;
    });
  return refreshing;
}
export default function Page() {
  const online = !!process.env.TMDB_API_TOKEN;
  if (online && Date.now() >= refreshAt) after(refresh);
  return <Studio {...(online ? edition : localEdition)} />;
}
