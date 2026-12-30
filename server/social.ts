import { createHash, randomBytes } from "node:crypto";
import { createRemoteJWKSet, jwtVerify } from "jose";
import { database, digest, token } from "./accounts";
const google = "https://accounts.google.com";
const apple = "https://appleid.apple.com";
const discord = "https://discord.com";
const endpoints = {
  google: {
    auth: google + "/o/oauth2/v2/auth",
    token: "https://oauth2.googleapis.com/token",
    scope: "openid",
  },
  apple: {
    auth: apple + "/auth/authorize",
    token: apple + "/auth/token",
    scope: "openid",
  },
  discord: {
    auth: discord + "/oauth2/authorize",
    token: discord + "/api/oauth2/token",
    scope: "identify",
  },
};
type Provider = keyof typeof endpoints;
const keys = {
  google: createRemoteJWKSet(
    new URL("https://www.googleapis.com/oauth2/v3/certs"),
  ),
  apple: createRemoteJWKSet(new URL(apple + "/auth/keys")),
};
export function config(provider: string) {
  if (!Object.hasOwn(endpoints, provider)) return;
  const id = process.env[provider.toUpperCase() + "_CLIENT_ID"];
  const secret = process.env[provider.toUpperCase() + "_CLIENT_SECRET"];
  const value = process.env.CINETYPE_ORIGIN;
  if (!id || !secret || !value || !URL.canParse(value)) return;
  const url = new URL(value);
  if (
    url.protocol !== "https:" &&
    !(
      provider !== "apple" &&
      url.protocol === "http:" &&
      ["localhost", "127.0.0.1"].includes(url.hostname)
    )
  )
    return;
  const name = provider as Provider;
  return {
    ...endpoints[name],
    name,
    id,
    secret,
    origin: url.origin,
    redirect: url.origin + "/api/auth/" + provider + "/callback",
    secure: url.protocol === "https:",
  };
}
type Settings = NonNullable<ReturnType<typeof config>>;
export function providers() {
  return Object.keys(endpoints).filter((k) => config(k));
}
export function begin(c: Settings) {
  const db = database();
  const state = token(),
    binding = token(),
    nonce = token(),
    verifier = token();
  db.prepare("DELETE FROM flows WHERE expiry<=?").run(Date.now());
  db.prepare("INSERT INTO flows VALUES (?,?,?,?,?,?)").run(
    digest(state),
    digest(binding),
    c.name,
    nonce,
    verifier,
    Date.now() + 600000,
  );
  const params = new URLSearchParams({
    response_type: "code",
    client_id: c.id,
    redirect_uri: c.redirect,
    scope: c.scope,
    state,
  });
  if (c.name !== "discord") params.set("nonce", nonce);
  if (c.name === "apple") {
    params.delete("scope");
    params.set("response_mode", "form_post");
  }
  if (c.name === "google") {
    params.set(
      "code_challenge",
      createHash("sha256").update(verifier).digest("base64url"),
    );
    params.set("code_challenge_method", "S256");
  }
  return { url: c.auth + "?" + params, binding };
}
export async function identity(
  c: Settings,
  binding: string,
  state: string,
  code: string,
) {
  const flow = database()
    .prepare(
      "DELETE FROM flows WHERE state=? AND binding=? AND provider=? AND expiry>? RETURNING nonce,verifier",
    )
    .get(digest(state), digest(binding), c.name, Date.now());
  if (!flow || !code) throw Error("Invalid flow");
  const body = new URLSearchParams({
    client_id: c.id,
    client_secret: c.secret,
    grant_type: "authorization_code",
    redirect_uri: c.redirect,
    code,
  });
  if (c.name === "google") body.set("code_verifier", String(flow.verifier));
  const options = {
    cache: "no-store",
    redirect: "error",
    signal: AbortSignal.timeout(10000),
  } as const;
  const response = await fetch(c.token, { ...options, method: "POST", body });
  if (!response.ok) throw Error("Token exchange failed");
  const data = await response.json();
  if (c.name === "discord") {
    if (!data.access_token) throw Error("Missing token");
    const profile = await fetch(discord + "/api/v10/users/@me", {
      ...options,
      headers: { Authorization: "Bearer " + data.access_token },
    });
    if (!profile.ok) throw Error("Profile failed");
    const { id } = await profile.json();
    if (typeof id !== "string" || !/^\d+$/.test(id))
      throw Error("Invalid user");
    return id;
  }
  const { payload } = await jwtVerify(data.id_token, keys[c.name], {
    algorithms: ["RS256"],
    issuer: c.name === "google" ? [google, "accounts.google.com"] : apple,
    audience: c.id,
    requiredClaims: ["sub", "exp", "iat", "nonce"],
  });
  if (
    !payload.sub ||
    payload.nonce !== flow.nonce ||
    (payload.azp && payload.azp !== c.id)
  )
    throw Error("Invalid token");
  return payload.sub;
}
// Provider subjects are never joined by email. Social accounts have no password login.
export function accountFor(provider: Provider, subject: string) {
  const db = database();
  db.exec("BEGIN IMMEDIATE");
  try {
    const row = db
      .prepare("SELECT name FROM identities WHERE provider=? AND subject=?")
      .get(provider, subject);
    const name = String(
      row?.name || provider + "_" + randomBytes(6).toString("hex"),
    );
    if (!row) {
      db.prepare(
        "INSERT INTO users(name,pass,rescue,lang,theme) VALUES(?, '!', '!', 'fr','light')",
      ).run(name);
      db.prepare("INSERT INTO identities VALUES(?,?,?)").run(
        provider,
        subject,
        name,
      );
    }
    db.exec("COMMIT");
    return name;
  } catch (err) {
    db.exec("ROLLBACK");
    throw err;
  }
}
