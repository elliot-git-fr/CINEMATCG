import type { NextRequest, NextResponse } from "next/server";
import { DatabaseSync } from "node:sqlite";
import {
  createHash,
  randomBytes,
  scrypt,
  timingSafeEqual,
  createCipheriv,
  createDecipheriv,
} from "node:crypto";
import { mkdirSync, readFileSync, writeFileSync, existsSync } from "node:fs";
import { join } from "node:path";
import { Secret, TOTP } from "otpauth";

let db: DatabaseSync;
let key: Buffer;
export function database() {
  if (db) return db;
  const dir = process.env.CINETYPE_DATA_DIR || join(process.cwd(), ".cinetype");
  mkdirSync(dir, { recursive: true, mode: 0o700 });
  const path = join(dir, "key");
  if (!existsSync(path))
    writeFileSync(path, randomBytes(32), { mode: 0o600, flag: "wx" });
  key = readFileSync(path);
  db = new DatabaseSync(join(dir, "studio.sqlite"));
  db.exec(`PRAGMA busy_timeout=5000;
 CREATE TABLE IF NOT EXISTS identities(provider TEXT,subject TEXT,name TEXT UNIQUE,PRIMARY KEY(provider,subject));
 CREATE TABLE IF NOT EXISTS flows(state TEXT PRIMARY KEY,binding TEXT,provider TEXT,nonce TEXT,verifier TEXT,expiry INTEGER);
 CREATE TABLE IF NOT EXISTS users(name TEXT PRIMARY KEY,pass TEXT NOT NULL,rescue TEXT NOT NULL,otp TEXT,last INTEGER DEFAULT 0,lang TEXT,theme TEXT);
 CREATE TABLE IF NOT EXISTS sessions(token TEXT PRIMARY KEY,name TEXT,expires INTEGER,pending TEXT,until INTEGER);
 CREATE TABLE IF NOT EXISTS contacts(a TEXT,b TEXT,sender TEXT,accepted INTEGER,PRIMARY KEY(a,b));
 CREATE INDEX IF NOT EXISTS by_contact ON contacts(b);
 CREATE TABLE IF NOT EXISTS referrals(invitee TEXT PRIMARY KEY,sponsor TEXT NOT NULL,active INTEGER DEFAULT 0);
 CREATE INDEX IF NOT EXISTS by_sponsor ON referrals(sponsor,active);
 CREATE TABLE IF NOT EXISTS notices(id INTEGER PRIMARY KEY AUTOINCREMENT,recipient TEXT NOT NULL,actor TEXT NOT NULL,kind TEXT NOT NULL);
 CREATE INDEX IF NOT EXISTS by_recipient ON notices(recipient,id);
 CREATE TRIGGER IF NOT EXISTS on_referral AFTER INSERT ON referrals BEGIN
 INSERT INTO notices(recipient,actor,kind) VALUES(new.sponsor,new.invitee,'joined');
 END;
 CREATE TRIGGER IF NOT EXISTS on_activation AFTER UPDATE OF active ON referrals WHEN old.active=0 AND new.active=1 BEGIN
 DELETE FROM notices WHERE recipient=new.sponsor AND actor=new.invitee AND kind='joined';
 INSERT INTO notices(recipient,actor,kind) VALUES(new.sponsor,new.invitee,'active');
 END;
 CREATE TRIGGER IF NOT EXISTS on_accept AFTER UPDATE OF accepted ON contacts WHEN old.accepted=0 AND new.accepted=1 BEGIN
 INSERT INTO notices(recipient,actor,kind) VALUES(new.sender,CASE WHEN new.sender=new.a THEN new.b ELSE new.a END,'accepted');
 END;
 CREATE TRIGGER IF NOT EXISTS on_remove AFTER DELETE ON contacts BEGIN
 DELETE FROM notices WHERE recipient=old.sender AND actor=CASE WHEN old.sender=old.a THEN old.b ELSE old.a END AND kind='accepted';
 END;
 CREATE TABLE IF NOT EXISTS missions(name TEXT PRIMARY KEY,progress TEXT NOT NULL);
 CREATE TABLE IF NOT EXISTS wallets(name TEXT PRIMARY KEY,day TEXT NOT NULL,free INTEGER NOT NULL,balance INTEGER NOT NULL);
 CREATE TABLE IF NOT EXISTS showcase(name TEXT PRIMARY KEY,selection TEXT NOT NULL);
 CREATE TABLE IF NOT EXISTS cards(name TEXT,code TEXT,qty INTEGER,at INTEGER,PRIMARY KEY(name,code));
 CREATE TABLE IF NOT EXISTS atelier_owner(slot INTEGER PRIMARY KEY CHECK(slot=1),name TEXT NOT NULL,binding TEXT NOT NULL);
 CREATE TABLE IF NOT EXISTS atelier_drafts(id TEXT PRIMARY KEY,owner TEXT NOT NULL,revision INTEGER NOT NULL,updated INTEGER NOT NULL,body TEXT NOT NULL);
 CREATE TABLE IF NOT EXISTS suspended(name TEXT PRIMARY KEY);
 CREATE TABLE IF NOT EXISTS pilot_log(id INTEGER PRIMARY KEY, actor TEXT NOT NULL,target TEXT NOT NULL,op TEXT NOT NULL,at INTEGER NOT NULL);
 CREATE TABLE IF NOT EXISTS limits(bucket TEXT PRIMARY KEY,n INTEGER,expires INTEGER);`);
  return db;
}
export function limited(bucket: string, max: number) {
  const now = Date.now();
  const db = database();
  db.prepare("DELETE FROM limits WHERE expires<=?").run(now);
  const row = db
    .prepare(
      "INSERT INTO limits VALUES(?,1,?) ON CONFLICT(bucket) DO UPDATE SET n=n+1 RETURNING n",
    )
    .get(bucket, now + 600000)!;
  return Number(row.n) > max;
}
export const token = () => randomBytes(32).toString("base64url");
export const digest = (str: string) =>
  createHash("sha256").update(str).digest("hex");
