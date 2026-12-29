import { catalogue } from "../../server/tmdb";
import Studio from "./Studio";
export const dynamic = "force-dynamic";
export default async function Page() {
  return <Studio {...await catalogue()} />;
}
