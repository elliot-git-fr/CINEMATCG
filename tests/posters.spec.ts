import { test, expect } from "@playwright/test";
import { navigate } from "./navigation";
import { today } from "../data/economy";
import groups from "../data/series.json";

test("Holo visible avant les détails, de la révélation au bilan", async ({
  page,
}, info) => {
  const pieces = groups[0]
    .slice(0, 5)
    .map((id, i) => ({ id, finish: i % 2 === 0 ? 3 : 0 }));
  const state = {
    user: { name: "cinema", lang: "fr", theme: "light" },
    inventory: {},
    wallet: today(),
  };
  await page.route("**/api/account", (route) => {
    const action = route.request().postDataJSON()?.action;
    return route.fulfill({
      json:
        action === "contacts"
          ? { notices: [], incoming: [], referrals: 0 }
          : { ...state, pieces },
    });
  });
  let release!: () => void;
  const gate = new Promise<void>((r) => (release = r));
  await page.route("**/details/*.webp", async (route) => {
    await gate;
    await route.continue();
  });
  await page.route("**/t/p/**", (route) => route.abort());
  try {
    await page.goto("/studio");
    await navigate(page, "Magasin");
    await page.getByLabel("Ouvrir Original").click();
    await page.locator(".nextCard").click();
    const first = page.locator(".showing .f3");
    await expect(first.locator(".albumCrop")).toBeVisible({ timeout: 12000 });
    await expect(first.locator(".iris")).toBeVisible();
    await expect(first.locator(".progressive").first()).toHaveCSS(
      "opacity",
      "0",
    );
    await page.locator(".allCards").click();
    const summary = page.locator(".recap");
    await expect(summary.locator(".f3 .albumCrop:visible")).toHaveCount(3);
    await expect(summary.locator(".f3 .iris")).toHaveCount(3);
    await expect(summary.locator(".object").first()).toHaveCSS("opacity", "1");
    await page.screenshot({ path: info.outputPath("recap.png") });
    release();
    await expect(summary.locator(".f3 .progressive[data-ready]")).toHaveCount(
      3,
      { timeout: 15000 },
    );
    await expect(summary.locator(".f3 .albumCrop:visible")).toHaveCount(0);
  } finally {
    release();
  }
});
test("Vitrine : choisir une place précise puis agrandir sans modifier", async ({
  page,
}, info) => {
  await page.addInitScript(() => {
    localStorage.setItem(
      "ct.guest",
      JSON.stringify({
        "693134-4": { qty: 1, at: 1 },
        "426-4": { qty: 1, at: 1 },
        "300668-4": { qty: 1, at: 1 },
      }),
    );
  });
  await page.route("**/t/p/**", (route) => route.abort());
  await page.goto("/studio");
  await page
    .getByRole("button", { name: "Ajouter une carte à l’emplacement 3" })
    .press("Enter");
  await page
    .locator(".caseGrid button")
    .filter({ hasText: "Annihilation" })
    .click();
  await page.locator(".showcaseWindow footer button").click();
  await expect(
    page.locator(".displayCards article:nth-child(3) .tile"),
  ).toBeVisible();
  await page.reload();
  await expect(
    page.locator(".displayCards article:nth-child(3) .tile"),
  ).toBeVisible();
  await page.locator(".emptySlot").first().click();
  for (const name of ["Dune", "Vertigo"])
    await page.locator(".caseGrid button").filter({ hasText: name }).click();
  await page.locator(".showcaseWindow footer button").click();
  await expect(page.locator(".displayCards .grain")).toHaveCount(3);
  await expect(
    page.locator(".displayCards .holo,.displayCards .iris,.emptySlot"),
  ).toHaveCount(0);
  await expect(
    page.locator(".displayCards .progressive[data-ready]"),
  ).toHaveCount(3, { timeout: 15000 });
  await page
    .locator(".displayCards")
    .screenshot({ path: info.outputPath("gallery.png") });
  await page.locator(".displayCards .tile").nth(1).click();
  await expect(page.locator(".cardZoom[open]")).toBeVisible();
  await expect(page.locator(".showcaseWindow")).not.toBeVisible();
  await page.keyboard.press("Escape");
  await page.locator(".caseBar button").click();
  await expect(page.locator(".pinned button")).toHaveCount(3);
});