export async function hash(
  password: string,
  salt = randomBytes(16).toString("hex"),
) {
  const value = await new Promise<Buffer>((resolve, reject) =>
    scrypt(
      password,
      salt,
      64,
      { N: 131072, r: 8, p: 1, maxmem: 160 * 1024 * 1024 },
      (err, out) => (err ? reject(err) : resolve(out)),
    ),
  );
  return salt + "." + value.toString("hex");
}
export function equal(a: string, b: string) {
  const x = Buffer.from(a),
    y = Buffer.from(b);
  return x.length === y.length && timingSafeEqual(x, y);
}
export function enroll(name: string) {
  const otp = new TOTP({
    issuer: "Cinétype",
    label: name,
    secret: new Secret({ size: 20 }),
  });
  const nonce = randomBytes(12);
  const cipher = createCipheriv("aes-256-gcm", key, nonce);
  cipher.setAAD(Buffer.from(name));
  const data = Buffer.concat([
    nonce,
    cipher.update(otp.secret.base32),
    cipher.final(),
    cipher.getAuthTag(),
  ]);
  return {
    sealed: data.toString("base64"),
    uri: otp.toString(),
    secret: otp.secret.base32,
  };
}
export function verify(
  name: string,
  sealed: string,
  code: string,
  last: number,
) {
  const data = Buffer.from(sealed, "base64");
  const cipher = createDecipheriv("aes-256-gcm", key, data.subarray(0, 12));
  cipher.setAAD(Buffer.from(name));
  cipher.setAuthTag(data.subarray(-16));
  const secret = Buffer.concat([
    cipher.update(data.subarray(12, -16)),
    cipher.final(),
  ]).toString();
  const otp = new TOTP({ secret: Secret.fromBase32(secret) });
  const timestamp = Date.now();
  const delta = otp.validate({ token: code, window: 1, timestamp });
  if (delta === null) return 0;
  const step = Math.floor(timestamp / 30000) + delta;
  return step > last ? step : 0;
}

export const cookie = "cinetype_session";
export function issueSession(
  res: NextResponse,
  req: NextRequest,
  name: string | undefined,
  secure: boolean,
) {
  const ttl = 604800,
    raw = token(),
    db = database();
  db.prepare("DELETE FROM sessions WHERE token=? OR expires<=?").run(
    digest(req.cookies.get(cookie)?.value || ""),
    Date.now(),
  );
  if (name && db.prepare("SELECT 1 FROM suspended WHERE name=?").get(name))
    return false;
  if (name)
    db.prepare("INSERT INTO sessions(token,name,expires) VALUES (?,?,?)").run(
      digest(raw),
      name,
      Date.now() + ttl * 1000,
    );
  res.cookies.set(cookie, name ? raw : "", {
    httpOnly: true,
    secure,
    sameSite: "lax",
    path: "/",
    maxAge: name ? ttl : 0,
  });
  return true;
}
