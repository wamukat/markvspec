import assert from "node:assert/strict";
import test from "node:test";
import {
  buildBusinessRuleTrace,
  buildReaderModel,
  businessRuleForCheck,
  businessRuleMessages,
  composeMarkVSpecTemplate,
  parseMarkVSpec,
  resolveDisplayMessageReference
} from "../src/index.js";
import { parseReaderDocument } from "../src/parser.js";

const source = `---
id: SCR-TRACE
type: screen
title: Trace
---

# SCR-TRACE Trace

## States

- idle*

## Elements

### E-Send Button

- label: Send
- action: A-Send

## Actions

### A3:A-Send Send the request

#### From
- idle

#### P1: Process Request observing plan

- request:
  - method: GET
  - path: /observatory/sessions/plan
- check: R-DomeReadiness
  - when: 新しいセンサーの測定値を受け取った後
  - passed: 観測計画を表示する
  - violation: 最初の観測条件違反を応答に含める
- case: sent
  - continue

#### P2: Process Request reservation

- when: idle
- request:
  - method: POST
  - path: /observatory/sessions/reserve
  - params:
    - check: fixed
- case: live
  - check: R-DomeReadiness
    - passed: 予約を記録する
    - violation: 最初の観測条件違反を返す
  - continue
- case: paused
  - description: 観測休止中はセンサーを読み取る前に PAUSE を返す
  - continue

### A5:A-Receive Receive the result

#### From
- idle

#### P1: Process Observing plan result

- receive:
  - response: A-Send.P1.response
- case: failure
  - includes violation: R-DomeReadiness
  - description: センサーの測定値を取得できない場合（SIGNAL）もここで扱う
  - stop
- case: no-detail
  - includes violation: R-DomeReadiness
  - stop

#### P2: Process Reservation result

- receive:
  - response: A-Send.P2.response
- case: failure
  - includes violation: R-DomeReadiness
  - description: センサーの測定値を取得できない場合（SIGNAL）や観測休止中の場合（PAUSE）もここで扱う
  - stop

## Business Rules

### R4:R-DomeReadiness Dome readiness

- first violation:
  - R-Wind
  - R-Twilight
  - R-Cover
- message: Parent

### R5:R-Wind High wind

- when: 直近1分間の最大瞬間風速が毎秒12メートル以上

### R6:R-Twilight Sky too bright

- when: 観測開始時に太陽の高度がマイナス8度より高い
- message: One
- messages:

### R7:R-Cover Protective cover locked

- when: センサーが保護カバーのロックを引き続き検知している
- message: Ignored
- messages:
  - X
  - Y
  - X
`;

function lineOf(text: string, fragment: string, from = 0): number {
  const offset = text.indexOf(fragment, from);
  assert(offset >= 0, fragment);
  return text.slice(0, offset).split("\n").length;
}

