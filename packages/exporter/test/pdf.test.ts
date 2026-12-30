import assert from "node:assert/strict";
import { execFileSync, spawnSync } from "node:child_process";
import { mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join, resolve } from "node:path";
import test from "node:test";
import { exportMarkVSpecPdfFiles, renderPdfSource, renderStandaloneHtmlForFile, resolvePdfBrowserCommands } from "../src/index.js";

function example(name: string) {
  return resolve("../../examples", name + ".md");
}

test("PDF keeps the contents title and list together when they fit on one sheet", () => {
  const { html } = renderPdfSource(example("04-real-world-screens/login-basic.vspec"));
  assert.match(html, /\.toc-inline\s*\{[^}]*break-inside:avoid/u);
  assert.doesNotMatch(html, /\.toc-inline\s*\{[^}]*break-inside:auto/u);
});

test("PDF keeps empty state Actions summaries with other content", async (t) => {
  const browsers = resolvePdfBrowserCommands(process.platform);
  if (!browsers.some(browser => spawnSync(browser.command, [...browser.args, "--version"], { timeout: 5000 }).status === 0) ||
      spawnSync("pdftotext", ["-v"], { timeout: 5000 }).status !== 0) {
    return t.skip("Requires a Chrome-compatible browser and pdftotext");
  }

  const dir = mkdtempSync(join(tmpdir(), "markvspec-pdf-actions-"));
  try {
    for (const [file, emptyActions, details, actionId] of [
      ["notice-row-navigation", /^\s*Actions\s+None\.[ \t]*$/mu, "Action Details", "A-ReadBulletin"],
      ["message-row-navigation-ja", /^\s*アクション\s+なし。[ \t]*$/mu, "アクション詳細", "A-ReadThreadItem"]
    ] as const) {
      const [{ outputPath }] = await exportMarkVSpecPdfFiles([example(`08-contracts/${file}.vspec`)], dir, { browsers });
      const text = execFileSync("pdftotext", ["-layout", outputPath, "-"], { encoding: "utf8", timeout: 5000 });
      const pages = text.split("\f").map(page => page.replace(/^SCR-[A-Z0-9-]+[ \t]+\d+ \/ \d+[ \t]*$/gmu, "").trim());
      const emptyActionPages = pages.filter(page => emptyActions.test(page));
      assert.ok(emptyActionPages.length, `${file}: empty Actions summary is missing`);
      assert.ok(emptyActionPages.every(page => page.replace(emptyActions, "").trim()), `${file}: page contains only an empty Actions summary`);
      assert.ok(text.includes(details) && text.includes(actionId), `${file}: action details are missing`);
    }
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
});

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
    "scope: cross-field", 'class="validation-run"', "email and password are both present", 'data-viewport="mobile"', 'data-viewport="desktop"']) {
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

test("PDF keeps cross-field conditions and codes on their own rule rows", () => {
  const file = example("06-structured-sections/history-and-errors.vspec");
  const source = readFileSync(file, "utf8").replace(/- check: display name[^\n]+\n- error code: ERR-ACCOUNT-REQUIRED/u, `- rules:
  - required:
    - when: idle
    - error code: ERR-ACCOUNT-REQUIRED
  - format:
    - when: saving
    - error code: ERR-SECOND`);
  const rows = renderPdfSource(file, { source }).html.split("<tr>").map(row => row.split("</tr>")[0].replace(/<[^>]+>/gu, " "));
  const first = rows.findIndex(row => /required.*idle.*ERR-ACCOUNT-REQUIRED/u.test(row));
  assert.ok(first >= 0);
  assert.match(rows[first + 1], /format.*saving.*ERR-SECOND/u);
  assert.doesNotMatch(rows[first], /ERR-SECOND/u);
});

test("PDF distinguishes effective business messages from the original singular property", () => {
  const file = example("01-basics/hello-screen.vspec");
  for (const [properties, effective] of [
    ["- message: KeepSingle", "KeepSingle"],
    ["- messages:\n  - KeepPlural", "KeepPlural"],
    ["- message: KEEP_SINGLE_VALUE <tag>\n- messages:\n  - KeepPlural", "KeepPlural"]
  ]) {
    const source = readFileSync(file, "utf8") + "\n## Business Rules\n\n### R2:R-Save Save\n\n- description: Original\n" + properties;
    const html = renderPdfSource(file, { source }).html;
    const row = html.split("<tr>").map(part => part.split("</tr>")[0]).find(part => part.includes("Original"));
    assert.ok(row);
    assert.ok(row.split("<td").at(-1)?.includes(effective));
    if (properties.includes("KEEP_SINGLE_VALUE")) assert.match(row, /message: KEEP_SINGLE_VALUE &lt;tag&gt;.*KeepPlural/su);
  }
});

test("PDF makes relative links readable without a file destination and keeps HTTPS", () => {
  const file = example("01-basics/hello-screen.vspec");
  const source = readFileSync(file, "utf8") + "\n## Notes\n\n[Local guide](guide.md) [Web](https://example.com/) ![Missing](missing.png)";
  const html = renderPdfSource(file, { source }).html;
  assert.match(html, /Local guide.*guide\.md/su);
  assert.doesNotMatch(html, /href="guide\.md"/u);
  assert.match(html, /href="https:\/\/example.com\/"/u);
  assert.match(html, /Missing \(missing.png\)/u);
  const login = renderPdfSource(example("04-real-world-screens/login-basic.vspec")).html;
  assert.doesNotMatch(login, /href="\/password\/reset"/u);
  assert.match(login, /<td>href<\/td><td>\/password\/reset<\/td>/u);
});

test("PDF ignores only the initial BOM in documents and referenced screens", () => {
  const file = example("01-basics/hello-screen.vspec");
  const source = readFileSync(file, "utf8") + "\n## Notes\n\nA\uFEFFB";
  // Compare the document independently of the per-render CSP nonce.
  const body = (html: string) => html.split("<main")[1].split("</main>")[0];
  const plain = body(renderPdfSource(file, { source }).html);
  assert.ok(plain.includes("A\uFEFFB"));
  assert.equal(body(renderPdfSource(file, { source: "\uFEFF" + source }).html), plain);
  const project = example("07-project-documents/account-project.vspec.project");
  const bom = renderPdfSource(project, { readFile: path => "\uFEFF" + readFileSync(path, "utf8") });
  assert.equal(body(bom.html), body(renderPdfSource(project).html));
});

test("PDF associates unreadable project chapters by declaration, independent of ID prefixes", () => {
  const file = example("07-project-documents/absent.vspec.project");
  const ids = ["AB", "A"];
  for (const order of [ids, [...ids].reverse()]) {
    const screens = order.map(id => "  - id: SCR-" + id + "\n    path: " + id.toLowerCase() + ".vspec.md").join("\n");
    const source = "---\nid: PRJ-MISSING\ntype: project\ntitle: Missing\nscreens:\n" + screens + "\n---\n\n# PRJ-MISSING Missing";
    const result = renderPdfSource(file, { source, readFile: () => undefined });
    const chapters = result.html.split('<section class="pdf-screen"').slice(1);
    assert.equal(chapters.length, 2);
    order.forEach((id, i) => {
      const reason = "Project screen SCR-" + id + " file not found: " + id.toLowerCase() + ".vspec.md.";
      assert.ok(chapters[i].split("</section>")[0].includes(reason));
      assert.ok(result.diagnostics.some(d => d.message === reason));
    });
  }
});

test("PDF field validation keeps contract messages separate from ordered constraints", () => {
  const file = example("03-actions/single-field-validation.vspec");
  const original = readFileSync(file, "utf8");
  for (const check of ["", "- check: Common check\n"]) {
    for (const mode of ["common", "individual", "both"]) {
      const common = mode === "individual" ? "" : "- message: COMMON_FIELD_KEEP\n";
      const child = mode === "common" ? "" : "    - message: Username is required.\n";
      const source = original.replace(/- constraints:[\s\S]*?(?=### V-EmailRules)/u, check + common +
        "- constraints:\n  - required:\n    - when: idle\n" + child +
        "    - error code: ERR-FIRST\n  - length: element\n    - when: saving\n    - error code: ERR-SECOND\n\n");
      const html = renderPdfSource(file, { source }).html;
      const table = html.split("Field Validations</h3>")[1].split("</tbody>")[0];
      const rows = table.split("<tr>").map(row => row.split("</tr>")[0].replace(/<[^>]+>/gu, " ").trim());
      const first = rows.findIndex(row => /required.*idle.*ERR-FIRST/u.test(row));
      assert.ok(first > 0);
      assert.match(rows[first + 1], /length.*saving.*ERR-SECOND/u);
      assert.equal(rows[first].includes("Username is required."), mode !== "common");
      assert.equal(table.split("COMMON_FIELD_KEEP").length - 1, common ? 1 : 0);
      if (common) assert.match(rows[first - 1], /Username rules.*COMMON_FIELD_KEEP/u);
      if (check) assert.ok(rows[first - 1].includes("Common check"));
    }
  }
});

test("PDF preserves literal shadowed message markup without activating it", () => {
  const file = example("01-basics/hello-screen.vspec");
  const literal = "KEEP_SINGLE_VALUE <tag> **bold** [link](guide.md) ![x](image.png) & > ?";
  const source = readFileSync(file, "utf8") + "\n## Business Rules\n\n### R2:R-Save Save\n\n" +
    "- description: Before\n- message: " + literal + "\n- After\n- messages:\n  - KeepPlural\n  - AlsoPlural";
  const row = renderPdfSource(file, { source }).html.split("<tr>").find(row => row.includes("KeepPlural"))!.split("</tr>")[0];
  assert.ok(row.includes("KEEP_SINGLE_VALUE &lt;tag&gt; **bold** [link](guide.md) ![x](image.png) &amp; &gt; ?"));
  assert.doesNotMatch(row, /<img|href="guide|<tag>|<strong>bold/u);
  assert.match(row, /Before.*KEEP_SINGLE_VALUE.*After.*KeepPlural.*AlsoPlural/su);
  assert.equal(row.split("KEEP_SINGLE_VALUE").length, 2);
});

test("PDF retains unheaded Business Rules prose in the body, separate from diagnostics", () => {
  const file = example("01-basics/hello-screen.vspec");
  const source = readFileSync(file, "utf8") + "\n## Business Rules\n\n- message: FreeLiteral\n- messages:\n  - FreeSecond\n- The rest stays.";
  const { html, diagnostics } = renderPdfSource(file, { source });
  assert.equal(diagnostics.filter(d => d.severity === "warning").length, 1);
  const row = html.split("<tr>").find(row => row.includes("The rest stays."))!.split("</tr>")[0];
  assert.match(row, /message: FreeLiteral.*messages:.*<ul[^>]*>.*FreeSecond.*The rest stays\./su);
  assert.equal(row.split("<td").length, 3);
});

test("PDF distinguishes absent path from unreadable files per declaration in either order", () => {
  const file = example("07-project-documents/absent.vspec.project");
  const entries = ["A", "HELLO", "AB", "NOPATH"];
  for (const ids of [entries, [...entries].reverse()]) {
    const screens = ids.map(id => "  - id: SCR-" + id + (id === "NOPATH" ? "" : "\n    path: " + id.toLowerCase() + ".vspec.md"));
    const source = "---\nid: PRJ-MISSING\ntype: project\ntitle: Missing\nscreens:\n" + screens.join("\n") + "\n---\n\n# PRJ-MISSING Missing";
    const { html, diagnostics } = renderPdfSource(file, { source, readFile: path => path.endsWith("hello.vspec.md")
      ? "\uFEFF" + readFileSync(example("01-basics/hello-screen.vspec"), "utf8") : undefined });
    const chapters = html.split('<section class="pdf-screen"').slice(1);
    assert.equal(diagnostics.length, 3);
    ids.forEach((id, i) => {
      const reason = id === "NOPATH" ? "Project screen SCR-NOPATH is missing required field: path."
        : id === "HELLO" ? "/hello" : "Project screen SCR-" + id + " file not found: " + id.toLowerCase() + ".vspec.md.";
      assert.ok(chapters[i].split("</section>")[0].includes(reason), reason);
      if (id !== "HELLO") assert.equal(diagnostics.filter(d => d.message === reason).length, 1);
    });
  }
});

test("PDF distinguishes indented message properties from children of messages", () => {
  const file = example("01-basics/hello-screen.vspec");
  for (const indent of ["", " "]) {
    const source = readFileSync(file, "utf8") + "\n## Business Rules\n\n### R2:R-Save Save\n\n" +
      " - message: KEEP_SINGLE_VALUE **bold** ![x](image.png)\n" +
      indent + "- messages:\n" + indent + "  - KeepPlural\n" + indent + "  - message: ChildOnly";
    const { html, diagnostics } = renderPdfSource(file, { source });
    assert.equal(diagnostics.length, 0);
    const row = html.split("<tr>").find(row => row.includes("KeepPlural"))!.split("</tr>")[0];
    assert.ok(row.includes("KEEP_SINGLE_VALUE **bold** ![x](image.png)"));
    for (const value of ["KeepPlural", "ChildOnly"]) assert.equal(row.split(value).length, 2);
  }
});

test("classic PDF retains all element overview paragraphs without duplicating the summary or leaking comments", () => {
  const path = example("01-basics/hello-screen.vspec");
  for (const property of ["", "- description: Explicit description", "- purpose: Explicit purpose"]) {
    const source = readFileSync(path, "utf8").replace("- level: 1", [
      "First paragraph.", "", "<!-- Private memo -->", "", "Second paragraph.", "", "- level: 1", property
    ].join("\n"));
    const { html } = renderPdfSource(path, { source });
    const row = html.split("<tr>").find(part => part.includes("First paragraph."))?.split("</tr>")[0];
    assert.ok(row);
    assert.match(row, /First paragraph\.<\/p>\s*<p[^>]*>Second paragraph\./u);
    assert.equal(row.match(/First paragraph\./gu)?.length, 1);
    if (property) assert.ok(row.includes(property.split(": ")[1]));
    assert.doesNotMatch(html, /Private memo/u);
  }
});
