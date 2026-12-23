import assert from "node:assert/strict";
import test from "node:test";
import { grammarStructuredItemForContext } from "../src/grammar-definition.js";
import { layoutDisplaySettings } from "../src/layout-domain.js";
import { parseMarkVSpec } from "../src/parser.js";
import { composeMarkVSpecTemplate } from "../src/project-loader.js";
import { computeMarkVSpecRenderInvalidation } from "../src/render-invalidation.js";
import { stateViewLayoutSignature } from "../src/state-view-signatures.js";

const screen = `---
id: SCR-FILTERS
type: screen
title: Filters
---

# SCR-FILTERS Filters

## Layout: mobile

### L-Filters Filters

- row

#### Items

- E-Search

## Elements

### E-Search Text

- value: Search
`;

test("reads canonical row wrap values without replacing the authored property", () => {
  assert.equal(grammarStructuredItemForContext("layout.metadata", "wrap").classification, "canonical");
  assert.equal(layoutDisplaySettings(parseMarkVSpec(screen).layoutGroups[0]).wrap, undefined);

  for (const wrap of [true, false]) {
    const result = parseMarkVSpec(screen.replace("- row", `- wrap: ${wrap}\n- row`));
    assert.deepEqual(result.diagnostics, []);
    assert.equal(result.layoutGroups[0].properties.wrap, String(wrap));
    assert.equal(layoutDisplaySettings(result.layoutGroups[0]).wrap, wrap);
  }
});

test("reports each invalid or misplaced wrap declaration on its source line", () => {
  const cases = [
    ["- row\n- wrap: auto", "layout.invalidWrap", "- wrap: auto"],
    ["- row\n- wrap: True", "layout.invalidWrap", "- wrap: True"],
    ["- row\n- wrap:", "layout.invalidWrap", "- wrap:"],
    ["- row\n- wrap", "layout.invalidWrap", "- wrap"],
    ["- stack\n- wrap: false", "layout.wrapRequiresRow", "- wrap: false"],
    ["- grid\n- wrap: false", "layout.wrapRequiresRow", "- wrap: false"],
    ["- inline\n- wrap: false", "layout.wrapRequiresRow", "- wrap: false"],
    ["- wrap: false", "layout.wrapRequiresRow", "- wrap: false"],
    ["- row\n\n#### Items\n\n- wrap: false", "layout.wrapRequiresMetadata", "- wrap: false"]
  ] as const;

  for (const [layout, code, line] of cases) {
    const source = layout.includes("#### Items")
      ? screen.replace("- row\n\n#### Items", layout)
      : screen.replace("- row", layout);
    const result = parseMarkVSpec(source);
    assert.deepEqual(result.diagnostics.map(({ code, severity, line }) => ({ code, severity, line })), [{
      code,
      severity: "warning",
      line: source.split("\n").indexOf(line) + 1
    }]);
    assert.equal(layoutDisplaySettings(result.layoutGroups[0]).wrap, undefined);
  }
});

test("distinguishes authored wrap settings in state view signatures", () => {
  const signature = (value: string) => stateViewLayoutSignature(parseMarkVSpec(value), "L-Filters", "mobile");
  const signatures = [screen, screen.replace("- row", "- row\n- wrap: true"), screen.replace("- row", "- row\n- wrap: false")]
    .map(signature);
  assert.equal(new Set(signatures).size, 3);
});

test("invalidates changed row fragments and signals wrap diagnostic changes", () => {
  const nowrap = screen.replace("- row", "- row\n- wrap: false");
  const validEdit = computeMarkVSpecRenderInvalidation(screen, nowrap);
  assert.equal(validEdit.requiresFullRender, false);
  assert.equal(validEdit.diagnosticsMayChange, false);
  assert.deepEqual(validEdit.wireframeRenderKeys, ["layout:mobile:L-Filters"]);
  assert.deepEqual(validEdit.previewDocumentRenderKeys, ["layouts:list"]);

  const invalid = nowrap.replace("wrap: false", "wrap: auto");
  for (const [before, after] of [[nowrap, invalid], [invalid, nowrap]]) {
    const edit = computeMarkVSpecRenderInvalidation(before, after);
    assert.equal(edit.diagnosticsMayChange, true);
    assert.deepEqual(edit.diagnosticsRenderKeys, ["diagnostics:list"]);
  }
});

test("invalidates a later wrap warning when an earlier edit moves its source line", () => {
  const source = screen.replace("## Elements", `### L-Later Later

- row
- wrap: auto

## Elements`);
  const line = parseMarkVSpec(source).diagnostics.find(({ code }) => code === "layout.invalidWrap")?.line;
  assert.ok(line);

  const withWrap = source.replace("- row", "- row\n- wrap: false");
  const withBlankLine = source.replace("### L-Later", "\n### L-Later");
  assert.deepEqual(computeMarkVSpecRenderInvalidation(source, withWrap).wireframeRenderKeys, ["layout:mobile:L-Filters"]);
  assert.deepEqual(computeMarkVSpecRenderInvalidation(source, withBlankLine).changedSectionIds, []);

  for (const edited of [withWrap, withBlankLine]) {
    assert.equal(parseMarkVSpec(edited).diagnostics.find(({ code }) => code === "layout.invalidWrap")?.line, line + 1);
    const invalidation = computeMarkVSpecRenderInvalidation(source, edited);
    assert.equal(invalidation.diagnosticsMayChange, true);
    assert.deepEqual(invalidation.diagnosticsRenderKeys, ["diagnostics:list"]);
  }
});

test("preserves wrap through template and slot composition", () => {
  const template = parseMarkVSpec(`---
id: TPL-SHELL
type: template
title: Shell
---

# TPL-SHELL Shell

## Layout: mobile

### L-Shell Shell

- row
- wrap: false

#### Items

- slot: content

## Slots

### content

- required: true
`);
  const slotScreen = parseMarkVSpec(screen
    .replace("## Layout: mobile", "## Slot: content: mobile")
    .replace("- row", "- row\n- wrap: true"));
  const composed = composeMarkVSpecTemplate(template, slotScreen);

  assert.equal(layoutDisplaySettings(composed.layoutGroups[0]).wrap, false);
  assert.equal(layoutDisplaySettings(composed.slotContents[0].layoutGroups[0]).wrap, true);
  assert.equal(stateViewLayoutSignature(composed, "L-Shell", "mobile"), stateViewLayoutSignature(template, "L-Shell", "mobile"));
});
