// Server console only. One test grant per existing account.
import { database } from "../server/accounts";
import { today, type Wallet } from "../data/economy";
const [name, raw] = process.argv.slice(2);
const amount = Number(raw);
if (!name || !Number.isSafeInteger(amount) || amount < 1 || amount > 1000000)
  throw Error("Usage: npm run credit -- pseudo 500000");
const db = database();
db.exec("BEGIN IMMEDIATE");
try {
  if (!db.prepare("SELECT 1 FROM users WHERE name=?").get(name))
    throw Error("Compte introuvable");
  db.exec(
    "CREATE TABLE IF NOT EXISTS test_grants(name TEXT PRIMARY KEY,amount INTEGER,at INTEGER)",
  );
  const wallet = today(
    db
      .prepare("SELECT day,free,balance FROM wallets WHERE name=?")
      .get(name) as Wallet | undefined,
  );
  const granted = db
    .prepare("INSERT OR IGNORE INTO test_grants VALUES(?,?,?)")
    .run(name, amount, Date.now()).changes;
  if (granted) {
    wallet.balance += amount;
    db.prepare(
      "INSERT OR REPLACE INTO wallets(name,day,free,balance) VALUES(?,?,?,?)",
    ).run(name, wallet.day, wallet.free, wallet.balance);
  }
  db.exec("COMMIT");
  console.log({
    name,
    added: granted ? amount : 0,
    balance: wallet.balance,
    free: wallet.free,
  });
} catch (e) {
  db.exec("ROLLBACK");
  throw e;
}
