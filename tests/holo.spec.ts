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
  await zoom.screenshot({ path: info.outputPath("holo.png") });
  await page.keyboard.press("Escape");
  await badge.click();
  await page.locator(".claimBar button").click();
  await expect(badge).toHaveCount(0);
});