test("traces ordered candidates and cross-action receiving branches in both readers", () => {
  for (const parse of [parseMarkVSpec, parseReaderDocument]) {
    const spec = parse(source);
    assert.deepEqual(spec.diagnostics, []);
    const [readiness, wind, twilight, cover] = spec.rules;
    const trace = buildBusinessRuleTrace(spec);
    assert.deepEqual(trace.get(readiness)?.firstViolation, [
      { rule: wind, ordinal: 1, reference: { id: wind.id, line: lineOf(source, "  - R-Wind") } },
      { rule: twilight, ordinal: 2, reference: { id: twilight.id, line: lineOf(source, "  - R-Twilight") } },
      { rule: cover, ordinal: 3, reference: { id: cover.id, line: lineOf(source, "  - R-Cover") } }
    ]);
    const applications = trace.get(cover)?.applications ?? [];
    assert.deepEqual(applications.map(application => [
      application.action.name,
      application.step.marker,
      application.step.name,
      application.outcome?.result,
      application.check.when,
      application.check.passed,
      application.check.violation,
      application.candidate?.ordinal
    ]), [
      ["Send the request", "P1", "Request observing plan", undefined, "新しいセンサーの測定値を受け取った後", "観測計画を表示する", "最初の観測条件違反を応答に含める", 3],
      ["Send the request", "P2", "Request reservation", "live", undefined, "予約を記録する", "最初の観測条件違反を返す", 3]
    ]);
    assert.deepEqual(applications.map(application => application.branches.map(branch => [
      branch.action.id, branch.step.marker, branch.outcome.result, branch.outcome.description
    ])), [
      [["A-Receive", "P1", "failure", "センサーの測定値を取得できない場合（SIGNAL）もここで扱う"], ["A-Receive", "P1", "no-detail", undefined]],
      [["A-Receive", "P2", "failure", "センサーの測定値を取得できない場合（SIGNAL）や観測休止中の場合（PAUSE）もここで扱う"]]
    ]);
    assert.equal(applications[0].check.line, lineOf(source, "- check: R-DomeReadiness"));
    assert.equal(applications[0].branches[0].reference.line, lineOf(source, "- includes violation: R-DomeReadiness"));
    assert.deepEqual(spec.actions[0].processSteps[1].when, ["idle"]);
    assert(spec.actions[0].processSteps[1].details.some(detail => detail.key === "request.params.check"));
    assert.deepEqual(spec.actions[0].processSteps[1].outcomes.map(outcome => outcome.flow), ["continue", "continue"]);
    assert.deepEqual([wind, twilight, cover, readiness].map(businessRuleMessages), [[], ["One"], ["X", "Y", "X"], ["Parent"]]);
    assert.deepEqual(resolveDisplayMessageReference("R-DomeReadiness.messages", spec)?.textSummary, ["Parent"]);

    const reordered = parse(source.replace("  - R-Wind\n  - R-Twilight\n  - R-Cover", "  - R-Cover\n  - R-Wind\n  - R-Twilight"));
    const moved = buildBusinessRuleTrace(reordered).get(reordered.rules[3]);
    assert.deepEqual(moved?.applications.map(application => [application.candidate?.ordinal, application.branches.length]), [[1, 2], [1, 1]]);
  }

  const read = buildReaderModel({ entry: "trace.vspec.md", sources: new Map([["trace.vspec.md", source]]) });
  assert(read.ok, JSON.stringify(read.diagnostics));
  const definition = read.model.documents.get("trace.vspec.md")?.definition;
  assert(definition);
  const trace = buildBusinessRuleTrace(definition).get(definition.rules[3]);
  assert(trace);
  const occurrences = [
    trace.candidateOf[0].reference, trace.applications[0].check, trace.applications[0].branches[0].reference
  ];
  for (const occurrence of occurrences) {
    assert.equal(read.model.origin(occurrence)?.occurrence.line, occurrence.line);
    assert(read.model.records("trace.vspec.md", occurrence.line).includes(occurrence));
  }
});

test("locates invalid first-violation entries and missing rule IDs", () => {
  const invalid = source.replace("  - R-Wind\n  - R-Twilight\n  - R-Cover", `  - R-Undefined
  - R-Wind
  - R-Wind
  - R-DomeReadiness
  - R-Cover`)
    .replace("- when: 観測開始時に太陽の高度がマイナス8度より高い", "- first violation:")
    .replace("- when: センサーが保護カバーのロックを引き続き検知している", "- first violation:\n  - R-Wind")
    .replace("- check: R-DomeReadiness", "- check: R-MissingCheck")
    .replace("- includes violation: R-DomeReadiness", "- includes violation: R-MissingIncluded");

  for (const parse of [parseMarkVSpec, parseReaderDocument]) {
    const diagnostics = parse(invalid).diagnostics;
    const duplicate = invalid.lastIndexOf("  - R-Wind", invalid.indexOf("  - R-DomeReadiness"));
    const empty = invalid.indexOf("### R6:R-Twilight");
    for (const [code, line] of [
      ["missingFirstViolation", lineOf(invalid, "  - R-Undefined")],
      ["duplicateFirstViolation", lineOf(invalid, "  - R-Wind", duplicate)],
      ["selfFirstViolation", lineOf(invalid, "  - R-DomeReadiness")],
      ["nestedFirstViolation", lineOf(invalid, "  - R-Cover")],
      ["emptyFirstViolation", lineOf(invalid, "- first violation:", empty)],
      ["missingCheckRule", lineOf(invalid, "- check: R-MissingCheck")],
      ["missingIncludedRule", lineOf(invalid, "- includes violation: R-MissingIncluded")]
    ]) assert(diagnostics.some(d => d.code === "ruleCheck." + code && d.line === line && d.severity === "error"), String(code));
  }
});

