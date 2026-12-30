import assert from "node:assert/strict";
import test from "node:test";
import { buildReaderModel, parseMarkVSpec } from "@markvspec/core";
import { renderDesignDocumentHtml } from "../src/design/document.js";
import { renderHandoffHtml } from "../src/design/handoff.js";
import { renderStaticDesignDocumentHtml } from "../src/index.js";

const source = `---
id: SCR-LISTS
type: screen
title: Lists
locale: en
---

# SCR-LISTS Lists

## States

- idle*

## Layout: desktop

### L1:L-List List

- stack

### L2:L-Other Other list

- stack

## Layout: mobile

### L1:L-List List

- stack

## Actions

### A1:A-Filter Filter

#### From

- idle

#### P1: Process Send filter

- request:
  - method: GET
  - path: /list
  - params:
    - page: 1
  - supersede requests in: L-List

### A-Page Change page

#### From

- idle

#### P2: Process Send page

- request:
  - method: GET
  - path: /list
  - supersede requests in: L-List

### A-Other Load independently

#### From

- idle

#### P1: Process Send other

- request:
  - method: GET
  - path: /list
  - supersede requests in: L-Other

### A-Initial Load initially

#### From

- idle

#### P1: Process Send initial

- request:
  - method: GET
  - path: /list

### A5:A-Receive Handle list

#### From

- idle

#### P1: Process Read responses

- receive:
  - response: A-Filter.P1.response
  - response: A-Page.P2.response
  - response: A-Other.P1.response
  - response: A-Initial.P1.response
- case: ready
  - response: 200
  - state: idle
- case: failure
  - response: 400
  - state: idle
`;

function card(html: string, action: string, step: string): string {
  const opening = `id="process-${action}-${step}"`;
  assert.ok(html.includes(opening), opening);
  return html.split(opening)[1].split("</article>")[0];
}

function trace(html: string): string {
  return html.match(/<table class="process-case request-supersession">[\s\S]*?<\/table>/u)?.[0] ?? "";
}

const actionLink = (action: string, step: string) => `href="#process-${action}-${step}"`;

test("preview, static HTML and print trace request and response processes in both directions", () => {
  const result = parseMarkVSpec(source);
  assert.deepEqual(result.diagnostics.filter(d => d.severity === "error"), []);
  const [filter, page, other, initial, receiver] = result.actions;
  const urls = {
    filter: actionLink(filter.id, "P1"), page: actionLink(page.id, "P2"),
    other: actionLink(other.id, "P1"), initial: actionLink(initial.id, "P1"),
    receiver: actionLink(receiver.id, "P1")
  };
  const documents = [
    renderStaticDesignDocumentHtml(result),
    renderDesignDocumentHtml(result, ""),
    renderDesignDocumentHtml(result, "", { pdf: true })
  ];
  for (const [index, html] of documents.entries()) {
    const sending = card(html, filter.id, "P1");
    const sentTrace = trace(sending);
    assert.match(sending, /<table class="process-params"[\s\S]*?<th scope="row">page<\/th>\s*<td>1<\/td>/u);
    assert.doesNotMatch(sending, /supersede requests in/u);
    assert.match(sentTrace, /L1 List \(L-List\)/u);
    assert.equal(sentTrace.split(urls.filter).length, 2);
    assert.ok(sentTrace.includes(urls.page));
    assert.ok(sentTrace.includes(urls.receiver));
    assert.ok(!sentTrace.includes(urls.other));
    assert.ok(!sentTrace.includes(urls.initial));
    assert.match(sentTrace, /stops before sending/u);
    assert.ok(trace(card(html, page.id, "P2")).includes(urls.receiver));
    assert.equal(trace(card(html, initial.id, "P1")), "");

    const receiving = card(html, receiver.id, "P1");
    const receivedTrace = trace(receiving);
    assert.ok(receiving.indexOf(receivedTrace) < receiving.indexOf('class="case-group"'));
    assert.match(receivedTrace, /L1 List \(L-List\)[\s\S]*?A1\.P1[\s\S]*?A-Page\.P2[\s\S]*?L2 Other list \(L-Other\)[\s\S]*?A-Other\.P1[\s\S]*?No supersession scope declared[\s\S]*?A-Initial\.P1/u);
    assert.match(receivedTrace, /last request sent in each declared scope[\s\S]*?Clear the waiting indicator[\s\S]*?keep earlier successes excluded/u);
    assert.match(receivedTrace, /discard earlier successes, failures, and cancellation notices before classifying the result[\s\S]*?display, state, waiting indicator, URL, history, and scroll position/u);
    for (const action of result.actions) {
      const step = action.processSteps[0];
      const link = [sentTrace, receivedTrace].join("").match(
        new RegExp(`<a ${actionLink(action.id, step.marker!)}[^>]*>`, "u")
      )?.[0] ?? "";
      assert.ok(link, action.id);
      if (index === 1) {
        assert.ok(link.includes(`data-mm-source-anchor="process:${action.id}.${step.marker}"`));
        assert.ok(link.includes(`data-mm-source-start-line="${step.location.line}"`));
      }
    }
  }
});

