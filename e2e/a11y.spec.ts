import { expect, test, type Page } from "@playwright/test";
import AxeBuilder from "@axe-core/playwright";

async function axeOk(page: Page) {
  const results = await new AxeBuilder({ page }).analyze();
  expect(results.violations, JSON.stringify(results.violations, null, 2)).toEqual([]);
}

test("axe is clean on shell screens", async ({ page }) => {
  await page.goto("/");
  await axeOk(page);

  await page.getByRole("button", { name: "Start with scene 1" }).click();
  await axeOk(page);

  await page.getByRole("navigation", { name: "App" }).getByRole("button", { name: "Open map" }).click();
  await axeOk(page);

  await page.getByRole("button", { name: "Open settings" }).click();
  await axeOk(page);
});
