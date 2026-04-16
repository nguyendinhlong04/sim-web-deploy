import { chromium } from "playwright";

async function dumpDialogs(page, tag) {
  const data = await page.evaluate(() =>
    Array.from(document.querySelectorAll("dialog")).map((d) => ({
      id: d.id,
      open: d.hasAttribute("open"),
      display: window.getComputedStyle(d).display,
      visibility: window.getComputedStyle(d).visibility,
      rect: (() => {
        const r = d.getBoundingClientRect();
        return { w: Math.round(r.width), h: Math.round(r.height) };
      })(),
      links: Array.from(d.querySelectorAll("li a"))
        .map((a) => (a.textContent || "").trim())
        .filter(Boolean)
        .slice(0, 12),
    })),
  );
  console.log(tag, JSON.stringify(data));
}

const browser = await chromium.launch({ headless: true });
const context = await browser.newContext();
const page = await context.newPage();

await page.goto("https://flets-w.com/cart/index.php", {
  waitUntil: "domcontentloaded",
  timeout: 30000,
});
await page.waitForTimeout(2500);
await page.locator("#id_tak_tx_ybk_yb").fill("7371377");
await page.waitForTimeout(800);
await page.locator("#id_tak_bt_ybk_jks").click();
await page.waitForTimeout(4000);
await dumpDialogs(page, "after-search");

await page.evaluate(() => {
  const ds = Array.from(document.querySelectorAll("dialog[open]"));
  for (const d of ds) {
    const links = Array.from(d.querySelectorAll("li a"));
    for (const a of links) {
      const t = (a.textContent || "").trim();
      if (t.includes("才ノ木")) {
        a.click();
        return;
      }
    }
  }
});
await page.waitForTimeout(1200);
await dumpDialogs(page, "after-sainoki");

await page.evaluate(() => {
  const ds = Array.from(document.querySelectorAll("dialog[open]"));
  for (const d of ds) {
    const links = Array.from(d.querySelectorAll("li a"));
    for (const a of links) {
      const t = (a.textContent || "").trim();
      if (t === "１７６") {
        a.click();
        return;
      }
    }
  }
});
await page.waitForTimeout(1200);
await dumpDialogs(page, "after-176");

await page.evaluate(() => {
  const ds = Array.from(document.querySelectorAll("dialog[open]"));
  for (const d of ds) {
    const links = Array.from(d.querySelectorAll("li a"));
    for (const a of links) {
      const t = (a.textContent || "").trim();
      if (t === "１") {
        a.click();
        return;
      }
    }
  }
});
await page.waitForTimeout(1200);
await dumpDialogs(page, "after-1");

await browser.close();
