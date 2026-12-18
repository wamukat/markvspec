import assert from "node:assert/strict";
import test from "node:test";
import { inspect } from "./check-docs-literals.mjs";

const article = text => '<div class="sl-markdown-content">' + text + '</div>';
const code = text => article('<code>' + text + '</code>');
test("preserve punctuation, code boundaries, images and ordinary prose links", () => {
  const source = "~~~sh\ncheck --first\nrun --last\n~~~\n\n[go](a.md) `![図](img.png)`";
  const html = article('<code><div>check <span>--fir</span>st</div><div>run --last</div></code>' +
    '<a href="/x/">go</a><code>![図](img.png)</code>');
  assert.deepEqual(inspect("test", source, html).errors, []);
});
test("reject mutated, missing and duplicated options on unseen pages", () => {
  for (const actual of ["—fresh", "--fresh-extra", "none", "--fresh --fresh"]) {
    assert.ok(inspect("test", "--fresh", article(actual)).errors.length);
  }
  assert.throws(() => inspect("test", "body", article(" <script>hidden</script> ")), /empty/);
  assert.throws(() => inspect("test", "body", "<main></main>"), /missing/);
});
test("catch relative link and image substitutions in sample code", () => {
  for (const prefix of ["", "!"]) {
    const sample = prefix + "[guide](files/info.md)";
    for (const source of ["`" + sample + "`", "~~~\n" + sample + "\n~~~"]) {
      assert.deepEqual(inspect("test", source, code(sample)).errors, []);
      assert.ok(inspect("test", source, code(sample.replace("files/", "/ja/"))).errors.length);
    }
  }
});
test("known defects exempt only a single specific substitution in normal mode", () => {
  const source = "--fail-on-warnings";
  const actual = "—fail-on-warnings";
  const check = (s, h, strict) => inspect("manual/find", s, article(h), strict);
  assert.equal(check(source, actual).warnings.length, 1);
  assert.ok(check(source, actual, true).errors.length);
  assert.ok(inspect("other", source, article(actual)).errors.length);
  assert.ok(check(source, actual + "x").errors.length);
  assert.ok(check(source + " " + source, actual + " " + actual).errors.length);
  assert.deepEqual(check(source, source), { warnings: [], errors: [] });
});
