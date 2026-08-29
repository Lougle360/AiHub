import fs from "node:fs/promises";
import path from "node:path";
import puppeteer from "puppeteer-core";

const baseUrl = process.argv[2] ?? "http://127.0.0.1:5173/";
const outputDir = process.argv[3];
const chromePath = process.env.CHROME_PATH ?? "C:/Program Files/Google/Chrome/Application/chrome.exe";

const browser = await puppeteer.launch({
  executablePath: chromePath,
  headless: true,
  args: ["--no-sandbox", "--disable-setuid-sandbox"],
});

const page = await browser.newPage();
await page.setViewport({ width: 1440, height: 960, deviceScaleFactor: 1 });
await page.evaluateOnNewDocument((email) => {
  globalThis.chrome = {
    identity: {
      getProfileUserInfo: async () => ({ email, id: "theme-audit" }),
      onSignInChanged: { addListener() {}, removeListener() {} },
    },
  };
}, process.env.AUDIT_EMAIL ?? "gechaoqun@gmail.com");

if (outputDir) await fs.mkdir(outputDir, { recursive: true });

async function audit(name) {
  await new Promise((resolve) => setTimeout(resolve, 180));
  const result = await page.evaluate(() => {
    const properties = ["color", "backgroundColor", "borderTopColor", "borderRightColor", "borderBottomColor", "borderLeftColor", "outlineColor", "boxShadow"];
    const green = new Map();
    const parseColors = (value) => value.match(/rgba?\([^)]*\)/g) ?? [];
    const isGreen = (value) => {
      const channels = value.match(/[\d.]+/g)?.map(Number) ?? [];
      if (channels.length < 3 || (channels[3] ?? 1) < 0.08) return false;
      const [r, g, b] = channels;
      const max = Math.max(r, g, b);
      const min = Math.min(r, g, b);
      if (max - min < 14) return false;
      const delta = max - min;
      let hue = 0;
      if (max === r) hue = 60 * (((g - b) / delta) % 6);
      else if (max === g) hue = 60 * ((b - r) / delta + 2);
      else hue = 60 * ((r - g) / delta + 4);
      if (hue < 0) hue += 360;
      return hue >= 75 && hue <= 175;
    };

    for (const element of document.querySelectorAll("body *")) {
      const rect = element.getBoundingClientRect();
      if (rect.width < 1 || rect.height < 1) continue;
      const style = getComputedStyle(element);
      if (style.display === "none" || style.visibility === "hidden" || Number(style.opacity) < 0.08) continue;
      if (element.closest(".bookmark-icon, .engine-mark") || element.matches("svg, svg *")) continue;
      for (const property of properties) {
        for (const value of parseColors(style[property])) {
          if (!isGreen(value)) continue;
          const classes = [...element.classList].slice(0, 3).join(".");
          const parentClasses = [...(element.parentElement?.classList ?? [])].slice(0, 3).join(".");
          const key = `${element.tagName.toLowerCase()}${classes ? `.${classes}` : ""}${!classes && parentClasses ? ` < .${parentClasses}` : ""} | ${property}: ${value}`;
          green.set(key, (green.get(key) ?? 0) + 1);
        }
      }
    }
    return {
      title: document.title,
      visibleGreenCount: [...green.values()].reduce((sum, count) => sum + count, 0),
      green: [...green.entries()].sort((a, b) => b[1] - a[1]).slice(0, 30),
    };
  });

  if (outputDir) {
    await page.screenshot({ path: path.join(outputDir, `theme-audit-${name}.png`), fullPage: true });
  }
  return { name, ...result };
}

const results = [];
await page.goto(baseUrl, { waitUntil: "networkidle0" });
if (await page.$(".access-screen")) {
  results.push(await audit("access"));
  console.log(JSON.stringify(results, null, 2));
  await browser.close();
  process.exit(0);
}
results.push(await audit("home"));

await page.click(".engine-button");
results.push(await audit("engine-menu"));
await page.click(".engine-button");

await page.click(".bookmark-sidebar-collection");
results.push(await audit("collection"));

const categoryButton = await page.$(".bookmark-sidebar-category-select");
if (categoryButton) {
  await categoryButton.click({ button: "right" });
  results.push(await audit("category-menu"));
  await page.keyboard.press("Escape");
}

const categoryUrl = new URL(baseUrl);
categoryUrl.searchParams.set("view", "category");
await page.goto(categoryUrl.href, { waitUntil: "networkidle0" });
results.push(await audit("category"));

await page.click(".bookmark-sidebar-history");
const historyCategories = await page.$$(".bookmark-sidebar-category-select");
for (const button of historyCategories) {
  const label = await button.evaluate((element) => element.textContent?.trim() ?? "");
  if (label.includes("商业与生活")) {
    await button.click();
    break;
  }
}
results.push(await audit("history"));

await page.click('.bookmark-sidebar-footer button[aria-label="设置"]');
results.push(await audit("settings"));

const settingTabs = await page.$$(".settings-embedded-tabs button");
for (let index = 1; index < settingTabs.length; index += 1) {
  const tabs = await page.$$(".settings-embedded-tabs button");
  const label = await tabs[index].evaluate((element) => element.textContent?.trim() || `tab-${index}`);
  await tabs[index].click();
  results.push(await audit(`settings-${index}-${label.replaceAll(/[^a-zA-Z0-9\u4e00-\u9fa5-]/g, "-")}`));
}

console.log(JSON.stringify(results, null, 2));
await browser.close();
