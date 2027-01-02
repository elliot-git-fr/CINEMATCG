import type { Page } from "@playwright/test";
export async function navigate(page: Page, name: string) {
  if ((page.viewportSize()?.width ?? 1280) <= 800)
    await page.getByRole("button", { name: "Menu", exact: true }).click();
  await page.locator("nav").getByText(name, { exact: true }).click();
}

// Visual fixtures only. The real owner check runs against SQLite in workshop.spec.
export async function identityFixture(page: Page) {
  const { palette, materials } = await import("../art/tokens");
  await page.route("**/api/account", (route) => {
    const action = route.request().postDataJSON()?.action;
    if (action === "identity")
      return route.fulfill({ json: { palette, materials } });
    if (action === "contacts")
      return route.fulfill({
        json: { incoming: [], notices: [], referrals: 0 },
      });
    if (!action)
      return route.fulfill({
        json: {
          user: {
            name: "owner",
            mfa: true,
            atelier: true,
            theme: "light",
            lang: "fr",
          },
          inventory: {},
        },
      });
    return route.continue();
  });
}
export async function showIdentity(page: Page) {
  await navigate(page, "Profil");
  await page.locator(".profileTabs").getByText("Identity").click();
  await page.locator(".identity").waitFor();
}
