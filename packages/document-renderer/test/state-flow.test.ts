import assert from "node:assert/strict";
import test from "node:test";
import { parseMarkVSpec } from "@markvspec/core";
import { renderDesignDocumentHtml } from "../src/design/document.js";
import { renderStaticDesignDocumentHtml } from "../src/index.js";

function screen(states: string) {
  return parseMarkVSpec(`---
id: SCR-BOOK
type: screen
title: Book
locale: en
---

# SCR-BOOK Book

${states}## Layout: desktop

### L-Page Page

- stack

#### Items

- E-Title

## Elements

### E-Title Heading

- level: 1
- label: Night train
`);
}

test("an undeclared state list leaves no empty diagram or gap in section numbers", () => {
  const result = screen("");
  for (const pdf of [false, true]) {
    const html = renderDesignDocumentHtml(result, "", { pdf });
    assert.doesNotMatch(html, /state-flow-section|data-mermaid-source|data-mermaid-placeholder/);
    assert.match(html, /data-section-number="2" id="state-transition-table"/);
    assert.match(html, /state-views-section" data-section-number="3"/);
    assert.match(html, /Night train/);
  }
  assert.doesNotMatch(renderStaticDesignDocumentHtml(result), /id="state-flow"|href="#state-flow"/);
});

test("a single state without transitions still has a diagram and table link", () => {
  const result = screen("## States\n\n- ready*\n\n");
  for (const pdf of [false, true]) {
    const html = renderDesignDocumentHtml(result, "", { pdf });
    assert.match(html, /state-flow-section" data-section-number="2"/);
    assert.match(html, /data-mermaid-source><code class="language-mermaid">flowchart TB\s+S0.*ready/);
    assert.match(html, /href="#state-transition-table"/);
    assert.match(html, /data-section-number="3" id="state-transition-table"/);
  }
});
