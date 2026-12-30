import { test, expect } from "@playwright/test";
import { draw } from "../data/draw";
import films from "../data/sample.json";
import { series } from "../art/tokens";

test("cinq films différents par série", () => {
  series.forEach((_, index) => {
    const cards = draw(films, index);
    expect(new Set(cards.map((c) => c.film.id)).size).toBe(5);
    expect(cards.every((c) => c.finish >= 0 && c.finish < 5)).toBe(true);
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
        const tier = await dialog
          .locator(".showing")
          .evaluate((el) => Number(el.className.match(/rarity(\d)/)![1]));
        if (tier >= 3) {
          await expect(dialog.locator(".aurora.rarity" + tier)).toHaveCount(1);
          if (reducedMotion === "no-preference")
            await expect(dialog.locator(".showing .pivot")).toHaveCSS(
              "animation-delay",
              tier === 3 ? "0.72s" : "1.05s",
            );
        }
        titles.push(await dialog.locator(".filmLabel b").textContent());
        await expect(dialog.locator(".showing .f" + tier)).toHaveCount(1);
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
test("Lot de cinq boosters, ouverture tactile et son coupé", async ({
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
  await expect(page.locator(".allCards")).toHaveCount(0);
  await expect(page.locator(".batchPicker")).toHaveCSS("--pos", "1");
  await page.locator(".reveal").tap();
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
        JSON.parse(localStorage.getItem("ct.game")!).inventory as Record<
          string,
          { qty: number }
        >,
      ).reduce((n, r) => n + r.qty, 0),
    ),
  ).toBe(25);
});

test("Le sélecteur conserve ses trois libellés pendant le glissement", async ({
  page,
}) => {
  await page.emulateMedia({ reducedMotion: "no-preference" });
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto("/studio");
  await page.locator("nav").getByText("Boosters").click();
  await page.getByLabel("Ouvrir Animation").click();
  const picker = page.locator(".batchPicker");
  const button = page.locator(".nextCard");
  await expect(button).toHaveText("Ouvrir");
  const width = await button.evaluate((el) => el.clientWidth);
  for (const [index, other] of [
    [1, 2],
    [2, 0],
    [0, 1],
  ]) {
    await picker.locator("button").nth(index).click();
    await expect(button).toHaveText("Ouvrir");
    expect(await button.evaluate((el) => el.clientWidth)).toBe(width);
    await expect(picker.locator("button").nth(other)).toHaveCSS(
      "mix-blend-mode",
      "normal",
    );
    await expect(picker.locator(".batchInk")).not.toHaveCSS(
      "clip-path",
      "none",
    );
    await expect(picker.locator("button")).toHaveText([
      "1 booster",
      "5 boosters",
      "10 boosters",
    ]);
  }
});
