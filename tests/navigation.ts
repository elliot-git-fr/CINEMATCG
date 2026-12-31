import type { Page } from "@playwright/test";
export async function navigate(page: Page, name: string) {
  if ((page.viewportSize()?.width ?? 1280) <= 800)
    await page.getByRole("button", { name: "Menu", exact: true }).click();
  await page.locator("nav").getByText(name, { exact: true }).click();
}
