import { test, expect } from "@playwright/test";
import { randomUUID } from "node:crypto";
import { execFileSync } from "node:child_process";
import { TOTP, Secret } from "otpauth";
import { readFile } from "node:fs/promises";
import { navigate } from "./navigation";

test("Vitrine inclinable avec retour au repos et agrandissement", async ({
  page,
}) => {
  await page.addInitScript(() => {
    localStorage.setItem(
      "ct.guest",
      JSON.stringify({ "680-3": { qty: 1, at: 1 } }),
    );
    localStorage.setItem("ct.showcase", '["680-3"]');
  });
  await page.goto("/studio");
  const tile = page.locator(".displayCards .tile").first();
  await tile.hover();
  await expect(tile.locator(".physical")).toHaveCSS("transform", "none");
  await page.emulateMedia({ reducedMotion: "no-preference" });
  await tile.hover({ position: { x: 30, y: 50 } });
  await expect(tile.locator(".physical")).not.toHaveCSS("transform", "none");
  await expect(tile.locator(".iris")).toHaveAttribute("style", /--ix/);
  await page.mouse.move(0, 0);
  await expect(tile.locator(".physical")).toHaveCSS("transform", "none");
  await tile.click();
  await expect(page.locator("dialog.cardZoom[open]")).toBeVisible();
});
test("Atelier privé, validation, permutation, export et reprise", async ({
  page,
  request,
}, info) => {
  const dir = process.env.CINETYPE_DATA_DIR_TEST;
  test.skip(
    !dir || !!process.env.STUDIO_URL || info.project.name !== "chromium",
    "Base locale de test isolée requise",
  );
  const name = "user_" + randomUUID().slice(0, 8),
    password = randomUUID();
  const send = (action: string, data = {}, client = page.request) =>
    client.post("/api/account", {
      headers: { "X-Cinetype": "1" },
      data: { action, ...data },
    });
  const desk = (op: string, data = {}) => send("atelier", { op, ...data });
  expect((await desk("list")).status()).toBe(403);
  await send("register", { name, password });
  expect((await desk("list")).status()).toBe(403);
  const { secret } = await (await send("setup", { password })).json();
  const otp = new TOTP({ secret: Secret.fromBase32(secret) }).generate({
    timestamp: Date.now() - 30000,
  });
  expect((await send("confirm", { otp })).ok()).toBeTruthy();
  expect((await desk("list")).status()).toBe(403);
  execFileSync(
    process.execPath,
    ["--import", "tsx", "scripts/atelier.ts", name],
    { env: { ...process.env, CINETYPE_DATA_DIR: dir } },
  );
  await send("register", { name: "other_" + name, password }, request);
  for (const op of ["list", "save", "search", "detail"])
    expect(
      (await send("atelier", { op, atelier: true, name }, request)).status(),
    ).toBe(403);
  await page.route("**/t/p/**", (r) => r.abort());
  await page.setViewportSize({ width: 1320, height: 1010 });
  await page.goto("/studio");
  await navigate(page, "Profil");
  expect((await send("identity", {}, request)).status()).toBe(403);
  await page.locator(".profileTabs").getByText("Identity").click();
  await expect(page.locator(".identityPanel .palette")).toBeVisible();
  await page.locator(".identity").getByText("Cards").click();
  await expect(page.locator(".identityPanel article")).toHaveCount(5);
  const target = "other_" + name;
  const pilot = (op: string, who = target) => send("pilot", { op, name: who });
  for (const op of ["overview", "revoke", "suspend", "restore"])
    expect(
      (await send("pilot", { op, name, atelier: true }, request)).status(),
    ).toBe(403);
  expect((await pilot("suspend", name)).status()).toBe(400);
  const credentials = { name: target, password };
  const buy = await send("buy", { id: 426, finish: 0, cost: 50 }, request);
  expect(buy.ok()).toBeTruthy();
  const report = await (await pilot("overview")).json();
  const account = report.accounts.find(
    (u: { name: string }) => u.name === target,
  );
  expect(account.copies).toBe(1);
  expect(account.balance).toBe(790);
  expect(Object.keys(account).sort()).toEqual([
    "balance",
    "blocked",
    "copies",
    "mfa",
    "name",
    "provider",
    "sessions",
    "variants",
  ]);
  await page.getByRole("button", { name: "Pilotage" }).click();
  const row = page.locator(".roster button").filter({ hasText: target });
  await expect(row).toBeVisible();
  await page.screenshot({ path: info.outputPath("pilot.png"), fullPage: true });
  await row.click();
  const modal = page.locator(".pilotDialog[open]");
  await modal.getByText("Suspendre", { exact: true }).click();
  await modal.getByText("Confirmer", { exact: false }).click();
  await expect(row).toContainText("Suspendu");
  expect(
    (await send("buy", { id: 426, finish: 1, cost: 125 }, request)).status(),
  ).toBe(401);
  expect((await send("login", credentials, request)).status()).toBe(403);
  await page.setViewportSize({ width: 360, height: 800 });
  await row.click();
  await modal.getByText("Réactiver", { exact: true }).click();
  await modal.getByText("Confirmer", { exact: false }).click();
  await expect(row).toContainText("Actif");
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(
    360,
  );
  await page.screenshot({
    path: info.outputPath("pilot-mobile.png"),
    fullPage: true,
  });
  expect((await send("login", credentials, request)).ok()).toBeTruthy();
  expect((await pilot("revoke")).ok()).toBeTruthy();
  expect(
    (await send("buy", { id: 426, finish: 1, cost: 125 }, request)).status(),
  ).toBe(401);
  await page.setViewportSize({ width: 1320, height: 1010 });
  const workshop = page.getByRole("button", { name: "Atelier", exact: true });
  await workshop.click();
  await expect(page.locator(".workshop .editions button")).toHaveCount(6);
  await page.screenshot({ path: info.outputPath("atelier.png") });
  await page.locator(".workshop .editions button").nth(1).click();
  const saved = page.getByText("Enregistré", { exact: true });
  await expect(page.locator(".filmRail button")).toHaveCount(30);
  await page
    .locator(".filmRail button")
    .filter({ hasText: "Ex Machina" })
    .click();
  const cards = page.locator(".proofCard img");
  await expect(cards.first()).toBeVisible();
  const original = await cards.first().getAttribute("src");
  await page.locator(".swap").click();
  await expect(cards.last()).toHaveAttribute("src", original!);
  await page.getByRole("button", { name: "Valider", exact: true }).click();
  await page.locator(".proofCard").last().click();
  await page.getByRole("button", { name: "Refuser", exact: true }).click();
  await page.getByLabel("Note de sélection").fill("Choisir un autre plan");
  await expect(saved).toBeVisible();
  await page.screenshot({
    path: info.outputPath("review.png"),
    fullPage: true,
  });
  const downloaded = page.waitForEvent("download");
  await page.getByText("Exporter", { exact: true }).click();
  const file = await (await downloaded).path();
  const draft = JSON.parse(await readFile(file, "utf8"));
  const film = draft.entries.find(
    (r: { film: { title: string } }) => r.film.title === "Ex Machina",
  );
  expect(film.prints.map((p: { status: string }) => p.status)).toEqual([
    "yes",
    "yes",
    "yes",
    "yes",
    "no",
  ]);
  expect(film.prints[4].rejected).toEqual([film.prints[4].path]);
  await expect(
    page.locator(".proofCard").first().locator(".coverTitle"),
  ).toHaveCount(0);
  const rec = (await (await desk("list")).json()).items[0];
  expect((await desk("save", { ...rec, revision: 0 })).status()).toBe(409);
  expect(
    (
      await desk("save", {
        ...rec,
        draft: { ...draft, entries: [...draft.entries, draft.entries[0]] },
      })
    ).status(),
  ).toBe(400);
  expect(
    (
      await desk("save", {
        ...rec,
        draft: { ...draft, entries: [draft.entries[0], draft.entries[0]] },
      })
    ).status(),
  ).toBe(400);
  const queries: string[] = [];
  await page.route("**/api/account", async (route) => {
    const body = route.request().postDataJSON();
    if (body?.action !== "atelier") return route.continue();
    if (body.op === "list") {
      const response = await route.fetch();
      return route.fulfill({
        response,
        json: { ...(await response.json()), online: true },
      });
    }
    const film = {
      id: 99887766,
      title: "1917",
      date: "2019-12-25",
      runtime: 0,
      language: "en",
      posters: ["/poster.jpg"],
      backdrops: ["/still.jpg"],
    };
    if (body.op === "search") {
      queries.push(body.q);
      return route.fulfill({
        json: {
          films:
            body.q === "1917"
              ? [film, { ...film, id: 99887765, date: "2000" }]
              : [],
        },
      });
    }
    if (body.op === "detail") {
      queries.push(body.q);
      return route.fulfill({ json: { films: [{ ...film, runtime: 119 }] } });
    }
    return route.continue();
  });
  await page.reload();
  await navigate(page, "Profil");
  await workshop.click();
  await page.locator(".draftLine").first().click();
  await page
    .locator(".filmRail button")
    .filter({ hasText: "Ex Machina" })
    .click();
  await expect(page.getByLabel("Note de sélection")).toHaveValue(
    "Choisir un autre plan",
  );
  await page.getByLabel("Retour aux boosters").click();
  await page.locator(".workshop input[type=file]").setInputFiles(file);
  await expect(page.locator(".filmRail button")).toHaveCount(30);
  await page.getByLabel("Retour aux boosters").click();
  await page.getByText("Nouveau booster", { exact: true }).click();
  await page.locator(".bench aside .tool").click();
  await page.getByLabel("Rechercher un film").fill("Vertigo");
  await page.locator(".choicesFilms button").click();
  await page.locator(".filmPicker .solid").click();
  await expect(saved).toBeVisible();
  await page.setViewportSize({ width: 360, height: 800 });
  await page.screenshot({
    path: info.outputPath("mobile.png"),
    fullPage: true,
  });
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(
    360,
  );
  await page.locator(".proofActions input").uncheck();
  await page.getByRole("button", { name: "Valider", exact: true }).click();
  await expect(saved).toBeVisible();
  await expect(page.locator(".verdicts button").first()).toContainText(
    "Validé",
  );
  await expect(page.locator(".verdicts button").nth(1)).toContainText(
    "À revoir",
  );
  await page.locator(".bench aside .tool").click();
  await page.getByLabel("Rechercher un film").fill("1917");
  await expect(page.locator(".choicesFilms button")).toHaveCount(2);
  await page
    .locator(".choicesFilms button")
    .filter({ hasText: "2019" })
    .click();
  await page.locator(".filmPicker .solid").click();
  await expect(page.locator(".filmRail button")).toHaveCount(2);
  await expect(saved).toBeVisible();
  expect(queries.slice(-2)).toEqual(["1917", "99887766"]);
  await send("logout");
  expect((await pilot("overview")).status()).toBe(403);
  expect((await desk("list")).status()).toBe(403);
});
