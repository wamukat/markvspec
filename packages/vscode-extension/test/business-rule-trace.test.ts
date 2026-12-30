import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";
import { parseMarkVSpec } from "@markvspec/core";
import { renderPreviewHtml } from "../src/extension.js";

test("the VS Code preview links the cover trace to two checks and three possible violation branches", () => {
  const source = readFileSync("../../examples/06-structured-sections/ordered-business-rules-ja.vspec.md", "utf8");
  const result = parseMarkVSpec(source);
  const html = renderPreviewHtml(result, { cspSource: "vscode-resource:" } as never,
    { layout: true, element: true, action: true }, undefined);
  const cover = html.split('<section class="business-rule-trace">').at(-1)?.split("</section>")[0] ?? "";
  assert.match(cover, /R7[\s\S]*R4[\s\S]*3 番目の判定候補/);
  const sourceLinks = [...cover.matchAll(/<a href="#(action-rule-[^"]+)">L\d+<\/a>/gu)];
  assert.equal(sourceLinks.length, 5);
  for (const [, id] of sourceLinks) {
    assert.match(html, new RegExp(`id="${id}"><a href="#business-rule-[^"]+">R-DomeReadiness</a>`, "u"));
  }
});
