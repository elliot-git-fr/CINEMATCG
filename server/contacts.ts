import { database, limited } from "./accounts";
import { exclusive, type ContactList, type Portrait } from "../data/contacts";
export function referrals(name: string) {
  return Number(
    database()
      .prepare(
        "SELECT COUNT(*) AS n FROM referrals WHERE sponsor=? AND active=1",
      )
      .get(name)?.n,
  );
}
export function contacts(
  me: string,
  op: string,
  name: string,
): ContactList | Portrait | null {
  const db = database();
  if (op === "seen") {
    const through = Number(name);
    if (!Number.isSafeInteger(through) || through < 1) return null;
    db.prepare("DELETE FROM notices WHERE recipient=? AND id<=?").run(
      me,
      through,
    );
  } else if (op !== "list") {
    if (!name || name === me || name.length > 60) return null;
    const pair = [me, name].sort();
    const row = db
      .prepare("SELECT sender,accepted FROM contacts WHERE a=? AND b=?")
      .get(...pair);
    if (op === "view") {
      if (!row?.accepted) return null;
      const cards = db
        .prepare("SELECT code,qty FROM cards WHERE name=? AND qty>0")
        .all(name);
      const films = new Set(
        cards
          .filter((c) => c.code !== exclusive)
          .map((c) => String(c.code).split("-")[0]),
      );
      const showcase = JSON.parse(
        String(
          db.prepare("SELECT selection FROM showcase WHERE name=?").get(name)
            ?.selection ?? "[]",
        ),
      );
      return {
        name,
        films: films.size,
        variants: cards.length,
        duplicates: cards.reduce((sum, c) => sum + Number(c.qty) - 1, 0),
        showcase,
      };
    }
    if (op === "invite") {
      if (
        limited("invite:" + me, 25) ||
        row ||
        !db.prepare("SELECT 1 FROM users WHERE name=?").get(name)
      )
        return null;
      db.prepare("INSERT OR IGNORE INTO contacts VALUES(?,?,?,0)").run(
        ...pair,
        me,
      );
    } else if (op === "accept" && row?.sender === name) {
      db.prepare(
        "UPDATE contacts SET accepted=1 WHERE a=? AND b=? AND sender=?",
      ).run(...pair, name);
    } else if (op === "remove" && row) {
      db.prepare("DELETE FROM contacts WHERE a=? AND b=?").run(...pair);
    } else return null;
  }
  const list: ContactList = {
    notices: db
      .prepare(
        "SELECT id,actor,kind FROM notices WHERE recipient=? ORDER BY id DESC",
      )
      .all(me) as ContactList["notices"],
    incoming: [],
    outgoing: [],
    friends: [],
    referrals: referrals(me),
  };
  for (const r of db
    .prepare("SELECT * FROM contacts WHERE a=? OR b=? ORDER BY a,b")
    .all(me, me))
    list[
      r.accepted ? "friends" : r.sender === me ? "outgoing" : "incoming"
    ].push(String(r.a === me ? r.b : r.a));
  return list;
}
