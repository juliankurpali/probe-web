import { expect, test, type Page } from "@playwright/test";
import AxeBuilder from "@axe-core/playwright";

async function axeOk(page: Page) {
  const results = await new AxeBuilder({ page }).analyze();
  expect(results.violations, JSON.stringify(results.violations, null, 2)).toEqual([]);
}

test.describe("shell", () => {
  test("intro, map, empty scene, beats, reload, export import", async ({ page }) => {
    await page.goto("/");
    await expect(page.getByRole("heading", { name: "Probe" })).toBeVisible();
    await axeOk(page);

    await page.getByRole("button", { name: "Start with scene 1" }).click();
    await expect(page.getByText("Scene 1: Lost update")).toBeVisible();
    await expect(page.getByRole("heading", { name: "Understand" })).toBeVisible();

    await page.getByRole("button", { name: "Next beat" }).click();
    await expect(page.getByRole("heading", { name: "Visualize" })).toBeVisible();
    await page.getByRole("button", { name: "Finish beat" }).click();

    await page.getByRole("navigation", { name: "App" }).getByRole("button", { name: "Open map" }).click();
    await expect(page.getByRole("heading", { name: "Chapter map" })).toBeVisible();
    await axeOk(page);

    await page.reload();
    await expect(page.getByRole("heading", { name: "Chapter map" })).toBeVisible();

    await page.getByRole("button", { name: "Open settings" }).click();
    await expect(page.getByRole("heading", { name: "Settings" })).toBeVisible();
    await axeOk(page);

    const [download] = await Promise.all([
      page.waitForEvent("download"),
      page.getByRole("button", { name: "Export progress" }).click(),
    ]);
    const path = await download.path();
    expect(path).toBeTruthy();

    await page.getByRole("button", { name: "Reset progress" }).click();
    await page.getByRole("button", { name: "Erase saved progress" }).click();

    const fileInput = page.locator('input[type="file"]');
    await fileInput.setInputFiles(path!);
    await page.getByRole("navigation", { name: "App" }).getByRole("button", { name: "Open map" }).click();
    await expect(page.getByRole("heading", { name: "Chapter map" })).toBeVisible();
  });

  test("screenshot the map shell", async ({ page }, info) => {
    test.skip(info.project.name !== "chromium");
    await page.setViewportSize({ width: 1280, height: 800 });
    await page.goto("/");
    await page.getByRole("button", { name: "Start with scene 1" }).click();
    await page.getByRole("navigation", { name: "App" }).getByRole("button", { name: "Open map" }).click();
    await expect(page.getByRole("heading", { name: "Chapter map" })).toBeVisible();
    await page.screenshot({
      path: "/Users/juliankurpali/Library/Application Support/Cursor/AgentStores/cursor_agent_stores/bc-c33946b9-23d8-4526-8e47-aeb3fba4770d/files/media/probe-web-shell.png",
      fullPage: true,
    });
  });
});
