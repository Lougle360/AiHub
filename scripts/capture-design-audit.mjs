#!/usr/bin/env node
import puppeteer from "puppeteer-core";
import { mkdir } from "node:fs/promises";
import path from "node:path";

const output = path.resolve("artifacts/design-audit-2026-08-29");
const chromePath = process.env.CHROME_PATH ?? "C:/Program Files/Google/Chrome/Application/chrome.exe";
await mkdir(output, { recursive: true });

const browser = await puppeteer.launch({ executablePath: chromePath, headless: true });
const page = await browser.newPage();
await page.setViewport({ width: 1440, height: 1000, deviceScaleFactor: 1 });
await page.goto(process.env.PREVIEW_URL ?? "http://127.0.0.1:5173", { waitUntil: "networkidle0", timeout: 60_000 });
await page.evaluate(() => document.fonts.ready);

async function capture(name) {
  await new Promise((resolve) => setTimeout(resolve, 500));
  await page.evaluate(() => window.scrollTo(0, 0));
  const geometry = await page.evaluate(() => Object.fromEntries(
    [".bookmark-sidebar", ".bookmark-primary-rail", ".bookmark-sidebar-secondary", ".bookmark-sidebar-tertiary", ".workspace-frame"].map((selector) => {
      const element = document.querySelector(selector);
      if (!element) return [selector, null];
      const rect = element.getBoundingClientRect();
      const style = getComputedStyle(element);
      return [selector, { x: rect.x, width: rect.width, left: style.left, transform: style.transform, zIndex: style.zIndex }];
    }),
  ));
  console.log(name, geometry);
  await page.screenshot({ path: path.join(output, `${name}.png`), fullPage: false });
}

async function open(label) {
  await page.click(`button[aria-label="${label}"]`);
  await new Promise((resolve) => setTimeout(resolve, 700));
}

await capture("01-home");
await page.click('input[aria-label="AI 搜索本地网址"]');
await capture("01-home-search-suggestions");
await page.click(".personal-directory-intro");
await page.evaluate(() => {
  const overflowSamples = [
    "生财有术·实战活动 agent 资料汇总与 AI 自动化工作流",
    "知识星球深度连接杆粉丝，运营高品质社群的完整方法",
    "复盘案例库：长期项目管理与课程研发资料归档",
  ];
  document.querySelectorAll(".deep-usage-copy strong").forEach((label, index) => {
    if (index < overflowSamples.length) label.textContent = overflowSamples[index];
  });
});
await capture("01-home-long-title");
await open("收藏网址");
await capture("02-collection");
await open("历史记录");
await capture("03-history");
await open("综合搜索");
await capture("04-search");
await open("设置");
await capture("05-settings");

await browser.close();
console.log(output);
