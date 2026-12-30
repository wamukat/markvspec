import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";
import { buildReaderModel, parseMarkVSpec } from "@markvspec/core";
import { renderDesignDocumentHtml } from "../src/design/document.js";
import { renderHandoffHtml } from "../src/design/handoff.js";
import { renderStaticDesignDocumentHtml } from "../src/index.js";

const example = (ja: boolean) =>
  readFileSync(`../../examples/06-structured-sections/ordered-business-rules${ja ? "-ja" : ""}.vspec.md`, "utf8");

function handoffDocument(source: string) {
  const entry = "ordered-rules.vspec.md";
  const reader = buildReaderModel({ entry, sources: new Map([[entry, source]]) });
  assert.ok(reader.ok, JSON.stringify(reader.diagnostics));
  return renderHandoffHtml(reader);
}

function documents(source: string) {
  const result = parseMarkVSpec(source);
  return [
    renderStaticDesignDocumentHtml(result),
    renderDesignDocumentHtml(result, ""),
    renderDesignDocumentHtml(result, "", { pdf: true }),
    handoffDocument(source)
  ];
}

function traceSections(html: string) {
  return [...html.matchAll(/<section class="business-rule-trace">([\s\S]*?)<\/section>/gu)].map(match => match[1]);
}

function tableRows(html: string) {
  return [...html.matchAll(/<tbody>([\s\S]*?)<\/tbody>/gu)]
    .flatMap(([, body]) => [...body.matchAll(/<tr>([\s\S]*?)<\/tr>/gu)].map(([, row]) => row));
}

function assertSourceLinks(html: string, trace: string, lines: number[]) {
  const found = [...trace.matchAll(/<a href="#([^"]+)">L(\d+)<\/a>/gu)];
  assert.deepEqual(found.map(([, , line]) => Number(line)), lines);
  for (const [, id] of found) assert.ok(html.includes(`id="${id}"`), id);
}

test("both formats and preview show the check order and five reachable cover references in both languages", () => {
  for (const ja of [false, true]) {
    const source = example(ja);
    const line = (position: number) => source.slice(0, position).split("\n").length;
    const checkLines = [...source.matchAll(/^ *- check: R-DomeReadiness/gmu)].map(match => line(match.index));
    const branchLines = [...source.matchAll(/^  - includes violation: R-DomeReadiness/gmu)].map(match => line(match.index));
    for (const html of documents(source)) {
      const traces = traceSections(html);
      assert.equal(traces.length, 4);
      const [parent, , , cover] = traces;
      assert.match(parent, ja ? /判定順/ : /Check order/);
      const order = parent.split('<div class="business-rule-references">')[0];
      assert.match(order, /R5[\s\S]+R6[\s\S]+R7/u);
      assert.match(order, ja ? /保護カバーのロックを検知/ : /sensor still reports the protective cover is locked/);
      assert.match(cover, ja ? /3 番目の判定候補/ : /Candidate 3 in/);
      assert.match(cover, ja ? /別の原因からも到達/ : /reached for other reasons/);
      const rows = tableRows(cover);
      assert.equal(rows.length, 5);
      assert.match(rows[0], ja ? /A3[\s\S]*P2[\s\S]*工程直下/ : /A3[\s\S]*P2[\s\S]*Directly in step/);
      assert.match(rows[1], /A5[\s\S]*P1[\s\S]*live/);
      assert.match(rows[2], /A3[\s\S]*P3[\s\S]*failure/);
      assert.match(rows[3], /A3[\s\S]*P3[\s\S]*removed/);
      assert.match(rows[4], /A5[\s\S]*P2[\s\S]*failure[\s\S]*SHUTTER/);
      assert.match(rows[4], ja ? /センサーデータの欠落[\s\S]*SHUTTER[\s\S]*観測中止（PAUSE）/ : /missing sensor snapshot[\s\S]*SHUTTER[\s\S]*observing suspension \(PAUSE\)/i);
      assert.doesNotMatch(rows.slice(0, 2).join(""), /SHUTTER|PAUSE/);
      assertSourceLinks(html, cover, [...checkLines, ...branchLines]);
    }
  }
});

