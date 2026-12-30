import { test, expect } from "@playwright/test";
import { randomUUID } from "node:crypto";
import { deal, filmOdds } from "../data/draw";
import { rates, offers, spend, quote, today, salvage } from "../data/economy";
import { roll } from "../data/draw";
import pools from "../data/series.json";

test("Taux, renouvellement et surplus", () => {
  const counts = rates.map(() => 0);
  for (let i = 0; i < 100; i++) counts[roll(rates, () => (i + 0.5) / 100)]++;
  expect(counts).toEqual(rates);
  for (const [index, offer] of offers.entries()) {
    const rows = [...filmOdds(index).values()];
    expect(rows.length).toBe(30);
    for (const [tier, rate] of offer.rates.entries()) {
      expect(rows.reduce((acc, row) => acc + row[tier], 0)).toBeCloseTo(
        (rate * 5) / 100,
        9,
      );
    }
    expect(deal(index, () => 0.999).every((p) => p.finish === 4)).toBeTruthy();
  }
  const w = spend(today(), 1, 10);
  expect(w.balance).toBe(0);
  expect(quote(w, 0, 1).missing).toBe(100);
  expect(today(w, new Date(Date.now() + 86400000))).toMatchObject({
    free: 3,
    balance: 0,
  });
  expect(
    salvage({ "1-4": { qty: 3, at: 1 }, "2-1": { qty: 4, at: 2 } }, [4]),
  ).toMatchObject({
    credit: 200,
    inventory: { "1-4": { qty: 1 }, "2-1": { qty: 4 } },
  });
});
test("Débit et recyclage atomiques", async ({ request }) => {
  const send = (action: string, data = {}) =>
    request.post("/api/account", {
      headers: { "X-Cinetype": "1" },
      data: { action, ...data },
    });
  const login = {
    name: "ct_" + randomUUID().slice(0, 10),
    password: randomUUID(),
  };
  expect((await send("register", login)).ok()).toBeTruthy();
  expect((await send("draw", { series: 1, count: 10, cost: 0 })).status()).toBe(
    409,
  );
  const results = await Promise.all(
    [1, 2].map(() => send("draw", { series: 1, count: 10, cost: 840 })),
  );
  expect(results.map((r) => r.status()).sort()).toEqual([200, 409]);
  const saved = await results.find((r) => r.ok())!.json();
  expect(saved.wallet.balance).toBe(0);
  const tiers = [0, 1, 2, 3, 4],
    { credit } = salvage(saved.inventory, tiers);
  expect((await send("recycle", { tiers, credit: credit + 1 })).status()).toBe(
    409,
  );
  if (credit) {
    const game = await (await send("recycle", { tiers, credit })).json();
    expect(game.wallet.balance).toBe(credit);
    expect(game.inventory).toEqual(salvage(saved.inventory, tiers).inventory);
    expect((await send("recycle", { tiers, credit })).status()).toBe(409);
  }
});
test("Filtres de vitrine, recyclage et lot mixte", async ({ page }, info) => {
  await page.setViewportSize({ width: 375, height: 812 });
  await page.addInitScript((ids) => {
    const inventory = Object.fromEntries(
      ids
        .flat()
        .flatMap((id) => [0, 4].map((f) => [id + "-" + f, { qty: 2, at: 1 }])),
    );
    localStorage.setItem("ct.guest", JSON.stringify(inventory));
  }, pools);
  await page.goto("/studio");
  await page.locator(".caseBar button").click();
  const modal = page.locator(".showcaseWindow[open]");
  await modal.getByRole("combobox", { name: "Booster" }).click();
  await modal.getByRole("option", { name: "Original", exact: true }).click();
  await modal.getByRole("combobox", { name: "Rareté" }).click();
  await modal.getByRole("option", { name: "Full Art", exact: true }).click();
  await expect(modal.locator(".caseGrid button")).toHaveCount(30);
  await modal.locator(".caseGrid button").last().click();
  await expect(modal.locator(".pinned button")).toHaveCount(1);
  expect(await modal.evaluate((e) => e.scrollWidth - e.clientWidth)).toBe(0);
  await page.screenshot({ path: info.outputPath("case.png") });
  await modal.locator(".solid").click();
  await page.locator("nav").getByText("Collection").click();
  await page.locator(".recycleAction").click();
  await page.locator(".recycleWindow label").first().click();
  await page.locator(".recycleWindow .solid").click();
  await expect(page.locator(".tradeBar .currency").first()).toHaveText("1380");
  await page.locator("nav").getByText("Boosters").click();
  await page.getByLabel("Ouvrir Science Fiction").click();
  await page.getByRole("button", { name: "5 boosters", exact: true }).click();
  await expect(page.locator(".bill")).toContainText("240");
  await page.screenshot({ path: info.outputPath("quote.png") });
});
test("Solde insuffisant et zoom minimal", async ({ page }) => {
  await page.addInitScript(() =>
    localStorage.setItem(
      "ct.game",
      JSON.stringify({
        inventory: {},
        wallet: {
          day: new Date().toISOString().slice(0, 10),
          balance: 50,
          free: 0,
        },
      }),
    ),
  );
  await page.goto("/studio");
  await page.locator("nav").getByText("Boosters").click();
  await page.getByLabel("Ouvrir Science Fiction").click();
  await expect(page.locator(".bill")).toContainText("70 Frames", {
    timeout: 15000,
  });
  await expect(page.locator(".reveal")).toHaveAttribute(
    "aria-disabled",
    "true",
  );
  await page.keyboard.press("Escape");
  await page.locator("nav").getByText("Collection").click();
  await page.locator(".albumEntry").first().click();
  await expect(page.locator(".filmBook details")).toHaveCount(0);
  await page.locator(".variants article > .object").first().click();
  await expect(page.locator(".cardZoom[open] .movieMeta a")).toHaveCount(3);
  await expect(page.locator(".cardZoom[open] .movieMeta span")).toHaveCount(0);
});

test("Crédit invité unique et disposition de l’accueil", async ({ page }) => {
  await page.route("**/api/account", (route) =>
    route.fulfill({
      json: { user: null, inventory: {}, guestTestCredit: true },
    }),
  );
  await page.addInitScript(() => {
    if (!localStorage.getItem("ct.game"))
      localStorage.setItem(
        "ct.game",
        JSON.stringify({
          wallet: {
            day: new Date().toISOString().slice(0, 10),
            balance: 57,
            free: 1,
          },
          inventory: { "680-4": { qty: 2, at: 1 } },
        }),
      );
  });
  await page.goto("/studio");
  const balance = page.locator(".walletBar .currency");
  await expect(balance).toHaveText("500057");
  await page.reload();
  await expect(balance).toHaveText("500057");
  for (const width of [1440, 960, 768, 375, 320]) {
    await page.setViewportSize({ width, height: 844 });
    const [cards, stats, hero] = await Promise.all(
      [".displayCase", ".overview .stats", ".hero"].map((selector) =>
        page.locator(selector).boundingBox(),
      ),
    );
    expect(stats!.x).toBeCloseTo(hero!.x, 0);
    if (width >= 960) expect(stats!.x + stats!.width).toBeLessThan(cards!.x);
    else expect(cards!.y + cards!.height).toBeLessThan(stats!.y);
    expect(
      await page.evaluate(() => document.documentElement.scrollWidth),
    ).toBeLessThanOrEqual(width);
  }
});
