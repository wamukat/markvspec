import assert from "node:assert/strict";
import test from "node:test";
import { frontmatterFromMarkdown } from "mdast-util-frontmatter";
import { fromMarkdown } from "mdast-util-from-markdown";
import { frontmatter } from "micromark-extension-frontmatter";
import { parseMarkdownDocument } from "../src/markdown-document.js";
import type { MarkVSpecDiagnostic } from "../src/types.js";

const { markdownOptions } = await import(new URL("../../dist/front-matter.browser.js", import.meta.url).href);

test("matches the legacy Markdown tree for leading YAML fences and ordinary Markdown", () => {
  const body = ["# Screen", "", "[Part][p] &amp; text", "", "<!-- note -->", "", "- List", "", "---", "", "[p]: /part"];
  const prefixes = [
    ["---", "title: 日本語 🌱", "---"],
    ["\uFEFF--- \t", "# YAML heading", "[p]: /wrong", "---\t "],
    ["---", "", "", "---"],
    ["---", "---"],
    ["---", "key:\t\0\uFEFF", " ---", "----", "---\u2028", "---"],
    [" ---", "title: indented", "---"],
    ["\t---", "title: tab-indented", "---"],
    ["", "---", "title: late", "---"],
    ["---\u00A0", "title: nonbreaking space", "---"],
    ["---", "# Unclosed YAML heading", " ---", "----"],
    ["---"]
  ];
  function compare(source: string): void {
    const legacy = fromMarkdown(source, {
      extensions: [frontmatter("yaml")],
      mdastExtensions: [frontmatterFromMarkdown("yaml")]
    });
    assert.deepEqual(fromMarkdown(source, markdownOptions), legacy, JSON.stringify(source));
  }

  for (const ending of ["\n", "\r\n", "\r"]) {
    for (const prefix of prefixes) {
      compare(prefix.join(ending));
      compare([...prefix, ...body].join(ending));
    }
  }
  compare("\uFEFF---\r\ntitle: mixed\r\t\n---\t\r\n# Screen\n");
  compare("---\n- Unclosed fence\n---\u2029");
  compare(body.join("\n"));
});

test("retains YAML metadata, source lines and diagnostics for DSL fences", () => {
  const diagnostics: MarkVSpecDiagnostic[] = [];
  const source = "---\r\nid: SCR-Test\r\nreferences:\r\n  partials:\r\n    PRT-Part: part.vspec.md\r\n---\r\n# Screen";
  const document = parseMarkdownDocument(source, diagnostics);

  assert.deepEqual(diagnostics, []);
  assert.deepEqual(document.lines, source.split("\r\n"));
  assert.equal(document.bodyStartIndex, 6);
  assert.deepEqual(document.frontMatter, { id: "SCR-Test" });
  assert.deepEqual(document.frontMatterLines, new Map([["id", 2], ["references", 3]]));
  assert.deepEqual(document.references, { partials: { "PRT-Part": "part.vspec.md" } });
  assert.deepEqual(document.headings, [{ depth: 1, text: "Screen", line: 7 }]);

  const missing: MarkVSpecDiagnostic[] = [];
  assert.equal(parseMarkdownDocument(`\uFEFF${source}`, missing).bodyStartIndex, 0);
  assert.equal(missing[0]?.line, 1);
  assert.equal(missing[0]?.severity, "warning");

  const unclosed: MarkVSpecDiagnostic[] = [];
  assert.equal(parseMarkdownDocument("---\n# Screen\n---\t", unclosed).bodyStartIndex, 3);
  assert.deepEqual(unclosed, [{ severity: "error", message: "Unclosed YAML Front Matter.", line: 1 }]);
});
