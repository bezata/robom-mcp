import { readdirSync } from "node:fs";
import { resolve } from "node:path";
import { pathToFileURL } from "node:url";
import { chromium } from "playwright-core";

const browser = await chromium.launch({ executablePath: process.env.ROBOM_TEST_CHROME, headless: true });
try {
  const page = await browser.newPage();
  const files = readdirSync("docs/diagrams").filter((f) => f.endsWith(".html"));
  for (const file of files) {
    const name = file.slice(0, -5);
    if (name === "index") continue;
    for (const de of [false, true]) {
      const url = pathToFileURL(resolve("docs/diagrams", file));
      if (de) url.hash = "de";
      await page.goto(url.href);
      for (const width of [320, 390, 1200]) {
        await page.setViewportSize({ width, height: 844 });
        if (await page.evaluate(() => document.documentElement.scrollWidth > innerWidth))
          throw Error(`Layout overflow: ${name} at ${width}px`);
        if (width === 320) continue;
        const path = `docs/images/${name}${width === 390 ? "-sm" : ""}${de ? "-de" : ""}.png`;
        await page.locator("main").screenshot({ path });
      }
    }
    console.log(name);
  }
} finally {
  await browser.close();
}
