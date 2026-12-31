import { test, expect } from "@playwright/test";
import { randomUUID } from "node:crypto";
import { navigate } from "./navigation";
import { exclusive } from "../data/contacts";
test("Contacts privés, parrainages et vitrine hors série", async ({
  page,
}, info) => {
  const send = (action: string, data = {}) =>
    page.request.post("/api/account", {
      headers: { "X-Cinetype": "1" },
      data: { action, ...data },
    });
  const user = () => ({
    name: "ct_" + randomUUID().slice(0, 10),
    password: randomUUID(),
  });
  const parent = user(),
    friends = Array.from({ length: 5 }, () => user());
  const contact = (op: string, name: string) => send("contacts", { op, name });
  expect((await contact("list", "")).status()).toBe(401);
  expect((await send("register", parent)).ok()).toBeTruthy();
  expect((await contact("invite", parent.name)).ok()).toBeFalsy();
  await send("logout");
  for (const [i, friend] of friends.entries()) {
    expect(
      (await send("register", { ...friend, sponsor: parent.name })).ok(),
    ).toBeTruthy();
    if (i === 0) {
      await contact("invite", parent.name);
      expect((await contact("accept", parent.name)).ok()).toBeFalsy();
      expect((await contact("view", parent.name)).ok()).toBeFalsy();
    }
    if (i < 3) await send("draw", { series: 0, cost: 0 });
    await send("logout");
  }
  const state = await (await send("login", parent)).json();
  expect(state.progress.referrals).toBe(3);
  await page.setViewportSize({ width: 320, height: 800 });
  await page.goto("/studio");
  await expect(page.locator(".walletBar")).not.toContainText("Frames");
  await page.getByRole("button", { name: "Menu" }).click();
  await expect(page.locator(".drawer")).toBeFocused();
  await expect(page.locator("nav button[data-notice]")).toHaveCount(2);
  await page.screenshot({ path: info.outputPath("menu.png") });
  await page.keyboard.press("Escape");
  await navigate(page, "Profil");
  await page.getByRole("button", { name: "Contacts" }).click();
  await expect(page.locator(".inbox p")).toHaveCount(5);
  await expect(page.locator(".inbox")).toContainText(friends[4].name);
  await expect(page.locator(".inbox")).toContainText("Parrainage validé");
  await page.getByText("Marquer comme lu").click();
  await expect(page.locator(".inbox")).toHaveCount(0);
  await expect(page.locator(".profileTabs [data-notice]")).toHaveCount(1);
  await page.getByText("Accepter").click();
  await expect(page.locator(".profileTabs [data-notice]")).toHaveCount(0);
  await expect(page.getByText("Amis", { exact: true })).toBeVisible();
  await page.screenshot({
    path: info.outputPath("contacts.png"),
    fullPage: true,
  });
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(
    320,
  );
  await navigate(page, "Mission");
  await expect(page.locator(".claimBar button")).toContainText("160");
  await page.locator(".claimBar button").click();
  await expect(page.locator(".claimBar button")).toBeDisabled();
  await expect(page.locator(".claimBar button")).toHaveCSS(
    "transition-duration",
    "0s",
  );
  await expect(page.locator("header [data-notice]")).toHaveCount(0);
  expect((await send("claim")).status()).toBe(409);
  await navigate(page, "Accueil");
  await page.locator(".caseBar button").click();
  await page.locator(".caseGrid button").first().click();
  await page.locator(".showcaseWindow footer button").click();
  await expect(page.locator(".displayCards .duoArt")).toBeVisible();
  await send("logout");
  await send("login", friends[0]);
  expect((await (await contact("list", "")).json()).notices[0]).toMatchObject({
    kind: "accepted",
    actor: parent.name,
  });
  const profile = await (await contact("view", parent.name)).json();
  expect(profile).toEqual({
    name: parent.name,
    showcase: [exclusive],
    films: 0,
    variants: 1,
    duplicates: 0,
  });
  await page.reload();
  await navigate(page, "Profil");
  await page.getByRole("button", { name: "Contacts" }).click();
  await page
    .locator(".friendRow button")
    .filter({ hasText: parent.name })
    .click();
  await expect(page.locator(".hero .duoArt")).toBeVisible();
  await expect(page.locator(".walletBar,.hero .caseBar")).toHaveCount(0);
  await page.locator(".hero .tile").click();
  await expect(page.getByRole("dialog", { name: "Duo" })).toBeVisible();
  await page.screenshot({ path: info.outputPath("duo.png") });
  await contact("remove", parent.name);
  expect((await contact("view", parent.name)).ok()).toBeFalsy();
});

test("Cinquième filleul et paliers cumulés uniques", async () => {
  const { claim, progress } = await import("../data/missions");
  const { today } = await import("../data/economy");
  const wallet = today(),
    p = progress(wallet.day);
  p.referrals = 5;
  expect(claim(wallet, {}, p)).toBe(exclusive);
  expect(wallet.balance).toBe(1250);
  expect(() => claim(wallet, {}, p)).toThrow();
  expect(p.milestones).toHaveLength(3);
});
