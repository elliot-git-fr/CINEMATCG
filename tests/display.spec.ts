import { test, expect } from "@playwright/test";
import { randomUUID } from "node:crypto";
import { buyDisplay, displayQuote, editions } from "../data/display";
import { collect, type Inventory } from "../data/draw";
import groups from "../data/series.json";
import { today } from "../data/economy";
import { navigate } from "./navigation";

test("Quatre exclusives distinctes par série", () => {
  for (const [index, ids] of editions.entries()) {
    let inventory: Inventory = {};
    expect(new Set(ids).size).toBe(4);
    const { cost, retail } = displayQuote(index, 0);
    expect(cost).toBe(retail * 0.8);
    for (let n = 0; n < 5; n++) {
      const { wallet, pieces } = buyDisplay(
        { ...today(), balance: cost },
        inventory,
        index,
        cost,
      );
      expect(wallet).toMatchObject({ balance: 0, free: 3 });
      expect(pieces).toHaveLength(51);
      expect(pieces.every((p) => groups[index].includes(p.id))).toBe(true);
      expect(pieces.slice(0, 50).every((p) => p.finish < 5)).toBe(true);
      expect(pieces[50].finish).toBe(5);
      inventory = collect(inventory, pieces);
      expect(ids.filter((id) => inventory[id + "-5"])).toHaveLength(
        Math.min(4, n + 1),
      );
    }
  }
});
test("Achat display atomique, sans gratuité ni vente à l’unité", async ({
  request,
}) => {
  const send = (data: object) =>
    request.post("/api/account", { headers: { "X-Cinetype": "1" }, data });
  const order = { action: "display", series: 0, cost: 800 };
  expect((await send({ action: "identity" })).status()).toBe(403);
  expect((await send(order)).status()).toBe(401);
  await send({
    action: "register",
    name: "dx_" + randomUUID().slice(0, 9),
    password: randomUUID(),
  });
  expect((await send({ action: "identity", atelier: true })).status()).toBe(
    403,
  );
  expect((await send({ ...order, cost: 1 })).status()).toBe(409);
  expect(
    (await send({ action: "buy", id: 550, finish: 5, cost: 800 })).status(),
  ).toBe(409);
  const results = await Promise.all([send(order), send(order)]);
  expect(results.map((r) => r.status()).sort()).toEqual([200, 409]);
  const result = await results.find((r) => r.ok())!.json();
  expect(result.pieces).toHaveLength(51);
  expect(result.wallet).toMatchObject({ balance: 40, free: 3 });
  expect(result.progress.cards).toBe(51);
});
test("Display, rotation, ouverture et accès depuis une carte manquante", async ({
  page,
}, info) => {
  await page.route("**/t/p/**", (r) => r.abort());
  await page.goto("/studio");
  await navigate(page, "Profil");
  await expect(page.getByText("Identity", { exact: true })).toHaveCount(0);
  await navigate(page, "Magasin");
  await page.getByText("Displays", { exact: true }).click();
  await expect(page.locator(".dxGrid .dxEntry")).toHaveCount(6);
  await page.screenshot({
    path: info.outputPath("displays.png"),
    fullPage: true,
  });
  await page.emulateMedia({ reducedMotion: "no-preference" });
  await page.getByText("Verso", { exact: true }).click();
  await expect(page.locator(".dxCarton[data-back=true]")).toHaveCount(6);
  const box = page.locator(".dxCarton").first();
  await expect(box).toHaveCSS("transition-property", "transform");
  await expect
    .poll(() =>
      box.evaluate((el) => new DOMMatrix(getComputedStyle(el).transform).m11),
    )
    .toBeLessThan(-0.94);
  await page.screenshot({ path: info.outputPath("backs.png") });
  await page.emulateMedia({ reducedMotion: "reduce" });
  await page.getByText("Recto", { exact: true }).click();
  await page.locator(".dxEntry").first().click();
  await expect(page.locator(".dxTitles span")).toHaveCount(4);
  await page.screenshot({ path: info.outputPath("checkout.png") });
  await page.locator(".nextCard").click();
  await page.locator(".allCards").click({ timeout: 20000 });
  await expect(page.locator(".recap .card")).toHaveCount(51);
  await expect(page.locator(".dxBonus .f5")).toBeVisible();
  await page.screenshot({ path: info.outputPath("bonus.png") });
  await page.keyboard.press("Escape");
  await page.reload();
  await navigate(page, "Collection");
  await page.getByRole("combobox", { name: "Rareté" }).click();
  await page.getByRole("option", { name: "Display", exact: true }).click();
  await expect(page.locator(".albumEntry.collected")).toHaveCount(1);
  await page.locator(".albumEntry.collected").click();
  await expect(page.locator(".variants .collected .f5")).toHaveCount(1);
  await expect(page.locator(".variants .collected .shopLink")).toHaveCount(0);
  await page.keyboard.press("Escape");
  await page.getByRole("searchbox").fill("Dune: Part Two");
  await page.locator(".albumEntry").click();
  await expect(page.locator(".variants .shopLink")).toHaveCount(6);
  await page.screenshot({ path: info.outputPath("missing.png") });
  await page
    .getByRole("button", { name: "Magasin · Dune: Part Two · Gold" })
    .click();
  await expect(page.locator(".sale[open] h2")).toHaveText("Dune: Part Two");
  await expect(
    page.locator(".sale .buyOptions [aria-pressed=true]"),
  ).toContainText("Gold");
  await page.keyboard.press("Escape");
  await page.setViewportSize({ width: 360, height: 800 });
  await navigate(page, "Collection");
  await page.getByRole("searchbox").fill("Dune: Part Two");
  await page.locator(".albumEntry").click();
  await page
    .getByRole("button", { name: "Magasin · Dune: Part Two · Display" })
    .click();
  await expect(page.locator(".opening[open] h2")).toHaveText("Science Fiction");
  await expect(page.locator(".nextCard")).toHaveAttribute(
    "aria-disabled",
    "true",
  );
  await page.screenshot({ path: info.outputPath("mobile.png") });
  await page.keyboard.press("Escape");
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(
    360,
  );
});