test("request source tables omit a referenced preparation step without substituting the sender", () => {
  const input = source
    .replace("#### P2: Process Send page", `#### P1: Process Prepare page

- result:
  - page: 2

#### P2: Process Send page`)
    .replace("A-Page.P2.response", "A-Page.P1.response");
  const result = parseMarkVSpec(input);
  assert.deepEqual(result.diagnostics.filter(d => d.severity === "error"), []);
  for (const html of [renderStaticDesignDocumentHtml(result), renderDesignDocumentHtml(result, "")]) {
    const receiving = trace(card(html, "A-Receive", "P1"));
    assert.ok(receiving.includes(actionLink("A-Filter", "P1")));
    assert.match(receiving, /No supersession scope declared[\s\S]*?A-Initial\.P1/u);
    assert.ok(!receiving.includes(actionLink("A-Page", "P1")));
    assert.ok(!receiving.includes(actionLink("A-Page", "P2")));
    assert.ok(!trace(card(html, "A-Page", "P2")).includes(actionLink("A-Receive", "P1")));
  }
});

test("renders request supersession when the request has no other details", () => {
  const minimal = source.replace(
    "  - method: GET\n  - path: /list\n  - params:\n    - page: 1\n",
    ""
  );
  assert.notEqual(minimal, source);
  const result = parseMarkVSpec(minimal);
  const [filter] = result.actions;
  for (const html of [renderStaticDesignDocumentHtml(result), renderDesignDocumentHtml(result, "")]) {
    const table = trace(card(html, filter.id, "P1"));
    assert.match(table, /L-List/u);
    assert.ok(table.includes(actionLink("A-Receive", "P1")));
  }
});

test("Japanese preview labels request scopes and process source lines", () => {
  const result = parseMarkVSpec(source.replace("locale: en", "locale: ja"));
  const html = renderDesignDocumentHtml(result, "");
  const table = trace(card(html, "A-Receive", "P1"));
  assert.match(table, /送信元[\s\S]*?競合範囲の指定なし/u);
  assert.match(table, /指定された範囲内の先行要求の成功・失敗・中止通知は結果の分類前に除外/u);
  assert.ok(table.includes(`${result.actions[0].processSteps[0].location.line}行`));
});