test("warns without linking when exact source checks are missing or ambiguous", () => {
  const ambiguous = source.replace("- check: R-DomeReadiness\n  - when", "- check: R-DomeReadiness\n- check: R-DomeReadiness\n  - when");
  const wrongId = source.replace("- includes violation: R-DomeReadiness", "- includes violation: R-Cover");
  const noSource = source.replace("A-Send.P1.response", "A-Send.P9.response");
  const multipleSources = source.replace("  - response: A-Send.P1.response",
    "  - response: A-Send.P1.response\n  - response: A-Send.P2.response");
  const nonResponseSource = source.replace("- response: A-Send.P2.response", "- value: A-Send.P2.response");
  for (const [text, code, severity, branchCount] of [
    [ambiguous, "ambiguousIncludedCheck", "warning", 1],
    [wrongId, "missingIncludedCheck", "warning", 2],
    [noSource, "missingIncludedCheck", "warning", 1],
    [multipleSources, "ambiguousIncludedCheck", "warning", 1],
    [nonResponseSource, "includesWithoutReceive", "error", 2]
  ] as const) {
    const spec = parseMarkVSpec(text);
    assert(spec.diagnostics.some(d => d.code === "ruleCheck." + code && d.severity === severity && d.line &&
      text.split("\n")[d.line - 1].includes("- includes violation:")), code);
    const cover = buildBusinessRuleTrace(spec).get(spec.rules[3]);
    assert.equal(cover?.applications.flatMap(application => application.branches).length, branchCount, code);
  }
});

test("counts exact checks across distinct valid sending steps in both readers", () => {
  const firstResponse = "  - response: A-Send.P1.response";
  const references = source.replace(firstResponse, firstResponse + "\n  - response: A-Send.P2.response");
  const firstOnly = references.replace("  - check: R-DomeReadiness", "  - check: R-Wind");
  const secondOnly = references.replace("- check: R-DomeReadiness", "- check: R-Wind");
  const neither = firstOnly.replace("- check: R-DomeReadiness", "- check: R-Wind");
  const repeatedReference = firstOnly.replace(firstResponse, firstResponse + "\n" + firstResponse);

  for (const parse of [parseMarkVSpec, parseReaderDocument]) {
    for (const [text, linkedMarker, diagnostic] of [
      [firstOnly, "P1", undefined],
      [secondOnly, "P2", undefined],
      [neither, undefined, "missingIncludedCheck"],
      [references, undefined, "ambiguousIncludedCheck"],
      [repeatedReference, "P1", undefined]
    ] as const) {
      const spec = parse(text);
      const receiveStart = text.indexOf("#### P1: Process Observing plan result");
      const firstLine = lineOf(text, "  - includes violation:", receiveStart);
      const secondLine = lineOf(text, "  - includes violation:", text.indexOf("- case: no-detail"));
      const warnings = spec.diagnostics.filter(item => item.line === firstLine || item.line === secondLine);
      assert.deepEqual(warnings.map(item => [item.code, item.severity, item.line]), diagnostic
        ? [firstLine, secondLine].map(line => ["ruleCheck." + diagnostic, "warning", line])
        : []);
      const trace = buildBusinessRuleTrace(spec);
      for (const rule of [spec.rules[0], spec.rules[3]]) {
        const confirmBranches = trace.get(rule)?.applications.flatMap(application => application.branches
          .filter(branch => branch.step.marker === "P1")
          .map(branch => [application.action.id, application.step.marker, branch.outcome.result, branch.reference.line]));
        assert.deepEqual(confirmBranches, linkedMarker
          ? [["A-Send", linkedMarker, "failure", firstLine], ["A-Send", linkedMarker, "no-detail", secondLine]]
          : []);
      }
    }
  }
});

