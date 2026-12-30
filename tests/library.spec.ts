import { test, expect, type Page } from "@playwright/test";
import { TOTP, Secret } from "otpauth";
import { randomUUID } from "node:crypto";
import films from "../data/sample.json";
import { catalogue } from "../data/draw";
async function choose(page: Page, name: string, option: string) {
  await page.getByRole("combobox", { name, exact: true }).click();
  await page.getByRole("option", { name: option, exact: true }).click();
}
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
  await choose(page, "Langue", "English");
  await expect(page.locator(".settings h2").last()).toHaveText("Preferences");
  await expect(page.locator("main h1")).toHaveCount(0);
  await choose(page, "Theme", "Carbon");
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
  expect((await post("draw", { series: 4, count: 7 })).status()).toBe(400);
  const pack = await (await post("draw", { series: 4, count: 10 })).json();
  expect(pack.pieces).toHaveLength(50);
  expect(
    Object.values(pack.inventory as Record<string, { qty: number }>).reduce(
      (sum, r) => sum + r.qty,
      0,
    ),
  ).toBe(50);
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
  await page
    .locator(".libraryHead")
    .getByText("Cartes", { exact: true })
    .last()
    .click();
  await choose(page, "Statut", "Obtenues");
  await expect(page.locator(".shelf article")).toHaveCount(5);
  await choose(page, "Série", "Science Fiction");
  await expect(page.locator(".shelf article")).toHaveCount(5);
  const qty = await page
    .locator(".shelf article")
    .filter({ hasText: "Full Art" })
    .count();
  await choose(page, "Rareté", "Full Art");
  await expect(page.locator(".shelf article")).toHaveCount(qty);
  await choose(page, "Statut", "Toutes");
  await expect(page.locator(".density button")).toHaveCount(3);
  for (const width of [375, 1440]) {
    await page.setViewportSize({ width, height: 812 });
    for (const n of width === 375 ? [1, 3, 6] : [1, 3, 6, 12, 24]) {
      await page
        .locator(".density")
        .getByRole("button", { name: String(n), exact: true })
        .click();
      await expect(page.locator(".stream.per" + n)).toBeVisible();
      expect(
        await page
          .locator(".stream")
          .evaluate(
            (e) => getComputedStyle(e).gridTemplateColumns.split(" ").length,
          ),
      ).toBe(n);
      expect(
        await page.evaluate(() => document.documentElement.scrollWidth),
      ).toBeLessThanOrEqual(width);
    }
  }
  await expect(page.locator(".shelf article")).toHaveCount(30);
  await page
    .locator(".density")
    .getByRole("button", { name: "3", exact: true })
    .click();
  await page.locator(".loadEdge").scrollIntoViewIfNeeded();
  await expect(page.locator(".shelf article")).toHaveCount(30);
});

test("Album, état des variantes et retour du zoom", async ({ page }) => {
  await page.addInitScript(() =>
    localStorage.setItem(
      "ct.guest",
      JSON.stringify({ "37165-2": { qty: 2, at: 1 } }),
    ),
  );
  await page.goto("/studio");
  await page.locator("nav").getByText("Collection").click();
  await page.getByRole("searchbox").fill("Tr");
  await page
    .locator(".albumEntry")
    .filter({ hasText: "The Truman Show" })
    .first()
    .click();
  await expect(page.locator(".variants article")).toHaveCount(5);
  const book = page.locator(".filmBook[open]");
  await expect(book.locator(".bookTop")).toHaveCount(1);
  await expect(book).not.toContainText("variantes obtenues");
  for (const key of ["ArrowRight", "ArrowRight", "ArrowLeft"])
    await page.keyboard.press(key);
  await expect(book.locator("h2")).toHaveText("The Truman Show");
  await expect(book.locator(".movieMeta")).toHaveCount(1);
  await expect(page.locator(".filmBook")).toHaveCSS("outline-style", "none");
  await expect(page.locator(".variants .collected .copies")).toContainText("×");
  await expect(page.locator(".variants .collected")).toContainText("Gold");
  await expect(page.locator(".variants .missingCard")).toHaveCount(4);
  const face = page.locator(".variants .missingCard article > .object").first();
  await expect(face.locator(".physical")).toHaveCSS("filter", /grayscale/);
  await face.hover();
  await expect(face.locator(".physical")).toHaveCSS("filter", /grayscale/);
  await face.click();
  await page.locator(".variants dialog[open] [aria-label=Fermer]").click();
  await expect(page.locator(".filmBook[open] h2")).toHaveText(
    "The Truman Show",
  );
  await page.keyboard.press("Escape");
  await expect(page.locator(".filmBook")).not.toBeVisible();
});