test("handoff labels only parsed rule references and preserves identically named process fields", () => {
  for (const ja of [false, true]) {
    const source = example(ja)
      .replace("---\n\n# SCR-", "first violation: Metadata value\n---\n\n# SCR-")
      .replace("## Elements\n", "## Elements\n\n### E-Input Input\n\n- label: Input\n")
      .replace("  - path: /observatory/sessions/plan\n", [
        "  - path: /observatory/sessions/plan",
        "  - check: E-Input.value",
        "  - params:",
        "    - check: explicit",
        "    - includes violation: explicit",
        "- check: E-Input.value",
        ""
      ].join("\n"))
      .replace("  - response: A-Plan.P2.response\n", [
        "  - response: A-Plan.P2.response",
        "  - check: checksum received",
        "  - passed: validation token supplied",
        "  - violation: status text",
        ""
      ].join("\n"))
      .replace("- request:\n  - method: POST\n  - path: /observatory/sessions/reserve\n", [
        "- server:",
        "  - DomeSchedule.reserve()",
        "  - check: checksum sent",
        "- result:",
        "  - first violation: high wind",
        "  - includes violation: locked cover",
        ""
      ].join("\n"));
    const handoff = handoffDocument(source);
    const lines = source.split("\n");
    function assertLabel(input: string | RegExp, label: string) {
      const line = lines.findIndex(text => typeof input === "string" ? text === input : input.test(text)) + 1;
      assert.ok(line, String(input));
      assert.ok(handoff.includes(`<span id="d1-l${line}">${label}</span>`), `L${line}: ${label}`);
    }

    assertLabel("- check: E-Input.value", "check");
    assertLabel("  - check: E-Input.value", ja ? "要求 / check" : "Request / check");
    assertLabel("    - check: explicit", ja ? "引数 / check" : "Parameters / check");
    assertLabel("    - includes violation: explicit", ja ? "引数 / includes violation" : "Parameters / includes violation");
    assertLabel("  - check: checksum received", ja ? "受信 / check" : "Receive / check");
    assertLabel("  - passed: validation token supplied", ja ? "受信 / passed" : "Receive / passed");
    assertLabel("  - violation: status text", ja ? "受信 / violation" : "Receive / violation");
    assertLabel("  - check: checksum sent", ja ? "サーバー処理 / check" : "Server call / check");
    assertLabel("  - first violation: high wind", ja ? "結果 / first violation" : "Result / first violation");
    assertLabel("  - includes violation: locked cover", ja ? "結果 / includes violation" : "Result / includes violation");

    const ruleCheck = ja ? "業務ルールの判定" : "Rule check";
    assertLabel("- check: R-DomeReadiness", ruleCheck);
    assertLabel("  - check: R-DomeReadiness", ruleCheck);
    assertLabel(/^  - when:/u, ruleCheck + (ja ? " / 判定する時点" : " / Check timing"));
    assertLabel(/^  - passed: (?!validation token)/u, ruleCheck + (ja ? " / 通過時" : " / If passed"));
    assertLabel(/^  - violation: (?!status text)/u, ruleCheck + (ja ? " / 違反時" : " / If violated"));
    assertLabel("  - includes violation: R-DomeReadiness", ja ? "違反を含み得る" : "Includes violation");

    const metadataLine = lines.indexOf("first violation: Metadata value") + 1;
    const ruleOrderLine = lines.indexOf("- first violation:") + 1;
    assert.ok(handoff.includes(`<span id="d1-l${metadataLine}"></span>first violation</td>`));
    assert.ok(handoff.includes(`<span id="d1-l${ruleOrderLine}"></span>${ja ? "判定順" : "first violation"}</td>`));
  }
});

test("changing only the parent order moves the cover candidate in all rendered references", () => {
  const source = example(false).replace("  - R-Wind\n  - R-Twilight\n  - R-Cover", "  - R-Cover\n  - R-Wind\n  - R-Twilight");
  for (const html of documents(source)) {
    const [parent, , , cover] = traceSections(html);
    assert.match(parent, /R7[\s\S]*R5[\s\S]*R6/);
    assert.match(cover, /Candidate 1 in/);
    assert.equal(tableRows(cover).length, 5);
    assert.equal([...cover.matchAll(/R4[^<]*<\/a> · 1/g)].length, 5);
  }
});

test("the order table preserves effective message values without filling from the parent", () => {
  const source = example(false)
    .replace("- effect: Use", "- message: PARENT\n- effect: Use")
    .replace("- message: GUST", "")
    .replace("- message: GLOW", "- message: SINGLE\n- messages:")
    .replace("- message: COVER", "- message: SHADOWED\n- messages:\n  - X\n  - Y\n  - X");
  for (const html of documents(source)) {
    const order = traceSections(html)[0].split('<div class="business-rule-references">')[0];
    const [missing, single, many] = tableRows(order);
    assert.match(missing, /None defined/);
    assert.match(single, /SINGLE/);
    assert.match(many, /<li>X<\/li><li>Y<\/li><li>X<\/li>/);
    assert.doesNotMatch(order, /PARENT|SHADOWED/);
  }
});
