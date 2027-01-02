import { identityFixture, showIdentity } from "./navigation";
import { test, expect } from "@playwright/test";
import { readFile } from "node:fs/promises";

test("Identity · boucle, pause clavier et mouvement réduit", async ({
  page,
}, info) => {
  await page.emulateMedia({ reducedMotion: "no-preference" });
  await identityFixture(page);
  await page.goto("/studio");
  await showIdentity(page);
  await page.locator(".identity").evaluate((el) => {
    new MutationObserver(() =>
      el.setAttribute("data-refreshed", "yes"),
    ).observe(el.closest("main")!, {
      attributes: true,
      attributeFilter: ["aria-busy"],
    });
  });
  for (const name of ["Cards", "Materials", "Brand", "Loader"])
    await page.locator(".identity").getByText(name, { exact: true }).click();
  await expect(page.locator(".identity")).not.toHaveAttribute(
    "data-refreshed",
    "yes",
  );
  const layer = page.locator(".loaderStage svg > g > g").first();
  const button = page.locator(".loaderControls button");
  await expect(button).toBeVisible({ timeout: 15000 });
  await expect(layer).toHaveCSS("animation-play-state", "running");
  await expect(layer).toHaveCSS("animation-iteration-count", "infinite");
  await button.press("Space");
  await expect(layer).toHaveCSS("animation-play-state", "paused");
  await button.press("Enter");
  await expect(layer).toHaveCSS("animation-play-state", "running");
  await page.emulateMedia({ reducedMotion: "reduce" });
  await expect(layer).toHaveCSS("animation-play-state", "paused");
  await button.press("Enter");
  await expect(layer).toHaveCSS("animation-play-state", "running");
  for (const width of [1440, 390, 320]) {
    await page.setViewportSize({ width, height: 844 });
    expect(
      await page.evaluate(() => document.documentElement.scrollWidth),
    ).toBeLessThanOrEqual(width);
    if (info.project.name === "chromium")
      await page.screenshot({
        path: info.outputPath("loader-" + width + ".png"),
      });
  }
});

test("Full Art obtenue · aperçu immédiat puis détail local et original", async ({
  page,
}, info) => {
  await page.addInitScript(() =>
    localStorage.setItem(
      "ct.guest",
      JSON.stringify({ "680-4": { qty: 1, at: 1 } }),
    ),
  );
  let detail!: () => void, original!: () => void;
  const waitDetail = new Promise<void>((r) => (detail = r)),
    waitOriginal = new Promise<void>((r) => (original = r));
  await page.route("**/details/*.webp", async (route) => {
    await waitDetail;
    await route.continue();
  });
  await page.route("**/t/p/original/**", async (route) => {
    await waitOriginal;
    const file = new URL(route.request().url()).pathname
      .split("/")
      .pop()!
      .replace(".jpg", ".webp");
    await route.fulfill({
      contentType: "image/webp",
      body: await readFile("public/details/" + file),
    });
  });
  try {
    await page.goto("/studio");
    await page.locator("nav").getByText("Collection").click();
    const entry = page.locator(".albumEntry.collected").first();
    await expect(entry).toBeVisible({ timeout: 15000 });
    await entry.press("Enter");
    const card = page.locator(".variants .collected");
    await expect(card.locator(".albumCrop")).toBeVisible();
    await expect(card.locator(".progressive")).toHaveAttribute(
      "loading",
      "eager",
    );
    await expect(card.locator(".progressive")).toHaveCSS("opacity", "0");
    const trigger = card.locator("article > .object");
    await trigger.press("Enter");
    const zoom = card.locator("dialog[open]");
    await expect(zoom.locator(".albumCrop")).toBeVisible();
    await expect(zoom.locator(".originalPoster")).toHaveAttribute(
      "fetchpriority",
      "high",
    );
    detail();
    await expect(zoom.locator(".progressive:not(.originalPoster)")).toHaveCSS(
      "opacity",
      "1",
      { timeout: 15000 },
    );
    await expect(zoom.locator(".originalPoster")).toHaveCSS("opacity", "0");
    if (info.project.name === "chromium")
      await page.screenshot({ path: info.outputPath("full.png") });
    original();
    await expect(zoom.locator(".originalPoster")).toHaveCSS("opacity", "1", {
      timeout: 15000,
    });
    await page.keyboard.press("Escape");
    await expect(trigger).toBeFocused();
    await page.keyboard.press("Escape");
    await expect(entry).toBeFocused();
  } finally {
    detail();
    original();
  }
});
