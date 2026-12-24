// Renders the icon SVGs to the PNG sizes iOS and Android ask for. Needs Playwright with Chromium
// (pre-installed in Claude Code cloud sessions; elsewhere `npx playwright install chromium`).
const fs = require("fs");
const path = require("path");
let playwright;
try { playwright = require("playwright"); } catch { playwright = require("/opt/node-tools/node_modules/playwright"); }
const dir = path.join(__dirname, "../../public/icons");
const jobs = [["icon.svg", "apple-touch-icon.png", 180], ["icon.svg", "icon-192.png", 192], ["icon.svg", "icon-512.png", 512], ["maskable.svg", "maskable-512.png", 512]];
(async () => {
  const browser = await playwright.chromium.launch();
  for (const [src, out, size] of jobs) {
    const page = await browser.newPage({ viewport: { width: size, height: size } });
    const svg = fs.readFileSync(path.join(dir, src), "utf8").replace("<svg ", `<svg width="${size}" height="${size}" `);
    await page.setContent(`<style>html,body{margin:0}svg{display:block}</style>${svg}`);
    await page.screenshot({ path: path.join(dir, out), omitBackground: false });
    await page.close();
    console.log("wrote", out);
  }
  await browser.close();
})();
