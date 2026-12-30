import { test, expect } from "@playwright/test";
import { TOTP, Secret } from "otpauth";
import { randomUUID } from "node:crypto";
import films from "../data/sample.json";
import { catalogue } from "../data/draw";
test("180 films uniques, 30 par série", () => {
  const all = catalogue(films);
  expect(new Set(all.map((r) => r.film.id)).size).toBe(180);
  for (let i = 0; i < 6; i++)
    expect(all.filter((r) => r.series === i)).toHaveLength(30);
});
test("Compte, double facteur et récupération", async ({ page, request }) => {
  const name = "ct_" + randomUUID().slice(0, 12),
    password = randomUUID();
  const post = async (action: string, data = {}) =>
    request.post("/api/account", {
      headers: { "X-Cinetype": "1" },
      data: { action, name, password, ...data },
    });
  await page.goto("/studio");
  await page.getByText("Profil", { exact: true }).click();
  await page.getByText("Créer un compte", { exact: true }).click();
  await page.locator("[name=name]").fill(name);
  await page.locator("[name=password]").fill(password);
  await page.locator("form .solid").click();
  const rescue = await page
    .locator(".rescue code")
    .innerText({ timeout: 15000 });
  await page.getByText("Code sauvegardé").click();
  await page.locator(".settings select").first().selectOption("en");
  await expect(page.locator("h1")).toHaveText("Profile");
  await page.locator(".settings select").last().selectOption("dark");
  await expect(page.locator(".studio")).toHaveClass(/dark/);
  await page.locator(".security button").first().click();
  await page.locator("[name=password]").fill(password);
  await page.locator("form .solid").click();
  const secret = await page.locator("form code").innerText({ timeout: 15000 });
  const totp = new TOTP({ secret: Secret.fromBase32(secret) });
  const now = Date.now();
  await page
    .locator("[name=otp]")
    .fill(totp.generate({ timestamp: now - 30000 }));
  await page.locator("form .solid").click();
  await expect(page.locator(".security")).toBeVisible({ timeout: 10000 });
  expect((await post("login")).ok()).toBe(false);
  const signed = await post("login", { otp: totp.generate() });
  expect(signed.ok()).toBe(true);
  expect((await signed.json()).user.theme).toBe("dark");
  const pack = await (await post("draw", { series: 4 })).json();
  expect(Object.keys(pack.inventory)).toHaveLength(5);
  expect((await post("reset", { rescue, password: randomUUID() })).ok()).toBe(
    false,
  );
  await post("logout");
  expect((await post("lost", { rescue })).ok()).toBe(true);
  expect(
    (await (await page.request.get("/api/account")).json()).user,
  ).toBeNull();
  const next = (await (await post("renew")).json()).rescue;
  await post("logout");
  expect((await post("draw", { series: 0 })).status()).toBe(401);
  const reset = await post("reset", { rescue: next, password: randomUUID() });
  expect(reset.ok()).toBe(true);
  expect((await reset.json()).inventory).toEqual(pack.inventory);
  expect((await post("reset", { rescue: next })).ok()).toBe(false);
});
test("Collection invité et filtres", async ({ page }) => {
  await page.setViewportSize({ width: 375, height: 812 });
  await page.goto("/studio");
  await page.locator("nav").getByText("Boosters").click();
  await page.getByLabel("Ouvrir Science Fiction").click();
  await page.locator(".nextCard").click();
  await expect(page.locator(".filmLabel")).toBeVisible({ timeout: 18000 });
  await page.keyboard.press("Escape");
  await page.reload();
  await page.locator("nav").getByText("Collection").click();
  await page.getByLabel("Statut").selectOption("1");
  await expect(page.locator(".shelf article")).toHaveCount(5);
  await page.getByLabel("Série", { exact: true }).selectOption("2");
  await expect(page.locator(".shelf article")).toHaveCount(5);
  await page.getByLabel("Rareté", { exact: true }).selectOption("5");
  await expect(page.locator(".shelf article")).toHaveCount(1);
  await page.getByLabel("Statut").selectOption("0");
  for (const n of [1, 3, 6, 12, 24]) {
    await page
      .locator(".libraryHead")
      .getByRole("button", { name: String(n), exact: true })
      .click();
    await expect(page.locator(".shelf article")).toHaveCount(n);
    expect(
      await page.evaluate(() => document.documentElement.scrollWidth),
    ).toBeLessThanOrEqual(375);
  }
});
