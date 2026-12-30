import assert from "node:assert/strict";
import { execFileSync, spawnSync } from "node:child_process";
import { mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join, resolve } from "node:path";
import test from "node:test";
import { exportPdfFromHtmlWithFallback, renderPdfSource, resolvePdfBrowserCommands } from "../src/index.js";

function pdfWords(page: string) {
  return Array.from(page.matchAll(/<word xMin="([^"]+)" yMin="([^"]+)" xMax="([^"]+)" yMax="([^"]+)">([^<]+)<\/word>/gu),
    ([, left, top, right, bottom, text]) => ({
      left: Number(left), top: Number(top), right: Number(right), bottom: Number(bottom), text
    }));
}

test("printed questionnaires keep the full Interests heading clear of its ID", async t => {
  const browsers = resolvePdfBrowserCommands(process.platform);
  if (!browsers.some(browser => spawnSync(browser.command, [...browser.args, "--version"], { timeout: 5000 }).status === 0) ||
      spawnSync("pdftotext", ["-v"], { timeout: 5000 }).status !== 0) {
    return t.skip("Requires a Chrome-compatible browser and pdftotext");
  }

  const dir = mkdtempSync(join(tmpdir(), "markvspec-pdf-heading-badges-"));
  try {
    for (const [example, viewports, sample] of [
      ["repeated-questions", ["desktop"], "both / both-lists"],
      ["repeated-question-errors", ["desktop", "mobile"], "input-error / both-lists-after-error"]
    ] as const) {
      const views = viewports.flatMap(viewport => ["both", sample].map(title =>
        `[data-viewport="${viewport}"][data-state-view-title="${title}"]`));
      for (const [suffix, heading] of [["-ja", "興味・関心"], ["", "Interests"]] as const) {
        const name = example + suffix;
        const { html } = renderPdfSource(resolve("../../examples/08-contracts", name + ".vspec.md"));
        // Keep the real print wrappers and sizing while limiting the pages to the
        // representative figures. Table cells also contain the ID and heading.
        const htmlPath = join(dir, name + ".html");
        const pdfPath = join(dir, name + ".pdf");
        writeFileSync(htmlPath, html.replace("</head>", `<style media="print">
          .document > .doc-section:not(.state-views-section),
          .state-screen-section:not(:is(${views.join(",")})),
          .state-screen-section > :not(.wireframe-print-section) { display:none }
        </style></head>`));
        await exportPdfFromHtmlWithFallback(htmlPath, pdfPath, browsers);

        const bbox = execFileSync("pdftotext", ["-bbox", pdfPath, "-"], { encoding: "utf8", timeout: 5000 });
        let badgeCount = 0;
        for (const page of bbox.split("</page>")) {
          const words = pdfWords(page);
          const headings = words.filter(word => word.text === heading);
          for (const badge of words.filter(word => word.text === "E-Interests")) {
            badgeCount++;
            assert.ok(headings.some(label =>
              badge.right < label.left && label.left - badge.right < label.bottom - label.top &&
              badge.top < label.bottom && label.top < badge.bottom
            ), `${name}: expected the full ${heading} heading beside E-Interests on the same page`);
          }
        }
        assert.equal(badgeCount, views.length, `${name}: missing or duplicate wireframe badges`);
      }
    }
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
});
