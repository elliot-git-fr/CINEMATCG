import { test, expect } from "@playwright/test";
import { draw } from "../data/draw";
import films from "../data/sample.json";
import { series } from "../art/tokens";

test("cinq films différents par série", () => {
  series.forEach((_, index) => {
    const cards = draw(films, index);
    expect(new Set(cards.map((c) => c.film.id)).size).toBe(5);
    expect(cards.map((c) => c.finish)).toEqual([0, 1, 2, 3, 4]);
  });
});
for (const reducedMotion of ["reduce", "no-preference"] as const) {
  test(
    "ouverture, bilan et nouveau tirage · " + reducedMotion,
    async ({ page }) => {
      await page.emulateMedia({ reducedMotion });
      await page.setViewportSize(
        reducedMotion === "reduce"
          ? { width: 375, height: 720 }
          : { width: 1240, height: 840 },
      );
      await page.goto("/studio");
      await page.locator("nav").getByText("Boosters").click();
      await page.getByLabel("Ouvrir Animation").tap();
      const dialog = page.locator(".opening[open]");
      const next = dialog.locator(".nextCard");
      await expect(next).toBeEnabled({ timeout: 15000 });
      const titles = [];
      for (let i = 0; i < 5; i++) {
        if (i % 2) await dialog.locator(".reveal").tap();
        else await next.click();
        await expect(dialog.locator(".filmLabel b")).toBeVisible({
          timeout: 12000,
        });
        titles.push(await dialog.locator(".filmLabel b").textContent());
        await expect(dialog.locator(".showing .f" + i)).toHaveCount(1);
      }
      expect(new Set(titles).size).toBe(5);
      await next.click();
      await expect(dialog.locator(".recap .card")).toHaveCount(5);
      expect(
        await dialog.evaluate((el) => el.scrollWidth - el.clientWidth),
      ).toBe(0);
      await next.click();
      await expect(dialog.locator(".sleeve")).toBeVisible();
      await page.keyboard.press("Escape");
      await expect(dialog).toHaveCount(0);
    },
  );
}
test("Lot de cinq boosters, ouverture immédiate et son coupé", async ({
  page,
}) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto("/studio");
  await page.locator("nav").getByText("Boosters").click();
  await page.getByLabel("Ouvrir Animation").click();
  await page.getByRole("button", { name: "5 boosters", exact: true }).click();
  await page.locator(".audioToggle").click();
  await expect(page.locator(".audioToggle")).toHaveAttribute(
    "aria-pressed",
    "false",
  );
  await page.locator(".allCards").click();
  await expect(page.locator(".recap .card")).toHaveCount(25, {
    timeout: 20000,
  });
  await expect(page.locator(".recapPack")).toHaveCount(5);
  const recap = page.locator(".recap");
  expect(
    await recap.evaluate(
      (e) =>
        e.scrollHeight > e.clientHeight && e.scrollWidth <= e.clientWidth + 1,
    ),
  ).toBeTruthy();
  await page.keyboard.press("Escape");
  expect(
    await page.evaluate(() =>
      Object.values(
        JSON.parse(localStorage.getItem("ct.guest")!) as Record<
          string,
          { qty: number }
        >,
      ).reduce((n, r) => n + r.qty, 0),
    ),
  ).toBe(25);
});
