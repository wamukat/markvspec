import assert from "node:assert/strict";
import test from "node:test";
import * as yaml from "yaml";

// Exercise the shipped adapter, not the Node entry recompiled by tsconfig.test.
const browser = await import(new URL("../../dist/front-matter.browser.js", import.meta.url).href) as typeof yaml;
type Parser = Pick<typeof yaml, "parseDocument" | "LineCounter" | "isMap" | "isScalar">;

function read(parser: Parser, source: string) {
  const lineCounter = new parser.LineCounter();
  const doc = parser.parseDocument(source, { lineCounter, uniqueKeys: false });
  const lines = new Map<string, number>();
  if (parser.isMap(doc.contents)) {
    for (const { key } of doc.contents.items) {
      if (parser.isScalar(key) && key.range) lines.set(String(key.value), lineCounter.linePos(key.range[0]).line + 1);
    }
  }
  const errors = doc.errors.map(({ code, message, linePos }) => ({ code, message, linePos }));
  try {
    return { lines, errors, data: errors.length ? undefined : doc.toJS() };
  } catch (error) {
    return { lines, errors, failure: String(error) };
  }
}

test("browser front matter preserves YAML values, key locations, failures and diagnostics", () => {
  for (const source of [
    "id: 0012\nhex: 0xff\noctal: 0o12\nfloat: -4e-2\nnumber: .inf\nnotNumber: .NaN",
    "a: yes\nb: true\na: false\nc: null\nd: 2024-12-01\nstr: !!str 0012",
    "a: !!timestamp 2024-12-01\nb: !!int 22\nc: !custom text\nd: !!set { a, b }",
    "a: !!omap [a: 1, b: 2]\nb: !!pairs [a: 1, a: 2]",
    "key: &x [1, 2]\na: *x\nkey: &x [3]\nb: *x",
    "nested: &a { self: *a }\nref: *a",
    "unknown: *missing",
    "a: &a [1]\nb: [" + Array(102).fill("*a").join(", ") + "]",
    "references:\r\n  partials:\r\n    PRT-Summary: ./概要.vspec.md",
    "id: a\nid: b\n__proto__: safe\nconstructor: value",
    "? [1, {foo: bar}]\n: value\n? { nested: [1, 2] }\n: another",
    "? - |\n    multiline\n    ---\n  - 'a,b'\n: 1",
    "%YAML 1.1\n---\na: yes\nb: 012\nc: &c {a: 1}\nd: {<<: *c}",
    "%YAML 1.2\n---\na: yes\nb: 012",
    "id: 1\nnext: [1, 2\nlast: a", "broken: \"\\q\"", "a: 1\n---\nb: 2",
    "# empty", "!!str 12", "bad: !!int invalid", "a: |\n  text\n  line\n"
  ]) {
    assert.deepEqual(read(browser, source), read(yaml, source), source);
  }
  const result = read(browser, "bytes: !!binary SGk=\na: &x [1]\nb: *x");
  const data = result.data as { bytes: Uint8Array; a: number[]; b: number[] };
  assert.deepEqual(data.bytes, new Uint8Array([72, 105]));
  assert.equal(data.a, data.b);
});
