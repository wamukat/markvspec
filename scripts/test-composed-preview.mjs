import { strict as assert } from "node:assert";
import { readFileSync } from "node:fs";
import { test } from "node:test";
import { parseMarkVSpec } from "@markvspec/core/browser";
import { composePreview } from "../docs-site/src/lib/compose-preview.js";

test("browser preview reports an unknown scenario in a loaded partial at its source line", () => {
  const source = name => readFileSync(new URL(`../examples/05-reuse/${name}.vspec.md`, import.meta.url), "utf8");
  const dependencies = {
    template: { result: parseMarkVSpec(source("shared-frame")) },
    partials: [{ id: "PRT-NEWS", result: parseMarkVSpec(source("shared-news.partial")) }]
  };
  const original = source("shared-board");
  assert.ok(composePreview(parseMarkVSpec(original), dependencies).validation.passed);
  const edited = original.replace("scenario: refresh-failed", "scenario: unknown-refresh");
  const { validation } = composePreview(parseMarkVSpec(edited), dependencies);
  assert.equal(validation.passed, false);
  assert.equal(validation.diagnostics.length, 1);
  assert.equal(validation.diagnostics[0].line, edited.split("\n").findIndex(line => line.includes("unknown-refresh")) + 1);
  assert.match(validation.diagnostics[0].message, /unknown-refresh/);
});
