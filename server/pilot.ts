import { database } from "./accounts";
import { ownsWorkshop } from "./workshop";
import { today } from "../data/economy";
import { exclusive } from "../data/contacts";
import groups from "../data/series.json";

export type Operation = "suspend" | "restore" | "revoke";
export type Snapshot = {
  at: number;
  accounts: {
    name: string;
    balance: number;
    copies: number;
    variants: number;
    sessions: number;
    blocked: number;
    mfa: number;
    provider: string | null;
  }[];
  tiers: number[];
  packs: number[];
  log: { actor: string; target: string; op: Operation; at: number }[];
};

function snapshot(): Snapshot {
  const db = database();
  const at = Date.now();
  const accounts = db
    .prepare(
      `WITH holdings AS (SELECT name,SUM(qty) copies,COUNT(*) variants FROM cards WHERE qty>0 GROUP BY name),
 activity AS (SELECT name,COUNT(*) sessions FROM sessions WHERE expires>? GROUP BY name)
 SELECT u.name, COALESCE(w.balance,?) balance, COALESCE(copies,0) copies,COALESCE(variants,0) variants,
 COALESCE(sessions,0) sessions, b.name IS NOT NULL blocked, u.otp IS NOT NULL mfa, i.provider
 FROM users u LEFT JOIN holdings USING(name) LEFT JOIN activity USING(name)
 LEFT JOIN wallets w USING(name) LEFT JOIN suspended b USING(name) LEFT JOIN identities i USING(name)
 ORDER BY u.name`,
    )
    .all(at, today().balance) as Snapshot["accounts"];
  const tiers = [0, 0, 0, 0, 0, 0, 0],
    packs = groups.map(() => 0);
  const index = new Map(
    groups.flatMap((ids, i) => ids.map((id) => [id, i] as const)),
  );
  for (const { code, n } of db
    .prepare(
      "SELECT code,SUM(qty) n FROM cards JOIN users USING(name) WHERE qty>0 GROUP BY code",
    )
    .all()) {
    if (code === exclusive) {
      tiers[6] += Number(n);
      continue;
    }
    const [id, tier] = String(code).split("-").map(Number);
    const pack = index.get(id);
    if (pack !== undefined) packs[pack] += Number(n);
    if (tier >= 0 && tier < 6) tiers[tier] += Number(n);
  }
  const log = db
    .prepare(
      "SELECT actor,target,op,at FROM pilot_log ORDER BY id DESC LIMIT 12",
    )
    .all() as Snapshot["log"];
  return { at, accounts, tiers, packs, log };
}
export function pilot(
  user: { name: string; otp: string | null } | undefined,
  op: string,
  target: string,
) {
  const reply = (data: object, status = 200) =>
    Response.json(data, {
      status,
      headers: { "Cache-Control": "private, no-store" },
    });
  if (!user || !ownsWorkshop(user)) return reply({ error: "forbidden" }, 403);
  if (op === "overview") return reply(snapshot());
  if (
    !["suspend", "restore", "revoke"].includes(op) ||
    !target ||
    target === user.name
  )
    return reply({ error: "invalid" }, 400);
  const db = database();
  db.exec("BEGIN IMMEDIATE");
  try {
    if (!db.prepare("SELECT 1 FROM users WHERE name=?").get(target))
      throw Error();
    if (op === "suspend")
      db.prepare("INSERT INTO suspended(name) VALUES(?)").run(target);
    if (
      op === "restore" &&
      !db.prepare("DELETE FROM suspended WHERE name=?").run(target).changes
    )
      throw Error();
    if (op !== "restore") {
      const removed = db
        .prepare("DELETE FROM sessions WHERE name=?")
        .run(target);
      if (op === "revoke" && !removed.changes) throw Error();
    }
    db.prepare("INSERT INTO pilot_log(actor,target,op,at) VALUES(?,?,?,?)").run(
      user.name,
      target,
      op,
      Date.now(),
    );
    db.exec("COMMIT");
  } catch {
    db.exec("ROLLBACK");
    return reply({ error: "conflict" }, 409);
  }
  return reply(snapshot());
}
