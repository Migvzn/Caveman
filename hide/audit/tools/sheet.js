// node a/sheet.js <out.png> <columns> <cell width> <file> [file ...] : several screenshots on one sheet, for reading.
const { chromium } = require('playwright');
const path = require('path');
const fs = require('fs');
const [out, cols, cellW, ...files] = process.argv.slice(2);
(async () => {
  const browser = await chromium.launch();
  const page = await browser.newPage({ viewport: { width: (+cellW + 10) * +cols + 10, height: 600 }, deviceScaleFactor: 1 });
  const html = `<!doctype html><body style="margin:0;padding:10px 0 0 10px;background:#666;display:grid;grid-template-columns:repeat(${cols}, ${cellW}px);gap:10px;font:11px sans-serif;align-items:start">${files.map((f) => `<figure style="margin:0"><img src="file://${path.resolve(f)}" style="width:${cellW}px;display:block"><figcaption style="color:#fff;padding:2px 0 6px">${path.basename(f)}</figcaption></figure>`).join('')}</body>`;
  const tmp = path.resolve(out) + '.html';
  fs.writeFileSync(tmp, html);
  await page.goto('file://' + tmp, { waitUntil: 'load' });
  await page.waitForTimeout(500);
  await page.screenshot({ path: out, fullPage: true });
  await browser.close();
  console.log('sheet', out, files.length);
})();
