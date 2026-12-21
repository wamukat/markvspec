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

test("a horizontally scrolled transition matrix keeps both the axis and source state", () => {
  const css = documentDesignCss(true);
  assert.match(css, /\.state-transition-matrix th:is\(\[scope=row\],\.state-transition-axis-cell\)\{position:sticky;left:0/);
  assert.match(css, /\.spec-table-wrap:has\(>\.state-transition-matrix\)\{scroll-padding-left:/);
});
