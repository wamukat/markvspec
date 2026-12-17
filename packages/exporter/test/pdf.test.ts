import assert from "node:assert/strict";
import { mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join, resolve } from "node:path";
import test from "node:test";
import { renderPdfSource, renderStandaloneHtmlForFile } from "../src/index.js";

function example(name: string) {
  return resolve("../../examples", name + ".md");
}

test("PDF preserves the matrix and individual transitions independently of entry point parity", () => {
  const path = example("04-real-world-screens/search-list.vspec");
  const { html } = renderPdfSource(path);
  const table = html.split('class="doc-section transition-details"')[1]?.split("</tbody>")[0];
  assert.ok(table);
  assert.equal(table.split("<tbody>")[1].match(/<tr>/gu)?.length, 19);
  assert.match(html, /state-transition-matrix/u);
  assert.match(html, /data-mermaid-source/u);
  assert.match(table, /send-failed/u);
  assert.match(table, /failure/u);
  assert.match(html, /A-HandleNextPageResponse/u);
  assert.doesNotMatch(renderStandaloneHtmlForFile(path).html, /state-transition-matrix"[^>]*><thead/u);
});

test("PDF keeps identifiers, request and response, dedicated columns and residual properties", () => {
  const { html } = renderPdfSource(example("04-real-world-screens/login-basic.vspec"));
  for (const value of ["401", "200", "A-ForgotPassword", "F-LoginForm", "V-LoginForm",
    "scope: cross-field", "run: client", "email and password are both present", 'data-viewport="mobile"', 'data-viewport="desktop"']) {
    assert.ok(html.includes(value), value);
  }
  const history = renderPdfSource(example("06-structured-sections/history-and-errors.vspec")).html;
  for (const value of ["DOC-101", "DOC-118", "ERR-ACCOUNT-REQUIRED", "R-ACCOUNT-REQUIRED"]) assert.ok(history.includes(value), value);
});

test("display effects are present on the correct canvas, not only in definitions", () => {
  const { html } = renderPdfSource(example("03-actions/display-effects.vspec"));
  for (const [scenario, expected, other] of [
    ["idle-dialog", "mm-element-dialog", "mm-element-toast"],
    ["idle-toast", "mm-element-toast", "mm-element-dialog"],
    ["idle-field-error", "mm-field-error-message", "mm-element-dialog"]
  ]) {
    const view = html.split('data-state-view-title="idle / ' + scenario + '"')[1]?.split('class="display-explanations-box')[0];
    assert.ok(view?.includes(expected), scenario);
    assert.ok(!view.includes(other));
  }
});

test("a project combines its overview with locally scoped screen references in declaration order", () => {
  const path = example("07-project-documents/account-project.vspec.project");
  const { html } = renderPdfSource(path);
  const chapters = html.split('class="pdf-screen"');
  assert.equal(chapters.length, 3);
  assert.match(chapters[0], /Project Transition Diagram/u);
  for (const [i, id] of ["SCR-ACCOUNT-DASHBOARD", "SCR-ACCOUNT-SETTINGS"].entries()) {
    const chapter = chapters[i+1];
    assert.ok(chapter.startsWith(' data-title="' + id));
    assert.ok(chapter.includes('href="#screen-' + i + '-state-transition-table"'));
    assert.ok(chapter.includes('id="screen-' + i + '-state-transition-table"'));
    assert.ok(chapter.includes("wireframe-print-section"));
  }
  const missing = renderPdfSource(path, { readFile: () => undefined });
  assert.match(missing.html, /file not found/u);
  const restricted = renderPdfSource(path, { workspaceRoot: resolve("../../examples/01-basics"), readFile: () => assert.fail("unexpected read") });
  assert.match(restricted.html, /outside the workspace/u);
});

test("in-memory inputs, local images, dictionary and fallback remain bounded", () => {
  const dir = mkdtempSync(join(tmpdir(), "markvspec-pdf-"));
  try {
    const path = join(dir, "sample.vspec.md");
    const source = readFileSync(example("01-basics/hello-screen.vspec"), "utf8")
      .replace("locale: en", "locale: ja\nmessages: labels.yml") + "\n## Notes\n\n![local](chart.png)\n\n![outside](../outside.png)\n";
    writeFileSync(join(dir, "labels.yml"), "locale: ja\nmessages:\n  wireframe: 確認用キャンバス\n");
    writeFileSync(join(dir, "chart.png"), "test");
    const { html } = renderPdfSource(path, { source, workspaceRoot: dir });
    assert.match(html, /確認用キャンバス/u);
    assert.match(html, /data:image\/png;base64,dGVzdA==/u);
    assert.match(html, /outside \(\.\.\/outside.png\)/u);
    assert.match(html, /script-src 'nonce-/u);
    assert.doesNotMatch(renderPdfSource(path, { source, allowImages: false }).html, /dGVzdA==/u);
  } finally {
    rmSync(dir, { recursive: true });
  }
});

test("template diagnostics retain their origin and are not duplicated by composition", () => {
  const path = example("05-reuse/profile-page-with-template.vspec");
  const { html, diagnostics } = renderPdfSource(path, {
    readFile: file => file.endsWith("template-shell.vspec.md")
      ? readFileSync(file, "utf8") + "\n## Elements\n\n### E-Test UnknownElement\n"
      : readFileSync(file, "utf8")
  });
  const inherited = diagnostics.filter(d => d.sourcePath?.endsWith("template-shell.vspec.md"));
  assert.ok(inherited.length);
  assert.equal(new Set(inherited.map(d => JSON.stringify(d))).size, inherited.length);
  assert.match(html, /template-shell\.vspec\.md · /u);
});

test("PDF retains mixed business prose, empty Actions lead and source-relative message diagnostics", () => {
  const path = example("01-basics/hello-screen.vspec");
  const source = `---
id: SCR-TEST
type: screen
title: Test
messages: nohere.yml
---

# SCR-TEST Test

## Actions

OnlySummary

## Business Rules

### R1:R-Sample Sample

- description: Stable value
- extra documentation here
  - nested explanation
- messages:
  - Message here
`;
  const { html } = renderPdfSource(path, { source });
  for (const text of ["OnlySummary", "Stable value", "extra documentation here", "nested explanation", "Message here"]) {
    assert.equal(html.split(text).length, 2, text);
  }
  assert.ok(html.includes("nohere.yml"));
  assert.ok(!html.includes(resolve("../../examples")));
});