test("handoff links the same authored steps in its existing actions and cases section", () => {
  const entry = "lists.vspec.md";
  const reader = buildReaderModel({ entry, sources: new Map([[entry, source]]) });
  assert.ok(reader.ok, JSON.stringify(reader.diagnostics));
  const result = reader.model.documents.get(entry)!.definition;
  const html = renderHandoffHtml(reader);
  const tables = [...html.matchAll(/<div class="request-supersession">([\s\S]*?)<\/div>/gu)].map(([, value]) => value);
  assert.equal(tables.length, 4);
  const expectedLink = (i: number) => `href="#d1-l${result.actions[i].processSteps[0].location.line}"`;
  assert.ok(tables[0].includes(expectedLink(1)));
  assert.ok(tables[0].includes(expectedLink(4)));
  assert.ok(tables[3].includes(expectedLink(0)));
  assert.ok(tables[3].includes(expectedLink(1)));
  assert.match(tables[3], /No supersession scope declared[\s\S]*?A-Initial\.P1/u);
  assert.match(tables[3], /before classifying the result/u);
});

test("request supersession leaves Process notes and free-form results in the document", () => {
  const input = source.replace("  - supersede requests in: L-List\n\n### A-Page", `- result:
  - supersede requests in: authored result

The next bullet is a note.

- supersede requests in: L-List

### A-Page`);
  const result = parseMarkVSpec(input);
  assert.deepEqual(result.diagnostics.filter(d => d.code?.startsWith("action.request.")), []);
  for (const html of [
    renderStaticDesignDocumentHtml(result),
    renderDesignDocumentHtml(result, ""),
    renderDesignDocumentHtml(result, "", { pdf: true })
  ]) {
    const process = card(html, "A-Filter", "P1");
    assert.match(process, /supersede requests in[\s\S]*?authored result/u);
    assert.match(process, /The next bullet is a note[\s\S]*?supersede requests in: L-List/u);
    assert.equal(trace(process), "");
  }
});

test("handoff labels the supersession declaration and keeps ordinary layout links", () => {
  const entry = "lists.vspec.md";
  const input = source.replace("    - page: 1", "    - supersede requests in: L-List")
    .replace("\n### A-Page", `- result:
  - supersede requests in: L-List

The next bullet is a note.

- Supersede requests in: L-List

### A-Page`);
  const reader = buildReaderModel({ entry, sources: new Map([[entry, input]]) });
  assert.ok(reader.ok, JSON.stringify(reader.diagnostics));
  const html = renderHandoffHtml(reader);
  const lines = input.split("\n");
  const layoutLinks = lines.flatMap((line, index) =>
    line === "### L1:L-List List" ? [`#d1-l${index + 1}`] : []);
  assert.equal(layoutLinks.length, 2);

  function links(row: string) {
    return [...row.matchAll(/<a href="([^"]+)"/gu)].map(([, href]) => href);
  }

  function rowAt(line: number) {
    const anchor = `id="d1-l${line}"`;
    const position = html.indexOf(anchor);
    assert.ok(position >= 0, anchor);
    return html.slice(html.lastIndexOf("<tr>", position), html.indexOf("</tr>", position));
  }

  const declaration = reader.model.documents.get(entry)!.definition.actions[0].processSteps[0].supersedeRequestsIn;
  assert.ok(declaration);
  const declaredRow = rowAt(declaration.location.line);
  assert.match(declaredRow, /Request \/ Request supersession scope/u);
  assert.deepEqual(links(declaredRow), layoutLinks);
  const filterDetails = html.slice(html.indexOf('data-action="A-Filter"'), html.indexOf('data-action="A-Page"'));
  assert.equal([...filterDetails.matchAll(/class="request-supersession"/gu)].length, 1);

  for (const [indent, label] of [
    ["    ", "Parameters / supersede requests in"],
    ["  ", "Result / supersede requests in"],
    ["", "Supersede requests in"]
  ]) {
    const literal = `${indent}- ${label.split(" / ").at(-1)}: L-List`;
    const index = indent === "  " ? lines.indexOf(literal, declaration.location.line) : lines.indexOf(literal);
    assert.ok(index >= 0, literal);
    const row = rowAt(index + 1);
    assert.ok(row.includes(`>${label}</span>`), row);
    assert.match(row, />L-List /u);
    assert.doesNotMatch(row, /Request supersession scope/u);
    assert.deepEqual(links(row), layoutLinks);
  }
});
