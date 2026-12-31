import { test, expect } from "@playwright/test";
test("Holo, lumière sur le recto uniquement et pastille de mission", async ({
  page,
}, info) => {
  await page.setViewportSize({ width: 1200, height: 840 });
  await page.addInitScript(() => {
    localStorage.setItem(
      "ct.guest",
      JSON.stringify({ "680-3": { qty: 1, at: 1 } }),
    );
    localStorage.setItem("ct.showcase", '["680-3"]');
  });
  await page.goto("/studio");
  const badge = page.locator("nav button[data-notice]");
  await expect(badge).toHaveText("Mission");
  await page.locator(".displayCards .tile").click();
  const zoom = page.locator("dialog.cardZoom[open]");
  await expect(zoom.locator(".poster .iris")).toHaveCount(1);
  await expect(zoom.locator(".back .iris")).toHaveCount(0);
  await zoom.locator(".object").hover({ position: { x: 50, y: 80 } });
  const iris = zoom.locator(".iris");
  expect(await iris.getAttribute("style")).toBeNull();
  await page.emulateMedia({ reducedMotion: "no-preference" });
  await zoom.locator(".object").hover({ position: { x: 90, y: 100 } });
  await expect(iris).toHaveAttribute("style", /--ix/);
  await expect(zoom.locator(".cardSide[aria-hidden=true]")).toHaveCSS(
    "visibility",
    "hidden",
  );
  await zoom.screenshot({ path: info.outputPath("holo.png") });
  await zoom.locator(".modalbar button").first().click();
  await expect(zoom.locator(".cardSide:first-child")).toBeHidden();
  await expect(zoom.locator(".cardSide:last-child")).toBeVisible();
  await page.keyboard.press("Escape");
  await badge.click();
  await page.locator(".claimBar button").click();
  await expect(badge).toHaveCount(0);
});
test("Ex Machina conserve son image et son cadre sans atlas ni réseau", async ({
  page,
}, info) => {
  await page.setViewportSize({ width: 1100, height: 840 });
  await page.addInitScript(() => {
    localStorage.setItem(
      "ct.guest",
      JSON.stringify({ "264660-3": { qty: 1, at: 1 } }),
    );
    localStorage.setItem("ct.showcase", '["264660-3"]');
  });
  await page.route(/(scenes\.webp|\/details\/|\/t\/p\/)/, (r) => r.abort());
  await page.goto("/studio");
  await page.locator(".displayCards .tile").click();
  const card = page.locator("dialog.cardZoom[open] .card.f3:not(.back)");
  await expect(card.locator(".poster")).toHaveCSS(
    "background-image",
    /data:image\/webp/,
  );
  await expect(card).not.toHaveCSS("clip-path", "none");
  await page.emulateMedia({ reducedMotion: "no-preference" });
  const frame = card.locator(".frame");
  const ink = await frame.evaluate(
    (el) => getComputedStyle(el).backgroundColor,
  );
  await card.hover({ position: { x: 40, y: 80 } });
  await expect(card.locator(".diffraction")).toHaveAttribute(
    "style",
    /--foil-angle/,
  );
  await expect(frame).toHaveCSS("background-color", ink);
  await expect(card.locator(".diffraction")).toHaveCSS("transform", "none");
  await card.screenshot({ path: info.outputPath("slow-holo.png") });
  await page.keyboard.press("Escape");
  await page.locator("nav").getByText("Collection").click();
  await page.getByRole("searchbox").fill("Ex Machina");
  const tile = page.locator(".albumEntry .card.f3");
  await tile.hover({ position: { x: 28, y: 34 } });
  await expect(tile.locator(".diffraction")).toHaveAttribute(
    "style",
    /--foil-angle/,
  );
  await expect(tile.locator(".poster")).toHaveCSS(
    "background-image",
    /data:image\/webp/,
  );
  await expect(tile.locator(".frame")).toHaveCSS("background-color", ink);
});
