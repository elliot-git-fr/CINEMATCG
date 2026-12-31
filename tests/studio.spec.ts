import { navigate } from "./navigation";
// Vérification des dimensions sur le même échantillon, indépendamment du jeton local.
import { test, expect } from "@playwright/test";
import films from "../data/sample.json";
import { links } from "../data/model";
test("catalogue", () => {
  expect(new Set(films.map((f) => f.id)).size).toBe(20);
  for (const film of films) {
    expect(film.imdb).toMatch(/^tt\d+$/);
    expect(links(film).Letterboxd).toBe(
      "https://letterboxd.com/tmdb/" + film.id + "/",
    );
    expect(film.letterboxd).toContain("letterboxd.com/film/");
  }
});
test("grilles et interactions", async ({ page }, info) => {
  await page.goto("/studio");
  const button = (name: string) =>
    page.getByRole("button", { name, exact: true });
  await page.waitForLoadState("networkidle");
  for (const w of [320, 375, 390, 430, 768, 1024, 1440, 1920, 2560]) {
    await page.setViewportSize({ width: w, height: w < 620 ? 844 : 980 });
    for (const name of [
      "Magasin",
      "Cards",
      "Brand",
      "Materials",
      "Responsive",
    ]) {
      if (["Cards", "Brand", "Materials", "Responsive"].includes(name))
        await navigate(page, "Identity");
      if (name === "Magasin") await navigate(page, name);
      else await button(name).click();
      await expect(page.locator("h1")).toHaveText(name);
      expect(
        await page.evaluate(() => document.documentElement.scrollWidth),
        name + " " + w,
      ).toBeLessThanOrEqual(w + 1);
      for (const [selector, ratio] of [
        [".card", 63 / 88],
        [".pack", 5 / 8],
      ] as const) {
        for (const r of await page
          .locator(selector)
          .evaluateAll((els) => els.map((e) => e.clientWidth / e.clientHeight)))
          expect(Math.abs(r - ratio)).toBeLessThan(0.008);
      }
      if (
        info.project.name === "chromium" &&
        [390, 1440].includes(w) &&
        ["Magasin", "Cards"].includes(name)
      ) {
        await page.evaluate(async () => {
          await document.fonts.ready;
          await Promise.all(
            [...document.querySelectorAll<HTMLImageElement>("main img")].map(
              (img) => {
                img.loading = "eager";
                return img.decode();
              },
            ),
          );
        });
        if (name === "Cards")
          await expect(page.locator(".poster img")).toHaveCount(5);
        await expect(page.locator("main")).toHaveAttribute(
          "aria-busy",
          "false",
        );
        await page.screenshot({
          path: "captures/" + name + "-" + w + ".png",
          fullPage: true,
        });
      }
    }
  }
  await page.setViewportSize({ width: 375, height: 812 });
  await navigate(page, "Magasin");
  await expect(page.locator('.pack[aria-busy="false"]')).toHaveCount(12);
  await expect(page.locator(".packTitle").nth(4)).toHaveText("Animation");
  await expect(page.locator(".packTitle").nth(5)).toHaveText("Cinéma français");
  await button("Verso").tap();
  await expect(
    page.locator('.packSide[aria-hidden="false"] .reverse'),
  ).toHaveCount(6);
  await page.locator(".wrapper").first().tap();
  await expect(page.locator("dialog.opening")).toBeVisible();
  await page.keyboard.press("Escape");
  await expect(page.locator("dialog[open]")).toHaveCount(0);
  await page.getByTitle("Zoom Original").tap();
  await page.locator("dialog[open]").getByTitle("Retourner Original").tap();
  await expect(
    page.locator('dialog[open] .packSide[aria-hidden="false"] .packTitle'),
  ).toHaveText("Original");
  await button("Fermer").tap();
  await expect(button("Matière")).toHaveCount(0);
  await button("Recto").tap();
  await expect(page.locator('.packRotor[data-back="false"]')).toHaveCount(6);
});
test("100 cartes", async ({ page }) => {
  await page.goto("/studio");
  await page.waitForLoadState("networkidle");
  await page.getByText("Identity", { exact: true }).click();
  await page.locator(".identity").getByText("Cards").click();
  await expect(
    page.locator(".cardHead").filter({ hasText: "Cinétype" }),
  ).toHaveCount(0);
  await expect(
    page.locator('.cardSide[aria-hidden="false"] .f4 .cardFoot'),
  ).toHaveCount(0);
  await expect(page.locator(".f4 .poster img")).toHaveCSS(
    "object-fit",
    "cover",
  );
  for (let i = 0; i < 20; i++) {
    await page.locator("select").first().selectOption(String(i));
    await expect(
      page.locator('.cardSide[aria-hidden="false"] .coverTitle span'),
    ).toHaveText(Array(4).fill(films[i].title));
    await page.locator(".toolbar .modes button").last().click();
    await expect(
      page.locator('.cardSide[aria-hidden="false"] .synopsis b'),
    ).toHaveText(Array(5).fill(films[i].director));
    expect(
      await page
        .locator('.cardSide[aria-hidden="false"] .synopsis')
        .first()
        .evaluate((e) => e.scrollHeight - e.clientHeight),
      films[i].title,
    ).toBeLessThan(2);
    await page.locator(".toolbar .modes button").first().click();
  }
});
test("survol sans sélection et retour au repos", async ({ page }) => {
  await page.emulateMedia({ reducedMotion: "no-preference" });
  await page.goto("/studio");
  await page.waitForLoadState("networkidle");
  await page.locator("nav").getByText("Magasin").click();
  const pack = page.locator(".wrapper").first();
  await expect(pack).toHaveJSProperty("tabIndex", 0);
  await pack.hover({ position: { x: 40, y: 80 } });
  await expect(pack.locator('.packSide[aria-hidden="false"] .glare')).toHaveCSS(
    "opacity",
    "1",
  );
  const travel = await pack
    .locator('.packSide[aria-hidden="false"] .glare')
    .evaluate(
      (el) =>
        Math.abs(new DOMMatrix(getComputedStyle(el).transform).m41) /
        el.clientWidth,
    );
  expect(travel).toBeLessThan(0.03);
  await expect(pack.locator(".physical")).not.toHaveCSS("transform", "none");
  await page.mouse.move(0, 0);
  await expect(pack.locator('.packSide[aria-hidden="false"] .glare')).toHaveCSS(
    "opacity",
    "0",
  );
  await expect(pack.locator(".physical")).toHaveCSS("transform", "none");
  await page.getByText("Identity", { exact: true }).click();
  await page.locator(".identity").getByText("Cards").click();
  const card = page.locator("article").nth(3).locator(".object").first();
  await card.hover({ position: { x: 30, y: 55 } });
  await expect(card.locator('.cardSide[aria-hidden="false"] .glare')).toHaveCSS(
    "opacity",
    "1",
  );
  await expect(
    card.locator('.cardSide[aria-hidden="false"] .diffraction'),
  ).toHaveAttribute("style", /--foil-angle/);
  const before = await card
    .locator(".physical")
    .evaluate((el) => getComputedStyle(el).transform);
  await card.hover({ position: { x: 160, y: 180 } });
  await expect(card.locator(".physical")).not.toHaveCSS("transform", before);
  await page.mouse.move(0, 0);
  await expect(card.locator(".physical")).toHaveCSS("transform", "none");
});
test("le sachet reste invisible tant que la texture manque", async ({
  page,
}) => {
  let release!: () => void;
  const gate = new Promise<void>((resolve) => {
    release = resolve;
  });
  await page.route("**/foil0.webp", async (route) => {
    await gate;
    await route.continue();
  });
  await page.goto("/studio", { waitUntil: "domcontentloaded" });
  await page.locator("nav").getByText("Magasin").click();
  const first = page.locator('.packSide[aria-hidden="false"] .pack.p0');
  try {
    await expect(
      page.locator('.packSide[aria-hidden="false"] .pack.p1'),
    ).toHaveAttribute("aria-busy", "false");
    await expect(first).toHaveCSS("visibility", "hidden");
  } finally {
    release();
  }
  await expect(first).toHaveCSS("opacity", "1");
  await expect(first.locator("img")).toHaveCount(3);
});

test("rotation du sachet et zoom sans contour", async ({ page }) => {
  await page.emulateMedia({ reducedMotion: "no-preference" });
  await page.goto("/studio");
  await page.locator("nav").getByText("Magasin").click();
  const rotor = page.locator(".packRotor").first();
  const handle = await rotor.elementHandle();
  await page.getByRole("button", { name: "Verso", exact: true }).click();
  await expect(rotor).toHaveAttribute("data-back", "true");
  expect(await handle!.evaluate((node) => node.isConnected)).toBe(true);
  await expect(rotor).toHaveCSS("transition-property", "transform");
  await expect
    .poll(() =>
      rotor.evaluate((el) => new DOMMatrix(getComputedStyle(el).transform).m11),
    )
    .toBeCloseTo(-1);
  await page.getByTitle("Zoom Original").click();
  await expect(page.locator("dialog[open]")).toHaveCSS("outline-style", "none");
});
