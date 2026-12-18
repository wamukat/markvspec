// Validate the observable results of the standalone browser exercise, including a user's edit.
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { parseMarkVSpec } from "@markvspec/core/browser";
import { renderBrowserDesignDocumentHtml } from "@markvspec/document-renderer/browser";

const tutorial = readFileSync(new URL("../docs/ja/manual/screen.md", import.meta.url), "utf8");
const download = readFileSync(new URL("../docs-site/public/manual-files/contact.vspec.md", import.meta.url), "utf8");
assert.ok(tutorial.includes("```markdown markvspec\n" + download + "```"), "Contact exercise differs from its download");

const original = "連絡先を入力してください。";
for (const message of [original, "連絡先が必要です。"]) {
  const result = parseMarkVSpec(download.replace(original, message));
  assert.deepEqual(result.diagnostics, []);
  const html = renderBrowserDesignDocumentHtml(result);
  const views = html.split('class="doc-section state-screen-section"').slice(1);
  assert.deepEqual(views.map(view => view.match(/data-state-view-title="([^"]+)"/u)?.[1]),
    ["idle", "idle / empty-contact", "submitting"]);
  for (const [index, view] of views.entries()) {
    const diagram = view.split('class="wireframe-section"')[1]?.split("</section>")[0];
    assert.ok(diagram, "Missing diagram");
    assert.equal(diagram.includes(message), index === 1);
    if (message !== original) assert.ok(!diagram.includes(original));
    for (const id of ["E-Contact", "E-Send"]) {
      const attributes = diagram.match(new RegExp('<(?:input|button) [^>]*data-mm-id="' + id + '"[^>]*>', "u"))?.[0];
      assert.ok(attributes, id);
      assert.equal(/\sdisabled\b/u.test(attributes), index === 2);
    }
  }
}
console.log("Contact exercise: input, empty-field error and submitting checked before and after editing.");
