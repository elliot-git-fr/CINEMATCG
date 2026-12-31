// Server console only. Pin the existing MFA enrollment, never a future signup.
import { database, digest } from "../server/accounts";
const db = database();
const name = process.argv[2]?.trim().toLowerCase();
if (!name) throw Error("npm run atelier -- pseudo");
db.exec("BEGIN IMMEDIATE");
try {
  const account = db.prepare("SELECT otp FROM users WHERE name=?").get(name);
  if (!account?.otp)
    throw Error("Compte absent ou double authentification inactive");
  const result = db
    .prepare(
      "INSERT INTO atelier_owner VALUES(1,?,?) ON CONFLICT(slot) DO UPDATE SET binding=excluded.binding WHERE name=excluded.name",
    )
    .run(name, digest(String(account.otp)));
  if (!result.changes) throw Error("Un autre compte possède déjà cet atelier");
  db.exec("COMMIT");
  console.log("Atelier réservé à " + name);
} catch (e) {
  db.exec("ROLLBACK");
  throw e;
}
