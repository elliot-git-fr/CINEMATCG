import test from "node:test";
import assert from "node:assert/strict";
import { mkdtempSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { generateKeyPair, exportJWK, SignJWT } from "jose";
import { accountFor, identity, config, begin } from "../server/social";
test("Google, Apple et Discord · échanges simulés, session liée et code à usage unique", async (t) => {
  process.env.CINETYPE_DATA_DIR = mkdtempSync(join(tmpdir(), "ct-social-"));
  process.env.CINETYPE_ORIGIN = "https://studio.example";
  const { publicKey, privateKey } = await generateKeyPair("RS256");
  const jwk = await exportJWK(publicKey);
  let id_token = "";
  t.mock.method(globalThis, "fetch", async (input: string | URL) => {
    const url = new URL(input);
    if (url.pathname.endsWith("/token"))
      return Response.json({ id_token, access_token: "test-only" });
    if (url.pathname.endsWith("@me")) return Response.json({ id: "424242" });
    return Response.json({ keys: [{ ...jwk, kid: "test" }] });
  });
  const names = new Set<string>();
  for (const name of ["google", "apple", "discord"]) {
    process.env[name.toUpperCase() + "_CLIENT_ID"] = "test-client";
    process.env[name.toUpperCase() + "_CLIENT_SECRET"] = "test-secret";
    const c = config(name)!;
    const { url, binding } = begin(c);
    const params = new URL(url).searchParams;
    assert.equal(
      params.get("redirect_uri"),
      "https://studio.example/api/auth/" + name + "/callback",
    );
    assert.ok(!url.includes("test-secret"));
    const state = params.get("state")!;
    if (name !== "discord") {
      const issuer =
        name === "google"
          ? "https://accounts.google.com"
          : "https://appleid.apple.com";
      id_token = await new SignJWT({ nonce: params.get("nonce") })
        .setProtectedHeader({ alg: "RS256", kid: "test" })
        .setIssuer(issuer)
        .setSubject("424242")
        .setIssuedAt()
        .setExpirationTime("5m")
        .setAudience(c.id)
        .sign(privateKey);
    }
    await assert.rejects(identity(c, "different-browser", state, "code"));
    const subject = await identity(c, binding, state, "code");
    assert.equal(subject, "424242");
    await assert.rejects(identity(c, binding, state, "code"));
    const account = accountFor(c.name, subject);
    assert.equal(account, accountFor(c.name, subject));
    names.add(account);
  }
  assert.equal(names.size, 3);
});
