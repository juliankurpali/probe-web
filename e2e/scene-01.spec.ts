import { expect, test, type Page } from "@playwright/test";
import AxeBuilder from "@axe-core/playwright";

async function axeOk(page: Page) {
  const results = await new AxeBuilder({ page }).analyze();
  expect(results.violations, JSON.stringify(results.violations, null, 2)).toEqual([]);
}

async function startScene1(page: Page) {
  await page.goto("/");
  await page.getByRole("button", { name: "Start with scene 1" }).click();
  await expect(page.getByRole("heading", { name: "Understand" })).toBeVisible();
  await page.getByRole("button", { name: "Skip intro" }).click();
}

async function nextPages(page: Page, count: number) {
  for (let i = 0; i < count; i++) {
    await page.getByRole("button", { name: "Next page" }).click();
  }
}

test.describe("scene 1 path", () => {
  test("understand prediction then return to the map", async ({ page }) => {
    await startScene1(page);
    await axeOk(page);
    await page.getByLabel("count=1").check();
    await page.getByRole("button", { name: "Save prediction" }).click();
    await page.getByRole("navigation", { name: "App" }).getByRole("button", { name: "Topics" }).click();
    await expect(page.getByRole("heading", { name: "Topics" })).toBeVisible();
  });

  test("experiment shows stale emphasis on the lost update", async ({ page }) => {
    await startScene1(page);
    await nextPages(page, 2);
    await expect(page.getByRole("heading", { name: "Experiment" })).toBeVisible();
    await page.getByRole("button", { name: "Find the run where the final value is 1." }).click();
    let found = false;
    for (let i = 0; i < 40; i++) {
      if (await page.locator('[data-stale="true"]').count()) {
        found = true;
        break;
      }
      await page.getByRole("button", { name: "Step", exact: true }).click();
    }
    expect(found).toBe(true);
    await page.waitForTimeout(700);
    await axeOk(page);
  });

  test("apply rejects the broken counter and passes AtomicInteger", async ({ page }) => {
    await startScene1(page);
    await nextPages(page, 3);
    await expect(page.getByRole("heading", { name: "Apply" })).toBeVisible();
    await page.getByRole("button", { name: "Check my fix" }).click();
    await expect(page.getByText(/Failed/)).toBeVisible();
    await page.getByLabel("Access for t1 reads count").selectOption("atomic");
    await page.getByRole("button", { name: "Check my fix" }).click();
    await expect(page.getByText(/^Passed/)).toBeVisible();
    await axeOk(page);
  });

  test("keyboard-only path through scene 1", async ({ page }) => {
    await startScene1(page);
    await page.getByLabel("count=1").press("Space");
    await page.getByRole("button", { name: "Save prediction" }).press("Enter");
    await page.keyboard.press("Shift+ArrowRight");
    await expect(page.getByRole("heading", { name: "Visualize" })).toBeVisible();
    await page.keyboard.press("Shift+ArrowRight");
    await expect(page.getByRole("heading", { name: "Experiment" })).toBeVisible();
    await page.keyboard.press("Shift+ArrowRight");
    await expect(page.getByRole("heading", { name: "Apply" })).toBeVisible();
    await page.getByLabel("Access for t1 reads count").selectOption("atomic");
    await page.getByRole("button", { name: "Check my fix" }).press("Enter");
    await expect(page.getByText(/^Passed/)).toBeVisible();
    await page.keyboard.press("Shift+ArrowRight");
    await expect(page.getByRole("heading", { name: "Verify" })).toBeVisible();
    await page.getByLabel("count=1").press("Space");
    await page.getByLabel("count=2").press("Space");
    await page.getByLabel("count=3").press("Space");
    await page.getByRole("button", { name: "Check my prediction" }).press("Enter");
    await page.getByLabel("Field").selectOption("plain");
    await page.getByRole("button", { name: "Cause the bug" }).press("Enter");
    await expect(page.getByText(/produces the target/)).toBeVisible();
  });

  test("reduced motion does not autoplay", async ({ page }) => {
    await page.emulateMedia({ reducedMotion: "reduce" });
    await startScene1(page);
    await expect(page.getByRole("button", { name: "Play", exact: true })).toBeVisible();
    await expect(page.getByText(/Paused/)).toBeVisible();
  });

  test("360px visualize uses lane tabs", async ({ page }) => {
    await page.setViewportSize({ width: 360, height: 720 });
    await startScene1(page);
    await nextPages(page, 1);
    await expect(page.getByRole("heading", { name: "Visualize" })).toBeVisible();
    await expect(page.getByRole("tab", { name: /Thread t1/ })).toBeVisible();
    await page.getByRole("tab", { name: /Memory/ }).click();
    await expect(page.locator("[data-pane=m]")).toContainText("count");
    await axeOk(page);
  });

  test("screenshot lost-update stale moment", async ({ page }, info) => {
    test.skip(info.project.name !== "chromium");
    await page.setViewportSize({ width: 1280, height: 800 });
    await startScene1(page);
    await nextPages(page, 2);
    await expect(page.getByRole("heading", { name: "Experiment" })).toBeVisible();
    await page.getByRole("button", { name: "Find the run where the final value is 1." }).click();
    for (let i = 0; i < 40; i++) {
      if (await page.locator('[data-stale="true"]').count()) break;
      await page.getByRole("button", { name: "Step", exact: true }).click();
    }
    await page.screenshot({
      path: "test-results/probe-web-scene1.png",
      fullPage: true,
    });
  });
});

test("scene 2 understand labels the JIT panel", async ({ page }) => {
  await page.goto("/#/scene/02-visibility/understand");
  await expect(page.getByText("This is not model output")).toBeVisible();
  await axeOk(page);
});
