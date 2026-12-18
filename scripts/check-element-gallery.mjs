// Run after building core. The docs audit runs this check without a browser.
// To refresh PNGs, install playwright-core in a scratch directory, set NODE_PATH
// to its node_modules and run node scripts/check-element-gallery.mjs --capture.
import assert from "node:assert/strict";
import { createRequire } from "node:module";
import { readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { elementTypeRegistry, parseMarkVSpec, renderMarkVSpecHtml } from "../packages/core/dist/index.js";

const docs = new URL("../docs/", import.meta.url);
const source = readFileSync(new URL("ja/reference/elements.md", docs), "utf8");
const samples = [...source.slice(source.indexOf('<div id="gallery">')).matchAll(
  /^```markdown [^\n]+\n(### E-(\w+) (\w+)\n[\s\S]*?)\n```/gmu
)];
const types = samples.map(([, , id, type]) => {
  assert.equal(id, type);
  assert.ok(source.includes(`(../../assets/elements/${type}.png)`), type);
  return type;
});
assert.deepEqual([...types].sort(), [...elementTypeRegistry.keys()].sort());

// Keep dependencies here so even the fragments that need actions or panels are tested.
const screen = `---
id: SCR-GALLERY
type: screen
title: 要素見本
locale: ja
---

# SCR-GALLERY 要素見本

## States

- ready*

## Layout: desktop

### L-Page 見本

- stack

#### Items

${types.map(type => "- E-" + type).join("\n")}

${["Info", "Log", "Steps", "Notes", "Detail"].map(id =>
  `### L-${id} ${id}\n\n- stack\n\n#### Items\n\n- E-Text`
).join("\n\n")}

## Elements

${samples.map(([, block]) => block).join("\n\n")}

## Actions

${[["Cancel", "取り消し"], ["Edit", "編集"]].map(([id, title]) =>
  `### A-${id} ${title}\n\n#### From\n\n- ready\n\n#### P1: Process ${title}\n\n- case: success\n  - state: ready`
).join("\n\n")}
`;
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
    const page = await browser.newPage({ viewport: { width: 540, height: 1200 }, locale: "ja-JP" });
    await page.setContent('<!doctype html><meta charset="utf-8">' + html);
    for (const type of types) {
      const element = page.locator(`.mm-wireframe [data-mm-id="E-${type}"]`).first();
      const path = fileURLToPath(new URL(`assets/elements/${type}.png`, docs));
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
