import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";
import { buildReaderModel, parseMarkVSpec } from "@markvspec/core";
import { renderStaticDesignDocumentHtml } from "../src/index.js";
import { renderDesignDocumentHtml } from "../src/design/document.js";
import { renderHandoffHtml } from "../src/design/handoff.js";

const matchSpec = `---
id: SCR-QUESTIONS
type: screen
title: Questions
locale: en
---

# SCR-QUESTIONS Questions

## States
- ready*
- review

## Layout: mobile

### L-Page
- stack
#### Items
- E-Show
- L-Question

### L-Question
- stack
- repeat:
  - src: \${data.questions}
#### Items
- E-Answer

## Elements

### E-Show Button
- label: Review
- action: A-Show

### E-Answer Input
- label: \${row.title}

## Actions

### A-Show Review findings
#### From
- ready
#### P1: Process Restore
- case: found
  - state: review
  - display:
    - target: E-Answer.error
    - message: V-Required.messages
    - match by: questionId
  - stop

## Preview Scenarios

### review

- samples:
  - L-Question:
    - rows:
      - row:
        - questionId: Q3
        - title: Optional question
      - row:
        - questionId: Q2
        - title: Main transport

### restored

- state: review
- cases:
  - A-Show.P1.found
- samples:
  - V-Required:
    - rows:
      - row:
        - questionId: Q1
      - row:
        - questionId: Q2

### zero-violations

- state: review
- cases:
  - A-Show.P1.found
- samples:
  - V-Required:
    - rows: []

### missing-key-samples

- state: review
- cases:
  - A-Show.P1.found

## Validations

### V2:V-Required Required answer
- target: E-Answer
- run: server
- check: Answer required.
- messages:
  - Enter an answer.
`;

function documents(source: string): string[] {
  const result = parseMarkVSpec(source);
  assert.deepEqual(result.diagnostics, []);
  const entry = "example.vspec.md";
  const reader = buildReaderModel({ entry, sources: new Map([[entry, source]]) });
  assert.ok(reader.ok, JSON.stringify(reader.diagnostics));
  return [
    renderStaticDesignDocumentHtml(result),
    renderDesignDocumentHtml(result, ""),
    renderDesignDocumentHtml(result, "", { pdf: true }),
    renderHandoffHtml(reader)
  ];
}

test("operation details identify the repeated row origin, its viewport and the navigation parameter", () => {
  const path = "../../examples/08-contracts/message-row-navigation-ja.vspec.md";
  for (const html of documents(readFileSync(path, "utf8"))) {
    assert.match(html, /押した行の起点/u);
    assert.match(html, /desktop · 起点の配置は未照合/u);
    assert.match(html, /mobile · <code>L-MobileMessage<\/code> · 押した行/u);
    assert.match(html, /\$\{view\.messageList\.messages\}/u);
    assert.match(html, /\/messages\/\{messageNo\}/u);
    assert.match(html, /\$\{row\.messageNo\}/u);
    assert.match(html, /\/messages\/MSG02/u);
  }
});

test("the match-by branch shows selected scenario outcomes, including missing, empty and unmatched keys", () => {
  for (const html of documents(matchSpec)) {
    assert.match(html, /Match by/u);
    assert.match(html, /<code>questionId<\/code>/u);
    assert.match(html, /<code>V-Required<\/code> → <code>L-Question<\/code>/u);
    assert.match(html, /<code>&quot;Q1&quot;<\/code> → No matching row/u);
    assert.match(html, /<code>&quot;Q2&quot;<\/code> → Row 2/u);
    assert.match(html, /No violation keys \(0 rows\)/u);
    assert.match(html, /Violation keys unavailable/u);
  }
});

test("the handoff match-by table specifies that a violation is displayed on every matching row", () => {
  const source = matchSpec
    .replace("        - title: Main transport\n", `        - title: Main transport
      - row:
        - questionId: 9007199254740993
        - title: First match
      - row:
        - questionId: 9007199254740992
        - title: Adjacent key
      - row:
        - questionId: 9007199254740993
        - title: Second match
`)
    .replace("### zero-violations", `      - row:
        - questionId: 9007199254740993

### zero-violations`);

  for (const [locale, heading, unmatched, single, multiple, label] of [
    ["en", "Match by", "No matching row", "Row 2", "Row 3, Row 5", "Display on all matching rows"],
    ["ja", "行の照合キー", "一致する表示行なし", "2行目", "3行目, 5行目", "一致したすべての行に表示"]
  ]) {
    const [staticHtml, previewHtml, printHtml, handoffHtml] = documents(source.replace("locale: en", `locale: ${locale}`));
    const matchRow = [...handoffHtml.matchAll(/<tr\b[^>]*>.*?<\/tr>/gsu)]
      .find(([row]) => row.includes(` / ${heading}</span>`) && row.includes("<code>questionId</code>"))?.[0];
    assert.ok(matchRow, heading);
    assert.ok(matchRow.includes(`<li><code>9007199254740993</code> → ${multiple} · ${label}</li>`));
    assert.ok(matchRow.includes(`<li><code>&quot;Q2&quot;</code> → ${single}</li>`));
    assert.ok(matchRow.includes(`<li><code>&quot;Q1&quot;</code> → ${unmatched}</li>`));
    assert.equal(handoffHtml.split(label).length - 1, 1);

    for (const html of [staticHtml, previewHtml, printHtml]) {
      assert.ok(html.includes(`<li><code>9007199254740993</code> → ${multiple}</li>`));
      assert.ok(!html.includes(label));
    }
  }
});