test("Les variantes restent ensemble et pivotent en collection", async ({
  page,
}) => {
  await page.emulateMedia({ reducedMotion: "no-preference" });
  await page.addInitScript(() =>
    localStorage.setItem(
      "ct.guest",
      JSON.stringify({ "37165-2": { qty: 2, at: 1 } }),
    ),
  );
  await page.goto("/studio");
  await page.locator("nav").getByText("Collection").click();
  await page
    .locator(".libraryHead")
    .getByRole("button", { name: "Cartes", exact: true })
    .click();
  await choose(page, "Trier", "Récentes");
  const items = page.locator(".stream .caption small");
  await expect(items.first()).toHaveText("The Truman Show");
  expect((await items.allTextContents()).slice(0, 5)).toEqual(
    Array(5).fill("The Truman Show"),
  );
  const first = page.locator(".stream article").first();
  const rotor = first.locator(".cardRotor");
  await first.getByTitle("Retourner Standard").click();
  await expect
    .poll(() =>
      rotor.evaluate((el) => new DOMMatrix(getComputedStyle(el).transform).m11),
    )
    .toBeCloseTo(-1);
  await first.getByTitle("Zoom Standard").click();
  await first.locator("dialog .object").click();
  await expect(first.locator("dialog .cardRotor")).toHaveAttribute(
    "data-back",
    "false",
  );
});

test("Mosaïque locale et voile réservé aux Full Art manquantes", async ({
  page,
}) => {
  await page.setViewportSize({ width: 1440, height: 950 });
  await page.addInitScript(() =>
    localStorage.setItem(
      "ct.guest",
      JSON.stringify({ "680-4": { qty: 1, at: 1 } }),
    ),
  );
  await page.goto("/studio");
  await page.locator("nav").getByText("Collection").click();
  await page
    .locator(".libraryHead")
    .getByRole("button", { name: "Cartes", exact: true })
    .click();
  await expect(page.locator(".stream.per6 img")).toHaveCount(0);
  await page.locator(".density").getByText("24", { exact: true }).click();
  await expect(page.locator(".stream.per24 .tile").first()).toBeVisible();
  await expect(page.locator(".stream img,.stream .cardRotor")).toHaveCount(0);
  await expect(
    page.locator(".stream .collected .f4 .albumCrop").first(),
  ).toHaveCSS("filter", "none");
  const masked = page.locator(".stream .missingCard .f4 .albumCrop").first();
  await expect(masked).toHaveCSS("filter", /blur/);
  await page
    .locator(".stream .missingCard .tile")
    .filter({ has: page.locator(".f4") })
    .first()
    .click();
  await expect(page.locator("dialog[open] .albumCrop")).toHaveCSS(
    "filter",
    /blur/,
  );
  await expect(page.locator("dialog[open] img")).toHaveCount(0);
  await page.keyboard.press("Escape");
  await expect(
    page.locator(".stream .missingCard .f0 .albumCrop").first(),
  ).toHaveCSS("filter", "none");
});

test("Logo animé, icône de page et cadre immobile à l’accueil", async ({
  page,
}) => {
  await page.emulateMedia({ reducedMotion: "no-preference" });
  let resume!: () => void;
  const gate = new Promise<void>((r) => (resume = r));
  await page.route("**/api/account", async (route) => {
    await gate;
    await route.continue();
  });
  await page.goto("/studio", { waitUntil: "domcontentloaded" });
  try {
    await expect(page.locator('link[rel="icon"]').first()).toHaveAttribute(
      "href",
      /favicon.ico/,
    );
    const lines = page.locator(".ctLoader svg > g > g");
    await expect(lines).toHaveCount(3);
    await expect(lines.first()).toHaveCSS("animation-name", "flowStroke");
    expect(
      new Set(
        await lines.evaluateAll((els) =>
          els.map((el) => getComputedStyle(el).animationDelay),
        ),
      ).size,
    ).toBe(3);
  } finally {
    resume();
  }
  const frame = page.locator(".editions button > span").first();
  await frame.hover();
  await expect(frame).toHaveCSS("transform", "none");
  await expect(frame).toHaveCSS("box-shadow", "none");
  await expect(page.locator(".ctLoader")).toHaveCount(0);
});
