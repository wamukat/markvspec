import assert from "node:assert/strict";
import test from "node:test";
import { readFileSync } from "node:fs";
import { parseMarkVSpec, receiveEntry, evaluateScreen } from "../src/index.js";

const source = readFileSync("../../examples/08-contracts/listing.vspec.md", "utf8");
const doc = parseMarkVSpec(source);
function values(query: Record<string, unknown>, text = source) {
  const r = receiveEntry(parseMarkVSpec(text), query);
  assert.equal(r.status, "accepted");
  return r.model.検索条件 as Record<string, unknown>;
}

test("receive is atomic and distinguishes absent, invalid and unknown", () => {
  assert.deepEqual(doc.diagnostics, []);
  assert.equal(receiveEntry(doc).status, "unknown");
  assert.equal(receiveEntry(doc, {}).entry?.restoreInput, false);
  assert.equal(values({}).ページ番号, 1);
  for (const page of ["", " 0 ", "+1", "-1", "1.0", "２", "2147483648", null, false]) {
    const r = receiveEntry(doc, { page });
    assert.equal(r.status, "invalid");
    assert.equal(r.model, undefined);
  }
  assert.equal(evaluateScreen(doc, { query: "page=1&page=2" }).status, "invalid");
  assert.equal(values({ page: "00" }).ページ番号, 1);
  assert.equal(values({ page: "2147483647" }).ページ番号, 2147483647);
  assert.equal(values({ usageStatus: null }).利用状態, null);
  assert.equal(receiveEntry(doc, { usageStatus: "null" }).status, "invalid");
});

test("White_Space classification runs once before trim and replacement", () => {
  for (const sortJoken of ["", "\u00a0", "　", "\u0085"]) assert.equal(values({ sortJoken }).順序, "0");
  for (const sortJoken of ["\u200b", "\ufeff", "1  2", "null"]) assert.equal(values({ sortJoken }).順序, sortJoken);
  assert.equal(values({ sortJoken: "　1　" }).順序, "1");
  assert.equal(values({ sortJoken: "　1　" }, source.replace("- trim: true", "")).順序, "　1　");
  assert.equal(values({}, source.replace('on missing: "0"', 'on missing: " "')).順序, " ");
  assert.equal(values({}, source.replace("0: 1", "1: 2")).ページ番号, 1);
});

test("invalid contracts and entry escapes fail at definition time", () => {
  for (const change of [
    source.replace("0: 1", "0: 1\n      - 1: 2"), source.replace("0: 1", '0: "1"'),
    source.replace("0: 1", "0: 1\n      - 0: 2"), source.replace("on missing: 1", "on missing: 0"),
    source.replace("type: boolean", "type: boolean\n    - trim: true"),
    source.replace("検索条件.順序", "検索条件.ページ番号"), source.replace("検索条件.順序", "検索条件.unknown"),
    source.replace("label: Listing", "label: ${entry.restoreInput}"),
    source.replace("on missing: false", "default: false")
  ]) assert(parseMarkVSpec(change).diagnostics.some(d => d.severity === "error"));
});

test("route aliases collide and entry values are read-only on page.load", () => {
  const duplicate = source.replace("## Screen Data", "### GET /listing\n\n## Screen Data");
  assert(parseMarkVSpec(duplicate).diagnostics.some(d => d.message.includes("duplicate entry")));
  const read = source.replace("## Screen Data", `## Events

- page.load: A-Prepare

## Actions

### A-Prepare Prepare

#### From
- ready

#### P1: Process Prepare
- case: ok
  - model: \${model.検索条件.順序} = \${entry.restoreInput}

## Screen Data`);
  assert(!parseMarkVSpec(read).diagnostics.some(d => d.code === "entry.invalid"));
  assert(parseMarkVSpec(read.replace("${model.検索条件.順序} = ", "")).diagnostics.some(d => d.code === "entry.invalid"));
});
