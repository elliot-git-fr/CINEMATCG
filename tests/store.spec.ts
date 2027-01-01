import { test, expect } from "@playwright/test";
import { randomUUID } from "node:crypto";
import { existsSync } from "node:fs";
import { artwork } from "../data/covers";
import films from "../data/sample.json";
import { catalogue } from "../data/draw";
import { navigate } from "./navigation";

test("180 couples de visuels distincts et disponibles en local", () => {
  for (const { film } of catalogue(films)) {
    const path = artwork(film, 0);
    for (const grade of [1, 2, 3]) expect(artwork(film, grade)).toBe(path);
    expect(artwork(film, 4)).not.toBe(path);
    for (const img of [path, artwork(film, 4)])
      expect(
        existsSync("public/details" + img.replace(".jpg", ".webp")),
      ).toBeTruthy();
  }
});
test("Achat validé côté serveur, sans doublon ni mission de tirage", async ({
  request,
}) => {
  const send = (action: string, data = {}) =>
    request.post("/api/account", {
      headers: { "X-Cinetype": "1" },
      data: { action, ...data },
    });
  const login = {
    name: "buyer_" + randomUUID().slice(0, 9),
    password: randomUUID(),
  };
  const buy = (finish = 0, cost = 50, id = 426) =>
    send("buy", { id, finish, cost });
  expect((await buy()).status()).toBe(401);
  await send("register", login);
  for (const r of [
    await buy(4, 1),
    await buy(4, 1000),
    await buy(5),
    await buy(0, 50, 123456789),
    await buy(0, 0),
  ])
    expect(r.status()).toBe(409);
  const attempts = await Promise.all([buy(), buy()]);
  expect(attempts.map((v) => v.status()).sort()).toEqual([200, 409]);
  expect((await buy(3, 500)).ok()).toBeTruthy();
  await send("logout");
  const saved = await (await send("login", login)).json();
  expect(saved.inventory["426-0"].qty).toBe(1);
  expect(saved.wallet).toMatchObject({ balance: 290, free: 3 });
  expect(saved.progress.cards).toBe(0);
});
test("Magasin, révélation après achat et informations mobile", async ({
  page,
}, info) => {
  await page.addInitScript(() => {
    if (!localStorage.getItem("ct.game"))
      localStorage.setItem(
        "ct.game",
        JSON.stringify({
          inventory: {},
          wallet: {
            day: new Date().toISOString().slice(0, 10),
            balance: 1350,
            free: 3,
          },
        }),
      );
  });
  await page.route("**/t/p/**", (route) => route.abort());
  await page.goto("/studio");
  await navigate(page, "Magasin");
  const tabs = page.locator(".shopTabs");
  const start = await tabs.boundingBox();
  const balance = page.locator(".marketHeading .currency");
  await expect(balance).toBeVisible();
  const initial = await balance.boundingBox();
  await page.getByRole("button", { name: "Cartes", exact: true }).click();
  await expect(page.locator(".listing")).toHaveCount(180);
  expect(await tabs.boundingBox()).toEqual(start);
  expect(await balance.boundingBox()).toEqual(initial);
  expect(await page.locator(".listing .card").count()).toBeLessThan(45);
  await page.locator(".listing").last().scrollIntoViewIfNeeded();
  await expect(page.locator(".listing").last().locator(".card")).toBeVisible();
  await page.evaluate(() => window.scrollTo(0, 0));
  const surface = page.locator(".listing .physical").first();
  await page.emulateMedia({ reducedMotion: "no-preference" });
  await surface.hover({ position: { x: 30, y: 50 } });
  await expect(surface).not.toHaveCSS("transform", "none");
  await page.mouse.move(0, 0);
  await expect(surface).toHaveCSS("transform", "none");
  await page.emulateMedia({ reducedMotion: "reduce" });
  await page.getByRole("button", { name: "Verso", exact: true }).click();
  await expect(
    page.locator('.listing .cardRotor[data-back="true"]'),
  ).toHaveCount(180);
  await page.getByRole("button", { name: "Recto", exact: true }).click();
  await expect(
    page.locator('.listing .cardRotor[data-back="false"]'),
  ).toHaveCount(180);
  await expect(
    page.locator(".listing .cardSide:last-child").first(),
  ).toBeHidden();
  await page.screenshot({ path: info.outputPath("store.png") });
  await page.getByRole("searchbox").fill("vertigo");
  await page.locator(".listing").click();
  const sale = page.locator(".sale[open]");
  await expect(sale.locator(".coverTitle")).toHaveText("Vertigo");
  await page.screenshot({ path: info.outputPath("sale.png") });
  await sale.getByRole("button", { name: /Full Art/ }).click();
  await expect(sale.locator(".sealedPrint")).toBeVisible();
  await expect(sale.locator(".albumCrop,img")).toHaveCount(0);
  await sale.locator(".purchase").click();
  await expect(
    sale.locator(".f4 .poster img[data-ready]").first(),
  ).toBeVisible();
  await expect(sale.locator(".balanceAfter")).toContainText("350");
  await page.screenshot({ path: info.outputPath("revealed.png") });
  await expect(sale.getByRole("button", { name: /Full Art/ })).toBeDisabled();
  await sale.getByRole("button", { name: /Standard/ }).click();
  await sale.locator(".purchase").click();
  await expect(sale.locator(".balanceAfter")).toContainText("300");
  await expect(sale.getByRole("button", { name: /Standard/ })).toBeDisabled();
  await page.keyboard.press("Escape");
  await page.reload();
  await expect(page.locator(".walletBar")).toContainText("300");
  await page.setViewportSize({ width: 320, height: 780 });
  await navigate(page, "Magasin");
  await page.getByRole("button", { name: "Cartes", exact: true }).click();
  await page.getByRole("searchbox").fill("vertigo");
  await page.locator(".listing").click();
  await expect(sale.getByRole("button", { name: /Full Art/ })).toBeDisabled();
  await sale.getByRole("button", { name: /Holo/ }).click();
  await expect(sale.locator(".purchase")).toBeDisabled();
  await page.screenshot({ path: info.outputPath("mobile.png") });
  await page.keyboard.press("Escape");
  await navigate(page, "Profil");
  await expect(page.locator(".coffee")).toContainText("Buy Me a Coffee");
  await page.getByRole("button", { name: "Informations" }).click();
  await expect(page.locator(".aboutStudio")).toContainText(
    "intelligence artificielle",
  );
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(
    320,
  );
  await page.screenshot({ path: info.outputPath("about.png"), fullPage: true });
});
