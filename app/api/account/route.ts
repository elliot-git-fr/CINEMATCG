import { palette, materials } from "../../../art/tokens";
import { buyDisplay } from "../../../data/display";
import { pilot } from "../../../server/pilot";
import { ownsWorkshop, workshop } from "../../../server/workshop";
import { purchase } from "../../../data/store";
import { contacts, referrals } from "../../../server/contacts";
import { progress, record, claim } from "../../../data/missions";
import {
  today,
  spend,
  salvage,
  returns,
  type Wallet,
} from "../../../data/economy";
import { providers } from "../../../server/social";
import { NextRequest, NextResponse } from "next/server";
import { randomBytes, randomInt } from "node:crypto";
import QRCode from "qrcode";
import {
  database,
  limited,
  cookie,
  issueSession,
  digest,
  hash,
  equal,
  enroll,
  verify,
} from "../../../server/accounts";
import { batch, packCounts, keyOf } from "../../../data/draw";
export const runtime = "nodejs";

function response(body: object, status = 200) {
  return NextResponse.json(body, {
    status,
    headers: { "Cache-Control": "no-store" },
  });
}
function fail(error = "invalid", status = 400) {
  return response({ error }, status);
}
type User = {
  name: string;
  pass: string;
  rescue: string;
  otp: string | null;
  last: number;
  lang: string;
  theme: string;
  pending?: string;
  until?: number;
};
function wallet(name: string) {
  return today(
    database()
      .prepare("SELECT day,free,balance FROM wallets WHERE name=?")
      .get(name) as Wallet | undefined,
  );
}
function playerProgress(name: string, day: string) {
  const row = database()
    .prepare("SELECT progress FROM missions WHERE name=?")
    .get(name);
  return {
    ...progress(day, row ? JSON.parse(String(row.progress)) : undefined),
    referrals: referrals(name),
  };
}
function state(u?: User) {
  if (!u) return { user: null, inventory: {} };
  const current = wallet(u.name);
  const cards = database()
    .prepare("SELECT * FROM cards WHERE name=?")
    .all(u.name);
  return {
    user: {
      provider: database()
        .prepare("SELECT provider FROM identities WHERE name=?")
        .get(u.name)?.provider,
      name: u.name,
      atelier: ownsWorkshop(u),
      mfa: !!u.otp,
      lang: u.lang,
      theme: u.theme,
    },
    wallet: current,
    progress: playerProgress(u.name, current.day),
    showcase: JSON.parse(
      String(
        database()
          .prepare("SELECT selection FROM showcase WHERE name=?")
          .get(u.name)?.selection ?? "[]",
      ),
    ),
    inventory: Object.fromEntries(
      cards.map((c) => [c.code, { qty: c.qty, at: c.at }]),
    ),
  };
}
function session(req: NextRequest) {
  const id = digest(req.cookies.get(cookie)?.value || "");
  const user = database()
    .prepare(
      "SELECT users.*,pending,until FROM users JOIN sessions USING(name) WHERE token=? AND expires>? AND NOT EXISTS (SELECT 1 FROM suspended WHERE name=users.name)",
    )
    .get(id, Date.now()) as User | undefined;
  return { id, user };
}
export function GET(req: NextRequest) {
  return response({
    ...state(session(req).user),
    providers: providers(),
    guestTestCredit: process.env.CINETYPE_TEST_FRAMES === "1",
  });
}
let hashing = 0;
export async function POST(req: NextRequest) {
  if (
    req.headers.get("content-type") !== "application/json" ||
    req.headers.get("x-cinetype") !== "1" ||
    req.headers.get("sec-fetch-site") === "cross-site"
  )
    return fail("origin", 403);
  const origin = req.headers.get("origin");
  if (
    origin &&
    (!URL.canParse(origin) ||
      (new URL(origin).host !== req.headers.get("host") &&
        new URL(origin).host !== req.headers.get("x-forwarded-host")))
  )
    return fail("origin", 403);
  const body = await req.json().catch(() => null);
  if (!body || typeof body !== "object") return fail();
  const { action, series, theme, lang } = body;
  const field = (k: string) => (typeof body[k] === "string" ? body[k] : "");
  const name = field("name").trim().toLowerCase(),
    password = field("password"),
    otp = field("otp").trim();
  const db = database();
  const { id, user } = session(req);
  const validPrefs =
    ["light", "dark", "auto"].includes(theme) && ["en", "fr"].includes(lang);
  function signed(u?: User, rescue?: string) {
    const res = response({ ...state(u), rescue });
    if (
      !issueSession(
        res,
        req,
        u?.name,
        origin?.startsWith("https:") || req.nextUrl.protocol === "https:",
      )
    )
      return fail("suspended", 403);
    return res;
  }
  if (action === "logout") return signed();
  if (action === "identity")
    return user && ownsWorkshop(user)
      ? response({ palette, materials })
      : fail("forbidden", 403);
  if (action === "pilot") return pilot(user, field("op"), name);
  if (action === "atelier") return workshop(user, body);
  if (action === "contacts") {
    if (!user) return fail("expired", 401);
    const result = contacts(user.name, field("op"), name);
    return result ? response(result) : fail("contact");
  }
  if (action === "showcase") {
    if (!user) return fail("expired", 401);
    const { selection } = body;
    const owns = db.prepare(
      "SELECT 1 FROM cards WHERE name=? AND code=? AND qty>0",
    );
    if (
      !Array.isArray(selection) ||
      selection.length > 3 ||
      new Set(selection.filter(Boolean)).size !==
        selection.filter(Boolean).length ||
      selection.some(
        (key) =>
          typeof key !== "string" || (key !== "" && !owns.get(user.name, key)),
      )
    )
      return fail();
    db.prepare(
      "INSERT INTO showcase(name,selection) VALUES (?,?) ON CONFLICT(name) DO UPDATE SET selection=excluded.selection",
    ).run(user.name, JSON.stringify(selection));
    return response({ ok: true });
  }
  if (action === "preferences" && user && validPrefs) {
    db.prepare("UPDATE users SET theme=?,lang=? WHERE name=?").run(
      theme,
      lang,
      user.name,
    );
    return response({ ok: true });
  }
  if (
    action === "display" ||
    action === "buy" ||
    action === "draw" ||
    action === "recycle" ||
    action === "claim"
  ) {
    if (!user) return fail("expired", 401);
    const count = body.count ?? 1;
    if (
      action === "draw" &&
      (!Number.isInteger(series) ||
        series < 0 ||
        series >= 6 ||
        !packCounts.includes(count))
    )
      return fail();
    const tiers = body.tiers;
    if (
      action === "recycle" &&
      (!Array.isArray(tiers) ||
        !tiers.length ||
        tiers.length > returns.length ||
        tiers.some((i) => !Number.isInteger(i) || i < 0 || i >= returns.length))
    )
      return fail();
    db.exec("BEGIN IMMEDIATE");
    try {
      let next = wallet(user.name);
      const tracking = playerProgress(user.name, next.day);
      let pieces;
      if (action === "draw" || action === "display") {
        const random = () => randomInt(1000000) / 1000000;
        if (action === "display") {
          const result = buyDisplay(
            next,
            state(user).inventory,
            series,
            body.cost,
            random,
          );
          next = result.wallet;
          pieces = result.pieces;
        } else {
          next = spend(next, series, count, body.cost);
          pieces = batch(series, count, random);
        }
        record(tracking, series, pieces);
        db.prepare(
          "UPDATE referrals SET active=1 WHERE invitee=? AND active=0",
        ).run(user.name);
        const add = db.prepare(
          "INSERT INTO cards VALUES(?,?,1,?) ON CONFLICT(name,code) DO UPDATE SET qty=qty+1,at=excluded.at",
        );
        for (const p of pieces) add.run(user.name, keyOf(p), Date.now());
      } else if (action === "buy") {
        const piece = { id: body.id, finish: body.finish };
        next = purchase(next, state(user).inventory, piece, body.cost);
        db.prepare("INSERT INTO cards VALUES(?,?,1,?)").run(
          user.name,
          keyOf(piece),
          Date.now(),
        );
      } else if (action === "claim") {
        const reward = claim(next, state(user).inventory, tracking);
        if (reward)
          db.prepare("INSERT OR IGNORE INTO cards VALUES(?,?,1,?)").run(
            user.name,
            reward,
            Date.now(),
          );
      } else {
        const { credit } = salvage(state(user).inventory, tiers);
        if (!credit || credit !== body.credit) throw Error("price");
        const update = db.prepare(
          "UPDATE cards SET qty=1 WHERE name=? AND qty>1 AND code LIKE ?",
        );
        for (const tier of tiers) update.run(user.name, "%-" + tier);
        next.balance += credit;
      }
      db.prepare("INSERT OR REPLACE INTO missions VALUES(?,?)").run(
        user.name,
        JSON.stringify(tracking),
      );
      db.prepare(
        "INSERT OR REPLACE INTO wallets(name,day,free,balance) VALUES(?,?,?,?)",
      ).run(user.name, next.day, next.free, next.balance);
      const result = { ...state(user), pieces };
      db.exec("COMMIT");
      return response(result);
    } catch (e) {
      db.exec("ROLLBACK");
      if (e instanceof Error && e.message === "price")
        return fail("price", 409);
      throw e;
    }
  }
  const slow = () => fail("limit", 429);
  if (
    action === "confirm" &&
    user &&
    !user.otp &&
    user.pending &&
    Number(user.until) > Date.now()
  ) {
    if (limited("code:" + user.name, 8)) return slow();
    const step = verify(user.name, user.pending, otp, 0);
    if (!step) return fail("code");
    db.prepare("UPDATE users SET otp=?,last=? WHERE name=?").run(
      user.pending,
      step,
      user.name,
    );
    db.prepare("DELETE FROM sessions WHERE name=?").run(user.name);
    return signed({ ...user, otp: user.pending });
  }
  const security = ["setup", "disable", "renew"].includes(action);
  if (!security && !["register", "login", "reset", "lost"].includes(action))
    return fail();
  const login = security ? user?.name : name;
  if (
    !login ||
    !/^[-a-z0-9_]{3,30}$/.test(login) ||
    password.length < 12 ||
    password.length > 128
  )
    return fail("format");
  if (limited("all", 120) || limited("login:" + login, 12) || hashing >= 3)
    return slow();
  const read = () =>
    db.prepare("SELECT * FROM users WHERE name=?").get(login) as
      User | undefined;
  const before = read();
  hashing++;
  let pass;
  try {
    pass = await hash(
      password,
      action === "reset" ? undefined : before?.pass.split(".")[0],
    );
  } finally {
    hashing--;
  }
  const u = read();
  const rescue = randomBytes(20).toString("hex");
  if (action === "register") {
    if (u) return fail("taken");
    const sponsor = field("sponsor").trim().toLowerCase();
    if (
      sponsor &&
      (sponsor === login ||
        !db.prepare("SELECT 1 FROM users WHERE name=?").get(sponsor))
    )
      return fail("sponsor");
    db.exec("BEGIN IMMEDIATE");
    try {
      db.prepare(
        "INSERT INTO users(name,pass,rescue,lang,theme) VALUES(?,?,?,?,?)",
      ).run(
        login,
        pass,
        digest(rescue),
        validPrefs ? lang : "fr",
        validPrefs ? theme : "light",
      );
      if (sponsor)
        db.prepare("INSERT INTO referrals(invitee,sponsor) VALUES(?,?)").run(
          login,
          sponsor,
        );
      db.exec("COMMIT");
    } catch (error) {
      db.exec("ROLLBACK");
      throw error;
    }
    return signed(read(), rescue);
  }
  if (
    !u ||
    !before ||
    u.pass !== before.pass ||
    (security && !session(req).user)
  )
    return fail();
  const recovered = equal(digest(field("rescue").trim()), u.rescue);
  if (action === "reset" ? !recovered : !equal(pass, u.pass)) return fail();
  if (db.prepare("SELECT 1 FROM suspended WHERE name=?").get(login))
    return fail("suspended", 403);
  if (action === "lost" && (!recovered || !u.otp)) return fail();
  if (u.otp) {
    if (action === "setup") return fail();
    if (!((action === "disable" || action === "lost") && recovered)) {
      const step = verify(login, u.otp, otp, u.last);
      if (!step) return fail("code");
      db.prepare("UPDATE users SET last=? WHERE name=?").run(step, login);
    }
  }
  if (action === "login") return signed(u);
  if (action === "setup" && user) {
    const info = enroll(login);
    db.prepare("UPDATE sessions SET pending=?,until=? WHERE token=?").run(
      info.sealed,
      Date.now() + 600000,
      id,
    );
    return response({
      secret: info.secret,
      qr: await QRCode.toDataURL(info.uri, { margin: 2, width: 200 }),
    });
  }
  if (action === "disable" || action === "lost")
    db.prepare("UPDATE users SET otp=NULL,last=0 WHERE name=?").run(login);
  if (action === "reset")
    db.prepare("UPDATE users SET pass=? WHERE name=?").run(pass, login);
  db.prepare("UPDATE users SET rescue=? WHERE name=?").run(
    digest(rescue),
    login,
  );
  db.prepare("DELETE FROM sessions WHERE name=?").run(login);
  return signed(read(), rescue);
}
