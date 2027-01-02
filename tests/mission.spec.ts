import { test, expect } from "@playwright/test";
import { randomUUID } from "node:crypto";
import { claim, progress, missions, collectionStats } from "../data/missions";
import { filmOdds, deal } from "../data/draw";
import { today } from "../data/economy";
import groups from "../data/series.json";

test("Poids des films et conservation des cinq finitions", () => {
  const odds = filmOdds(0),
    rare = odds.get(680)!,
    regular = odds.get(24)!;
  rare.forEach((v, i) => expect(v).toBeLessThan(regular[i]));
  let seed = 17,
    hits = 0;
  function random() {
    seed = (seed * 16807) % 2147483647;
    return seed / 2147483647;
  }
  for (let n = 0; n < 20000; n++)
    if (deal(0, random).some((p) => p.id === 680)) hits++;
  expect(hits / 20000).toBeCloseTo(
    rare.reduce((x, y) => x + y),
    2,
  );
});
test("Paliers uniques et changement de journée", () => {
  const w = today(),
    p = progress(w.day);
  const inventory = Object.fromEntries(
    groups[0].flatMap((id) =>
      [0, 1, 2, 3, 4].map((f) => [id + "-" + f, { qty: 4, at: 1 }]),
    ),
  );
  expect(collectionStats(inventory)[0]).toMatchObject({
    films: 30,
    variants: 150,
  });
  claim(w, inventory, p);
  expect(w.balance).toBe(840 + 10 + 25 + 50 + 100 + 250);
  expect(missions(w, inventory, p).available).toBe(0);
  expect(missions({ ...w, day: "2032-01-02" }, inventory, p).available).toBe(
    10,
  );
});
test("Compte, trois gratuits et double demande de récompense", async ({
  request,
}) => {
  const send = (action: string, data = {}) =>
    request.post("/api/account", {
      headers: { "X-Cinetype": "1" },
      data: { action, ...data },
    });
  expect((await send("claim")).status()).toBe(401);
  const login = {
    name: "ct_" + randomUUID().slice(0, 10),
    password: randomUUID(),
  };
  await send("register", login);
  const first = await (await send("claim", { credit: 99999 })).json();
  expect(first.wallet.balance).toBe(850);
  for (const series of [0, 1, 2])
    expect(
      (await send("draw", { series, count: 1, cost: 0 })).ok(),
    ).toBeTruthy();
  const requests = await Promise.all([send("claim"), send("claim")]);
  expect(requests.map((r) => r.status()).sort()).toEqual([200, 409]);
  await send("logout");
  const result = await (await send("login", login)).json();
  expect(result.wallet.balance).toBe(940);
  expect(result.progress.paid).toHaveLength(6);
  expect((await send("claim")).status()).toBe(409);
});
test("Vitrine, variantes et parcours Mission", async ({ page }, info) => {
  await page.addInitScript(() => {
    localStorage.setItem(
      "ct.guest",
      JSON.stringify({
        "680-4": { qty: 2, at: 1 },
        "680-1": { qty: 1, at: 1 },
      }),
    );
    localStorage.setItem("ct.showcase", '["680-4"]');
  });
  await page.goto("/studio");
  await expect(page.locator(".editions button small").first()).toHaveText(
    "01 · 1/30 · 2/154",
  );
  await page.locator(".displayCards .tile").click();
  const zoom = page.locator(".cardZoom[open]");
  await expect(zoom.locator("a")).toHaveCount(3);
  await zoom.locator(".modalbar button").first().click();
  await expect(zoom.locator(".cardRotor")).toHaveAttribute("data-back", "true");
  await zoom.getByLabel("Fermer").click();
  await page.locator(".caseBar button").click();
  await expect(page.locator(".showcaseWindow")).toBeVisible();
  await page.keyboard.press("Escape");
  await page.locator("nav").getByText("Mission").click();
  await expect(page.locator(".taskLine:not(.sponsorLine)")).toHaveCount(6);
  await page.locator(".claimBar .solid").click();
  await expect(page.locator(".claimBar .currency").first()).toHaveText("850");
  await page.reload();
  await page.locator("nav").getByText("Mission").click();
  await expect(page.locator(".claimBar .solid")).toBeDisabled();
  for (const width of [1440, 390, 320]) {
    await page.setViewportSize({ width, height: 900 });
    expect(
      await page.evaluate(() => document.documentElement.scrollWidth),
    ).toBeLessThanOrEqual(width);
    await page.screenshot({
      path: info.outputPath("mission" + width + ".png"),
      fullPage: true,
    });
  }
  await page.locator(".setLine").first().click();
  await expect(
    page.locator(".filters").getByRole("combobox").first(),
  ).toContainText("Original");
});
