import { expect, test, type Page } from "@playwright/test";
import AxeBuilder from "@axe-core/playwright";

async function axeOk(page: Page) {
  const results = await new AxeBuilder({ page }).analyze();
  expect(results.violations, JSON.stringify(results.violations, null, 2)).toEqual([]);
}

test("scene intro skip, replay, and happens-before arrows", async ({ page }) => {
  await page.goto("/");
  await page.getByRole("button", { name: "Start with scene 1" }).click();
  await expect(page.getByRole("button", { name: "Skip intro" })).toBeVisible();
  await expect(page.getByRole("button", { name: "Replay intro" })).toBeVisible();
  await page.getByRole("button", { name: "Skip intro" }).click();
  await expect(page.getByText(/Paused/)).toBeVisible();
  await expect(page.locator("[data-hb-arrows]")).toBeVisible();
  await expect(page.getByText(/happens-before/i).first()).toBeVisible();
  await page.getByRole("button", { name: "Replay intro" }).click();
  await expect(page.getByText(/Playing|Paused/)).toBeVisible();
  await axeOk(page);
});
