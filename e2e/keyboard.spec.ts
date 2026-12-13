import { expect, test } from "@playwright/test";

test("keyboard path: scene beats, reset, help, map digits", async ({ page }) => {
  await page.goto("/");
  await page.getByRole("button", { name: "Start with scene 1" }).click();
  await expect(page.getByRole("heading", { name: "Understand" })).toBeVisible();
  await page.getByRole("button", { name: "Skip intro" }).click();

  await page.keyboard.press("Shift+ArrowRight");
  await expect(page.getByRole("heading", { name: "Visualize" })).toBeVisible();
  await page.keyboard.press("Shift+ArrowLeft");
  await expect(page.getByRole("heading", { name: "Understand" })).toBeVisible();

  await page.keyboard.press("ArrowRight");
  await page.keyboard.press(" ");
  await page.keyboard.press("r");
  await expect(page.getByText(/Step 0/)).toBeVisible();
  await page.keyboard.press("ArrowRight");
  await expect(page.getByText(/Step 1/)).toBeVisible();
  await page.keyboard.press("Home");
  await expect(page.getByText(/Step 0/)).toBeVisible();
  await page.keyboard.press("End");
  await expect(page.getByText(/Step 0/)).not.toBeVisible();

  await page.keyboard.press("?");
  await expect(page.getByRole("dialog", { name: "Keys" })).toBeVisible();
  await page.keyboard.press("Escape");
  await expect(page.getByRole("dialog", { name: "Keys" })).toHaveCount(0);

  await page.getByRole("navigation", { name: "App" }).getByRole("button", { name: "Open map" }).click();
  await page.keyboard.press("1");
  await expect(page.getByText("Scene 1: Lost update")).toBeVisible();
});
