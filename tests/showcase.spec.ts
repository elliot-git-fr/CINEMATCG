import { navigate } from "./navigation";
import { test, expect } from "@playwright/test";
import { randomUUID } from "node:crypto";
import films from "../data/sample.json";
import { filmOdds, catalogue } from "../data/draw";
test("Vitrine liée au compte et limitée aux cartes obtenues", async ({
  request,
}) => {
  const send = (action: string, data = {}) =>
    request.post("/api/account", {
      headers: { "X-Cinetype": "1" },
      data: { action, ...data },
    });
  expect((await send("showcase", { selection: [] })).status()).toBe(401);
  const login = {
    name: "ct_" + randomUUID().slice(0, 10),
    password: randomUUID(),
  };
  expect((await send("register", login)).ok()).toBeTruthy();
  const cards = Object.keys(
    (await (await send("draw", { series: 0 })).json()).inventory,
  );
  for (const selection of [cards, ["invalid"], [cards[0], cards[0]]])
    expect((await send("showcase", { selection })).status()).toBe(400);
  expect(
    (await send("showcase", { selection: ["", "", cards[0]] })).ok(),
  ).toBeTruthy();
  expect(
    (await send("showcase", { selection: [cards[0], "", cards[0]] })).status(),
  ).toBe(400);
  const selection = cards.slice(0, 3);
  expect((await send("showcase", { selection })).ok()).toBeTruthy();
  await send("logout");
  expect((await (await send("login", login)).json()).showcase).toEqual(
    selection,
  );
});
test("Vitrine de l’invité depuis Profil", async ({ page }) => {
  await page.addInitScript(() =>
    localStorage.setItem(
      "ct.guest",
      JSON.stringify(
        Object.fromEntries(
          [0, 1, 2, 4].map((f) => ["680-" + f, { qty: 1, at: 1 }]),
        ),
      ),
    ),
  );
  await page.goto("/studio");
  await navigate(page, "Profil");
  await page.locator(".caseBar button").click();
  const picks = page.locator(".caseGrid button");
  for (const n of [0, 2, 3]) await picks.nth(n).click();
  await expect(picks.nth(1)).toBeDisabled();
  await page.getByText("Enregistrer", { exact: true }).click();
  await page.reload();
  await expect(page.locator(".displayCards .originalPoster")).toHaveCount(3);
  await expect(page.locator(".displayCards .f4")).toBeVisible();
});
test("Fiche film et actions circulaires sur mobile", async ({ page }) => {
  for (const { film } of catalogue(films)) expect(film.imdb).toMatch(/^tt\d+$/);
  await page.setViewportSize({ width: 375, height: 812 });
  await page.goto("/studio");
  await expect(page.locator("nav")).not.toContainText("Film Data");
  await navigate(page, "Collection");
  await page.locator(".albumEntry").first().click();
  await expect(page.locator(".filmBook")).toBeFocused();
  await expect(page.locator(".movieLine a")).toHaveCount(3);
  await page.locator(".variants article > .object").last().click();
  const zoom = page.locator(".cardZoom[open]");
  await expect(zoom).toBeFocused();
  const buttons = zoom.locator(".modalbar button");
  expect(
    await buttons.evaluateAll((els) =>
      els.map((e) => [e.clientWidth, e.clientHeight]),
    ),
  ).toEqual([
    [40, 40],
    [40, 40],
  ]);
  await page.keyboard.press("Tab");
  await expect(buttons.first()).toBeFocused();
});
test("Taux des six boosters et ouverture au clic", async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 740 });
  await page.goto("/studio");
  await navigate(page, "Boosters");
  const packs = page.locator(".interactivePack");
  await expect(packs).toHaveCount(6);
  await expect(page.getByTitle("Contenu du booster")).toHaveCount(6);
  for (const [i, b] of (
    await page.getByTitle("Contenu du booster").all()
  ).entries()) {
    await b.click();
    const modal = page.locator(".toolWindow[open]");
    await expect(modal.locator("tbody tr")).toHaveCount(30);
    const row = catalogue(films).find((r) => r.series === i)!;
    const expected = filmOdds(i)
      .get(row.film.id)!
      .reduce((sum, p) => sum + p, 0);
    await expect(modal.locator("tbody tr").first()).toContainText(
      (expected * 100).toLocaleString("fr-FR", { maximumFractionDigits: 3 }),
    );
    expect(await modal.evaluate((e) => e.scrollWidth - e.clientWidth)).toBe(0);
    await page.keyboard.press("Escape");
  }
  await page.getByTitle("Zoom Original").click();
  await expect(page.locator("dialog[open]")).toBeFocused();
  await page.keyboard.press("Escape");
  await expect(packs.first()).toHaveCSS("cursor", "pointer");
  await packs.first().click();
  await expect(page.locator(".opening[open]")).toBeVisible();
});
