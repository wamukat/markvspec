import assert from "node:assert/strict";
import test from "node:test";
import { readerSource } from "../src/reader-source.js";

test("source occurrences retain duplicate names and values under their own parent", () => {
  const raw = [
    "---", "title: example", "---", "# SCR-Test", "## Actions",
    "### A-Submit Submit", "#### P1: Process Validate",
    "- case: invalid", "  - display:", "    - target: E-A.error", "    - message: Check: A",
    "- case: invalid", "  - display:", "    - target: E-B.error",
    "### A-Submit Submit", "#### P1: Process Validate", "- case: invalid", ""
  ];
  const { lines } = readerSource(raw.join("\r\n"));
  assert.deepEqual(lines.map(row => row.raw), raw);
  assert.deepEqual(lines.map(row => row.line), raw.map((_, i) => i + 1));
  assert.equal(lines[1].kind, "frontMatter");
  assert.equal(lines[5].section, "Actions");
  assert.equal(lines[5].endLine, 14);
  assert.equal(lines[5].parentLine, 5);
  assert.equal(lines[6].value, "P1: Process Validate");
  assert.equal(lines[6].parentLine, 6);
  assert.deepEqual(lines.filter(row => row.key === "case").map(row =>
    [row.line, row.endLine, row.parentLine, row.value]
  ), [[8, 11, 7, "invalid"], [12, 14, 7, "invalid"], [17, 17, 16, "invalid"]]);
  assert.deepEqual(lines.filter(row => row.key === "target").map(row =>
    [row.parentLine, row.value]
  ), [[9, "E-A.error"], [13, "E-B.error"]]);
  assert.equal(lines[8].value, "");
  assert.equal(lines[10].value, "Check: A");
  assert.equal(lines.at(-1)?.kind, "blank");
});

test("only real headings and list items create structure; unknown material survives", () => {
  const source = [
    "## Notes", "First paragraph.", "", "Second paragraph.", "",
    "<!--", "## Actions", "- case: success", "-->", "",
    "~~~md", "## Elements", "- label: example", "~~~", "",
    "## New Syntax", "- https://example.org", "", "> - label: example",
    "", "## Layout: desktop", "### L-Page", "- stack"
  ].join("\n");
  const { lines } = readerSource(source);
  assert.equal(lines[1].kind, "prose");
  assert.equal(lines[3].parentLine, 1);
  assert.equal(lines[5].endLine, 9);
  assert.equal(lines[7].kind, "comment");
  assert.equal(lines[7].parentLine, 6);
  assert.equal(lines[10].endLine, 14);
  assert.equal(lines[12].kind, "code");
  assert.equal(lines[12].section, "Notes");
  assert.equal(lines[15].sectionKind, "Unknown");
  assert.equal(lines[16].kind, "item");
  assert.equal(lines[18].kind, "unknown");
  assert.equal(lines[22].section, "Layout: desktop");
  assert.equal(lines[22].sectionKind, "Layout");
  assert.equal(lines[22].parentLine, 22);
  assert.deepEqual(lines.filter(row => row.kind === "property"), []);
});

test("multiline values retain every line, including indentation and blank lines", () => {
  const { lines } = readerSource("## Elements\n### E-Message Text\n- value: line 1\n  line 2\n\n  after blank\n- label: next");
  assert.equal(lines[2].endLine, 6);
  assert.equal(lines[3].raw, "  line 2");
  assert.equal(lines[3].parentLine, 3);
  assert.equal(lines[5].parentLine, 3);
  assert.equal(lines[6].parentLine, 2);
  assert.ok(lines.every(row => !row.parentLine || row.parentLine < row.line));
});
