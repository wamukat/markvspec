import assert from "node:assert/strict";
import test from "node:test";
import { documentDesignCss } from "../src/document-styles.js";
import { handoffStyle } from "../src/design/handoff-style.js";

test("screen hover paints only specification body cells, including row headings", () => {
  const colors = new Set<string>();
  for (const [css, table] of [
    [documentDesignCss(true), ".document .spec-table"],
    [documentDesignCss(false), ".document .spec-table"],
    [handoffStyle, ".spec"]
  ]) {
    const hover = css.match(/@media screen and \(hover:hover\)\{\s*([^{}]+)\{background:(#[a-f0-9]{6})\}/);
    assert.ok(hover);
    assert.equal(hover[1], table + ">tbody>tr:hover>:is(th,td)");
    colors.add(hover[2]);
    assert.doesNotMatch(css, /tr:hover\s*(?:td)?\{background:/);
  }
  assert.equal(colors.size, 1);
});

test("hover preserves a separate outline for focused and targeted rows", () => {
  assert.match(documentDesignCss(true), /\.document tr:focus,\.document tr:target\{outline:/);
  assert.match(handoffStyle, /\.spec>tbody>tr:target\{outline:/);
});

test("all specification tables keep the first key and heading visible while scrolling", () => {
  for (const css of [documentDesignCss(true), documentDesignCss(false)]) {
    const screen = css.slice(css.indexOf("@media screen{"), css.indexOf("@media print{"));
    assert.ok(screen.includes(".spec-table>:is(thead,tbody)>tr>:first-child{position:sticky;left:0"));
    assert.ok(screen.includes(".spec-table>tbody>tr>td:first-child{background:var(--doc-page)}"));
    assert.ok(screen.includes("tr:where(:has(.mm-unplaced-badge):not(:focus))>td:first-child{background:#fff7ed}"));
    assert.ok(screen.includes("scroll-padding-left:128px"));
    assert.ok(screen.includes("th[scope=row]{position:static;"));
    // Field / Value and From / To / Case / Trigger should fit the narrow view.
    assert.ok(screen.includes(":has(>thead>tr>th:nth-child(5)){min-width:30rem}"));
    assert.ok(screen.includes(".state-transition-matrix:has(>thead>tr>th:nth-child(3)){min-width:36rem}"));
  }
});