test("leaves receiving branches unresolved for invalid or duplicate source definitions", () => {
  const response = "  - response: A-Send.P1.response";
  const missingSource = source.replace(response, response + "\n  - response: A-Send.P9.response");
  const wrongOutput = source.replace(response, response + "\n  - response: A-Send.P2.result");
  const localOnly = source.replace(response, response + "\n  - response: A-Send.P2.response")
    .replace("- request:\n  - method: POST\n  - path: /observatory/sessions/reserve\n  - params:\n    - check: fixed\n", "");
  const duplicateProcess = source.replace("#### P2: Process Request reservation", "#### P1: Process Request reservation")
    .replace("- request:\n  - method: POST\n  - path: /observatory/sessions/reserve\n  - params:\n    - check: fixed\n", "");
  const duplicateAction = source.replace("### A5:A-Receive Receive the result",
    "### A-Send Duplicate without the marker\n\n#### P9: Process Local\n\n- case: done\n  - stop\n\n### A5:A-Receive Receive the result");
  const duplicateRule = source + "\n### R-DomeReadiness Duplicate rule\n\n- description: Another definition\n";

  for (const parse of [parseMarkVSpec, parseReaderDocument]) {
    for (const text of [missingSource, wrongOutput, localOnly, duplicateProcess, duplicateAction, duplicateRule]) {
      const spec = parse(text);
      const failureLine = lineOf(text, "  - includes violation:", text.indexOf("#### P1: Process Observing plan result"));
      const trace = buildBusinessRuleTrace(spec);
      for (const rule of spec.rules) {
        assert(!trace.get(rule)?.applications.some(application => application.branches
          .some(branch => branch.reference.line === failureLine)));
      }
      assert(spec.diagnostics.some(item => item.line === failureLine && item.severity === "warning" &&
        item.code === (text === duplicateRule ? "ruleCheck.missingIncludedCheck" : "ruleCheck.ambiguousIncludedCheck")));
    }
  }
});

test("retains local checks but traces receiving cases only to an outgoing process", () => {
  const httpRequest = "- request:\n  - method: POST\n  - path: /observatory/sessions/reserve\n  - params:\n    - check: fixed\n";
  const result = "- receive:\n  - response: A-Send.P1.response\n";
  const localOnly = source.replace(httpRequest, "");
  const receiveOnly = source.replace(httpRequest, result).replace("- case: live", "- case: live\n  - response: observing plan loaded");
  const serverCall = source.replace(httpRequest, "- server:\n  - ReservationService.run()\n");

  for (const parse of [parseMarkVSpec, parseReaderDocument]) {
    for (const [text, sending] of [[localOnly, false], [receiveOnly, false], [serverCall, true]] as const) {
      const spec = parse(text);
      const missingLine = lineOf(text, "  - includes violation: R-DomeReadiness", text.indexOf("#### P2: Process Reservation result"));
      assert.deepEqual(spec.diagnostics.map(diagnostic => [diagnostic.severity, diagnostic.code, diagnostic.line]), sending
        ? []
        : [["warning", "ruleCheck.missingIncludedCheck", missingLine]]);
      const trace = buildBusinessRuleTrace(spec);
      for (const rule of [spec.rules[0], spec.rules[3]]) {
        assert.deepEqual(trace.get(rule)?.applications.map(application => [
          application.action.id, application.step.marker, application.outcome?.result,
          application.branches.map(branch => [branch.action.id, branch.step.marker, branch.outcome.result])
        ]), [
          ["A-Send", "P1", undefined, [["A-Receive", "P1", "failure"], ["A-Receive", "P1", "no-detail"]]],
          ["A-Send", "P2", "live", sending ? [["A-Receive", "P2", "failure"]] : []]
        ]);
      }
    }
  }
});

test("composing a template does not satisfy a missing local first-violation rule or check", () => {
  const childDefinition = source.slice(source.indexOf("### R7:R-Cover"));
  const template = parseMarkVSpec(`---
id: TPL-TRACE
type: template
title: Trace template
---

# TPL-TRACE Trace template

## Business Rules

` + childDefinition);
  const screen = parseMarkVSpec(
    source.slice(0, -childDefinition.length).replace("- check: R-DomeReadiness", "- check: R-Cover")
  );
  const composed = composeMarkVSpecTemplate(template, screen);
  const trace = buildBusinessRuleTrace(composed);
  const [cover, readiness] = composed.rules;
  assert.deepEqual(trace.get(cover)?.candidateOf, []);
  assert.deepEqual(trace.get(cover)?.applications, []);
  assert.equal(trace.get(readiness)?.firstViolation[2].rule, undefined);
  assert.equal(businessRuleForCheck(composed, composed.actions[0], cover.id), undefined);
  assert.equal(businessRuleForCheck(composed, composed.actions[0], readiness.id), readiness);
  assert(composed.diagnostics.some(d => d.code === "ruleCheck.missingFirstViolation"));
  assert(composed.diagnostics.some(d => d.code === "ruleCheck.missingCheckRule"));
});
