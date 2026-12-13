import { chromium } from "@playwright/test";
import { mkdirSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const out = join(dirname(fileURLToPath(import.meta.url)), "after-v3");
mkdirSync(out, { recursive: true });
const base = process.env.AUDIT_BASE ?? "http://127.0.0.1:8898";
const shots = [
  { id: "understand-1280-light", width: 1280, hash: "/#/scene/01-lost-update/understand" },
  { id: "visualize-1280-light", width: 1280, hash: "/#/scene/01-lost-update/visualize" },
  { id: "experiment-1280-light", width: 1280, hash: "/#/scene/01-lost-update/experiment" },
  { id: "apply-1280-light", width: 1280, hash: "/#/scene/01-lost-update/apply" },
  { id: "visibility-understand-1280-light", width: 1280, hash: "/#/scene/02-visibility/understand" },
  { id: "understand-360-light", width: 360, hash: "/#/scene/01-lost-update/understand" },
  { id: "visualize-360-light", width: 360, hash: "/#/scene/01-lost-update/visualize" },
  { id: "map-1280-dark", width: 1280, hash: "/#/map", theme: "dark" },
];

const browser = await chromium.launch();
for (const shot of shots) {
  const page = await browser.newPage({ viewport: { width: shot.width, height: shot.width === 360 ? 800 : 900 } });
  await page.goto(base + "/");
  const start = page.getByRole("button", { name: "Start with scene 1" });
  if (await start.isVisible().catch(() => false)) await start.click();
  const skip = page.getByRole("button", { name: "Skip intro" });
  if (await skip.isVisible().catch(() => false)) await skip.click();
  if (shot.theme === "dark") {
    await page.getByRole("navigation", { name: "App" }).getByRole("button", { name: "Open settings" }).click();
    await page.getByLabel("Theme").selectOption("dark");
  }
  await page.goto(base + shot.hash);
  await page.waitForTimeout(300);
  await page.screenshot({ path: join(out, `${shot.id}.png`), fullPage: true });
  console.log("wrote", shot.id);
  await page.close();
}
await browser.close();
