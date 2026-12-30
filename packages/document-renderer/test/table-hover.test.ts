import assert from "node:assert/strict";
import test from "node:test";
import { documentDesignCss } from "../src/document-styles.js";
import { renderTableWithCells, rowspanPrefixCells } from "../src/index.js";
import { handoffStyle } from "../src/design/handoff-style.js";

test("ordinary documents reserve pointer feedback for links", () => {
  for (const css of [documentDesignCss(true), documentDesignCss(false)]) {
    assert.doesNotMatch(css, /(?:tr|td|th|\.spec-item|\.process-case|\.process-summary|\.process-params)\)?:hover/);
    assert.match(css, /\[role=link\].*:hover\{text-decoration:underline/);
    assert.match(css, /state-transition-matrix :is\(th,td\).*border-right:1px.*border-bottom:1px/);
    assert.match(css, /\.mm-layout-disabled\{opacity:1;background-color:/);
    assert.match(css, /wireframe-section>\.mm-wireframe\{.*background:white/);
  }
  assert.match(handoffStyle, /\.spec>tbody>tr:hover>:is\(th,td\)/);
});

test("hover preserves a separate outline for focused and targeted rows", () => {
  assert.match(documentDesignCss(true), /\.document tr:focus,\.document tr:target\{outline:/);
  assert.match(handoffStyle, /\.spec>tbody>tr:target\{outline:/);
});

test("all specification tables keep the first key and heading visible while scrolling", () => {
  for (const css of [documentDesignCss(true), documentDesignCss(false)]) {
    const screen = css.slice(css.indexOf("@media screen{"), css.indexOf("@media print{"));
    assert.ok(screen.includes(".spec-table>:is(thead,tbody)>tr>:first-child{position:sticky;left:0"));
    assert.ok(css.includes(".spec-table>tbody>tr>td{background:var(--doc-page)}"));
    assert.ok(screen.includes(".spec-table>.spec-item>tr+tr>:first-child{position:static}"));
    assert.ok(css.includes("tr:where(:has(.mm-unplaced-badge))>td{background:#fff7ed}"));
    assert.ok(screen.includes("scroll-padding-left:128px"));
    assert.doesNotMatch(screen, /\.state-comparison/);
    // Field / Value and From / To / Case / Trigger should fit the narrow view.
    assert.ok(screen.includes(":has(>thead>tr>th:nth-child(5)){min-width:30rem}"));
    assert.ok(screen.includes("thead>tr>th:first-child{width:112px;min-width:112px}"));
    assert.ok(screen.includes("tr:has(>th:nth-child(5))>th+th{min-width:5rem}"));
    assert.ok(screen.includes(".state-transition-matrix:has(>thead>tr>th:nth-child(3)){min-width:36rem}"));
  }
});

test("grouped tables alternate by item across single and multiple detail rows", () => {
  const counts = [1, 2, 1, 4, 3];
  const rows = counts.flatMap((count, i) => Array.from({ length: count }, (_, j) => [
    ...rowspanPrefixCells(j === 0 ? count : 0, ["ID" + i, "target" + i]),
    "detail" + j,
    ...rowspanPrefixCells(j === 0 ? count : 0, ["notes" + i])
  ]));
  const html = renderTableWithCells(["ID", "target", "detail", "notes"], rows);
  const items = [...html.matchAll(/<tbody class="spec-item">(.*?)<\/tbody>/gu)];
  assert.deepEqual(items.map(item => item[1].match(/<tr>/gu)?.length), counts);
  items.forEach((item, i) => {
    assert.equal(item[1].match(/<td/g)?.length, 3 + counts[i]);
    assert.ok(item[1].includes("ID" + i));
    assert.ok(item[1].endsWith("<td>detail" + (counts[i] - 1) + "</td></tr>") || counts[i] === 1);
  });
});

test("merged cells share keyboard focus and print as a group", () => {
  for (const css of [documentDesignCss(true), documentDesignCss(false)]) {
    const [screen, print] = css.split("@media print{");
    assert.match(screen, /\.spec-item:nth-of-type\(even\)/);
    assert.match(screen, /\.spec-item:where\(:has\(:focus-visible\)\)>tr>td/);
    assert.match(print, /\.spec-table>\.spec-item,[^{]+\{break-inside:avoid\}/);
    assert.doesNotMatch(print, /:hover|#c5e3ff/);
  }
  assert.doesNotMatch(handoffStyle, /\.spec-item/);
});

test("diagnostic severity and numeric line stay legible next to long messages", () => {
  for (const css of [documentDesignCss(true), documentDesignCss(false)]) {
    // Shared rules can follow media blocks containing nested @container or @page rules.
    let depth = 0;
    const shared = css.split("\n").filter(line => {
      const topLevel = depth === 0 && !line.trimStart().startsWith("@");
      depth += line.split("{").length - line.split("}").length;
      return topLevel;
    }).join("\n");
    assert.equal(depth, 0);
    assert.doesNotMatch(shared, /@container|@page|\.state-comparison \.spec-table td::before/u);
    assert.match(shared, /\.mm-diagnostic-severity\{white-space:nowrap\}/u);
    assert.match(shared, /\.mm-export-diagnostics table\)>thead>tr>th:nth-child\(2\)\{min-width:5ch\}/u);
    assert.match(shared, /\.spec-table:has\(\.mm-diagnostic-severity\)>tbody>tr>td:nth-child\(2\)\{white-space:nowrap\}/u);
    assert.doesNotMatch(shared, /\.mm-export-diagnostics[^{]*td[^{}]*\{white-space:nowrap/u);
  }
});

test("dark Webviews keep scenario case IDs on the light document background", () => {
  const contrast = "body.vscode-dark .document .scenario-cases code.mm-inline-token{background:transparent}";
  assert.ok(documentDesignCss(true).includes(contrast));
  assert.ok(!documentDesignCss(false).includes(contrast));
});

test("validation tables give checks and backlinks space in a narrow screen and keep print labels intact", () => {
  for (const css of [documentDesignCss(true), documentDesignCss(false)]) {
    const narrow = css.split("@media screen and (max-width:759px){")[1].split("@media print{")[0];
    const print = css.split("@media print{")[1];
    assert.match(css, /\.validation-codes code\{background:#edf3f6;color:inherit/u);
    assert.match(narrow, /\.validation-section \.spec-table>thead>tr>th\+th\{min-width:13rem\}/u);
    assert.match(narrow, /td:has\(\.validation-run,\.field-validation-references\)\{min-width:11rem\}/u);
    assert.match(narrow, /\.spec-table-wrap\{overflow-x:auto\}/u);
    assert.match(print, /\.validation-run\{overflow-wrap:normal;word-break:keep-all\}/u);
    assert.doesNotMatch(print, /min-width:(?:13|11)rem/u);
  }
});
