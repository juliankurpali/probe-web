import { chromium } from "@playwright/test";
import { mkdirSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const out = join(dirname(fileURLToPath(import.meta.url)), "screenshots");
mkdirSync(out, { recursive: true });

const widths = [360, 768, 1280];
const themes = ["light", "dark"];
const base = process.env.AUDIT_BASE ?? "http://127.0.0.1:4173";
const screens = [
  { id: "map", go: async (p) => p.getByRole("navigation", { name: "App" }).getByRole("button", { name: "Open map" }).click() },
  { id: "settings", go: async (p) => p.getByRole("navigation", { name: "App" }).getByRole("button", { name: "Open settings" }).click() },
  { id: "understand", go: async (p) => p.goto(base + "/#/scene/01-lost-update/understand") },
  { id: "visualize", go: async (p) => p.goto(base + "/#/scene/01-lost-update/visualize") },
  { id: "experiment", go: async (p) => p.goto(base + "/#/scene/01-lost-update/experiment") },
  { id: "apply", go: async (p) => p.goto(base + "/#/scene/01-lost-update/apply") },
  { id: "verify", go: async (p) => p.goto(base + "/#/scene/01-lost-update/verify") },
];

const browser = await chromium.launch();

async function boot(page) {
  await page.goto(base + "/");
  const start = page.getByRole("button", { name: "Start with scene 1" });
  if (await start.isVisible().catch(() => false)) await start.click();
}

async function setTheme(page, theme) {
  await page.getByRole("navigation", { name: "App" }).getByRole("button", { name: "Open settings" }).click();
  await page.getByLabel("Theme").selectOption(theme);
}

async function setMotion(page, motion) {
  await page.getByRole("navigation", { name: "App" }).getByRole("button", { name: "Open settings" }).click();
  await page.getByLabel("Motion").selectOption(motion);
}

for (const width of widths) {
  for (const theme of themes) {
    const page = await browser.newPage({ viewport: { width, height: width === 360 ? 800 : 900 } });
    await boot(page);
    await setTheme(page, theme);
    for (const screen of screens) {
      await screen.go(page);
      await page.waitForTimeout(250);
      const name = `${screen.id}-${width}-${theme}.png`;
      await page.screenshot({ path: join(out, name), fullPage: true });
      console.log("wrote", name);
    }
    await page.close();
  }
}

{
  const page = await browser.newPage({
    viewport: { width: 1280, height: 900 },
    reducedMotion: "reduce",
  });
  await boot(page);
  await setMotion(page, "reduced");
  await page.goto(base + "/#/scene/01-lost-update/experiment");
  await page.waitForTimeout(250);
  await page.screenshot({ path: join(out, "experiment-1280-reduced-motion.png"), fullPage: true });
  console.log("wrote experiment-1280-reduced-motion.png");
  await page.goto(base + "/#/map");
  await page.waitForTimeout(200);
  await page.screenshot({ path: join(out, "map-1280-reduced-motion.png"), fullPage: true });
  console.log("wrote map-1280-reduced-motion.png");
  await page.close();
}

{
  const page = await browser.newPage({ viewport: { width: 360, height: 800 } });
  await boot(page);
  await page.goto(`${base}/#/scene/01-lost-update/visualize`);
  await page.waitForTimeout(250);
  await page.screenshot({ path: join(out, "visualize-360-tabs.png"), fullPage: true });
  console.log("wrote visualize-360-tabs.png");
  await page.close();
}

await browser.close();
