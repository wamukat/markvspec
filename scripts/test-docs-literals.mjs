import { rewriteLinks } from "./rewrite-docs-links.mjs";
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
test("resolved reports cannot silently recur", () => {
  assert.ok(inspect("manual/find", "--fail-on-warnings", article("—fail-on-warnings")).errors.length);
  for (const section of ["manual/share", "reference/output"]) {
    assert.ok(inspect(section, "`[補足](docs/rules.pdf)`", code("[補足](/markvspec/ja/" +
      section.split("/")[0] + "/docs/rules.pdf/)")).errors.length);
  }
});
test("only real links change, even with identical code and image syntax", () => {
  const md = '| [補足](docs/rules.pdf) | [next](more.md "Go") |\n\n' +
    '![補足](docs/rules.pdf) `[補足](docs/rules.pdf)`\n\n~~~md\n[補足](docs/rules.pdf)\n~~~';
  assert.equal(rewriteLinks(md, href => "/ja/" + href),
    md.replace("(docs/", "(/ja/docs/").replace("(more.", "(/ja/more."));
});
test("relocate only real home images and preserve parentheses before titles", () => {
  const md = '![図](../../assets/a.png) `![図](../../assets/a.png)`\n\n' +
    '~~~md\n[a](../../assets/a.png)\n~~~\n\n[a](b(c) "Title") [b](b(c))';
  assert.equal(rewriteLinks(md, href => "/ja/" + href, href => href.slice(3)),
    md.replace("../../assets/", "../assets/").replaceAll("](b(c)", "](/ja/b(c)"));
});
test("relocate the thumbnail and its enclosing link independently", () => {
  const md = '[![見本](../../assets/a.png)](try.md)';
  assert.equal(rewriteLinks(md, href => "/ja/" + href, href => href.slice(3)),
    '[![見本](../assets/a.png)](/ja/try.md)');
});
