// Run after building core. The docs audit runs this check without a browser.
// To refresh PNGs, install playwright-core in a scratch directory, set NODE_PATH
// to its node_modules and run node scripts/check-element-gallery.mjs --capture.
import assert from "node:assert/strict";
import { createRequire } from "node:module";
import { readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { elementTypeRegistry, parseMarkVSpec, renderMarkVSpecHtml } from "../packages/core/dist/index.js";

const docs = new URL("../docs/", import.meta.url);
const source = readFileSync(new URL("ja/manual/gallery.md", docs), "utf8");
const samples = [...source.matchAll(
  /^```markdown [^\n]+\n(### E-(\w+) (\w+)\b[\s\S]*?)\n```/gmu
)];
const types = samples.map(([, , id, type]) => {
  assert.equal(id, type);
  assert.ok(source.includes(`(../../assets/manual/${type}.png)`), type);
  return type;
});
assert.deepEqual([...types].sort(), [...elementTypeRegistry.keys()].sort());

assert.ok(source.includes(`${types.length}種類の部品`), "Gallery count must match registered elements");
const entries = [...source.matchAll(/<div id="part-([a-z0-9]+)" class="gallery-item(?: gallery-wide)?">/gu)];
assert.deepEqual(entries.map(entry => entry[1]), types.map(type => type.toLowerCase()));
assert.equal([...source.matchAll(/<summary>[^<]+の記述例<\/summary>/gu)].length, types.length);

const screen = readFileSync(new URL("../docs-site/public/manual-files/parts.vspec.md", docs), "utf8");
for (const [, block, id] of samples) assert.ok(screen.includes(block.trim()), id);
const result = parseMarkVSpec(screen);
assert.deepEqual(result.diagnostics.filter(d => d.severity !== "info"), []);
const html = renderMarkVSpecHtml(result, {
  viewport: "desktop", state: "ready", showIds: false,
  markerVisibility: { layout: false, element: false, action: false, formGroup: false }
});
for (const type of types) assert.ok(html.includes(`data-mm-id="E-${type}"`), type);

if (process.argv.includes("--capture")) {
  const { chromium } = createRequire(import.meta.url)("playwright-core");
  const browser = await chromium.launch({ channel: "chrome", headless: true });
  try {
    // brand.css displays these high-density captures at half their pixel dimensions.
    const page = await browser.newPage({ viewport: { width: 540, height: 1200 }, deviceScaleFactor: 2, locale: "ja-JP" });
    await page.setContent('<!doctype html><meta charset="utf-8">' + html);
    for (const type of types) {
      const element = page.locator(`.mm-wireframe [data-mm-id="E-${type}"]`).first();
      const path = fileURLToPath(new URL(`assets/manual/${type}.png`, docs));
      await element.scrollIntoViewIfNeeded();
      if (type === "Divider") {
        // The caption extends above the divider's bounding box.
        const box = await element.boundingBox();
        await page.screenshot({ path, clip: { ...box, y: box.y - 11, height: box.height + 11 } });
      } else {
        await element.screenshot({ path, animations: "disabled" });
      }
    }
  } finally {
    await browser.close();
  }
}
console.log(`Element gallery: ${types.length} registered types rendered.`);
