import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";
import { parseMarkVSpec } from "@markvspec/core";
import { renderPreviewHtml } from "../src/extension.js";

test("the VS Code webview retains field validation links and execution locations in both locales", () => {
  for (const locale of ["en", "ja"]) {
    const suffix = locale === "ja" ? "-ja" : "";
    const source = readFileSync(`../../examples/08-contracts/validation-locations${suffix}.vspec.md`, "utf8");
    const result = parseMarkVSpec(source);
    const html = renderPreviewHtml(result, { cspSource: "vscode-resource:" } as never,
      { layout: true, element: true, action: true }, undefined);
    assert.match(html, locale === "ja" ? /<h3>単項目検査<\/h3>/u : /<h3>Field Validations<\/h3>/u);
    assert.match(html, locale === "ja" ? /<h3>複合項目検査<\/h3>/u : /<h3>Cross-field Validations<\/h3>/u);
    for (const run of ["client", "server", "unspecified"]) {
      assert.equal(html.split(`data-validation-run="${run}"`).length - 1, 3);
    }
    const destinations = [...html.matchAll(/href="#(validation-(?:definition|reference)-[^"]+)"/gu)];
    assert.ok(destinations.length > 10);
    for (const [, id] of destinations) {
      assert.equal(html.split(`id="${id}"`).length - 1, 1);
    }
    const reused = [...html.matchAll(/class="field-validation-references">([\s\S]*?)<\/ul>/gu)]
      .find(([, entries]) => entries.includes("A1.P1") && entries.includes("A2.P1"));
    assert.ok(reused);
  }
});
