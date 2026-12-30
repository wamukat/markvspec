import assert from "node:assert/strict";
import test from "node:test";
import { businessRuleMessages, evaluateScreen } from "../src/index.js";
import { parseMarkVSpec, parseReaderDocument } from "../src/parser.js";
import { computeMarkVSpecRenderInvalidation } from "../src/render-invalidation.js";
import { lineNumber } from "./test-helpers.js";

const source = `---
id: SCR-CHECKS
type: screen
title: Checks
---

# SCR-CHECKS Checks

## States

- ready*

## Elements

### E-Quantity Input

- label: Quantity

## Actions

### A-Send Send

#### From

- ready

#### P1: Process Request

- when: ready
- request:
  - method: GET
  - path: /items
  - params:
    - check: E-Quantity.value
- check: R-順序
  - when: 最新の情報を確認した後
  - passed: 要求を送信する。
  - violation: 要求を送信しない。
- case: sent
  - continue

#### P2: Process Submit

- request:
  - method: POST
  - path: /items
- case: first
  - check: R-順序
  - continue
- case: replay
  - continue

#### P3: Process Receive

- receive:
  - response: A-Send.P2.response
- case: rejected
  - includes violation: R-順序
  - stop

## Screen Data

- quantity: integer
  - source: Test fixture
  - scope: Screen

## Business Rules

### R4:R-順序 Check in order

- description: Keep the rule IDs in source order.
- first violation:
  - R-残高
  - R-在庫

### R5:R-残高 Balance

- message: BALANCE

### R7:R-在庫 Stock

- message: STOCK
`;

test("normal and reader parsing retain the location and hierarchy of rule checks", () => {
  for (const parse of [parseMarkVSpec, parseReaderDocument]) {
    const parsed = parse(source);
    const [request, submit, receive] = parsed.actions[0].processSteps;
    const [ordered] = parsed.rules;
    assert.deepEqual(ordered.firstViolation, [
      { id: "R-残高", line: lineNumber(source, "- R-残高") },
      { id: "R-在庫", line: lineNumber(source, "- R-在庫") }
    ]);
    assert.deepEqual(ordered.propertyLocations["first violation"], [{ line: lineNumber(source, "- first violation:") }]);
    assert.deepEqual(request.checks, [{
      id: "R-順序", line: lineNumber(source, "- check: R-順序"),
      when: "最新の情報を確認した後", passed: "要求を送信する。", violation: "要求を送信しない。",
      detailLocations: {
        when: { line: lineNumber(source, "- when: 最新の情報を確認した後") },
        passed: { line: lineNumber(source, "- passed: 要求を送信する。") },
        violation: { line: lineNumber(source, "- violation: 要求を送信しない。") }
      }
    }]);
    assert.deepEqual(request.when, ["ready"]);
    assert.equal(request.details.find(item => item.key === "request.params.check")?.value, "E-Quantity.value");
    assert.equal(request.outcomes[0].flow, "continue");
    assert.deepEqual(submit.outcomes[0].checks, [{ id: "R-順序", line: lineNumber(source, "- check: R-順序", 2) }]);
    assert.equal(submit.outcomes[1].checks, undefined);
    assert.equal(submit.checks, undefined);
    assert.deepEqual(receive.outcomes[0].includesViolations, [{ id: "R-順序", line: lineNumber(source, "- includes violation: R-順序") }]);
    assert.equal(receive.outcomes[0].flow, "stop");
    assert.ok(!parsed.diagnostics.some(diagnostic => diagnostic.code?.endsWith(".syntax")));
  }
});

test("preserves implicit check parameters and explicit request.params in both readers", () => {
  const explicitParameter = "  - params:\n    - check: E-Quantity.value";
  for (const [parameter, key, value] of [
    [explicitParameter, "request.params.check", "E-Quantity.value"],
    ["- check: E-Quantity.value", "check", "E-Quantity.value"],
    ["- check: ${model.quantity}", "check", "${model.quantity}"]
  ]) {
    const spec = source.replace(explicitParameter, parameter);
    for (const parse of [parseMarkVSpec, parseReaderDocument]) {
      const parsed = parse(spec);
      const request = parsed.actions[0].processSteps[0];
      assert.deepEqual(parsed.diagnostics, []);
      assert.deepEqual(request.details.find(detail => detail.key === key), {
        key, value, location: { line: lineNumber(spec, `- check: ${value}`) }
      });
      assert.deepEqual(request.checks?.map(check => check.id), ["R-順序"]);
      assert.equal(evaluateScreen(parsed).status, "ready");
    }
  }
});

test("preserves check fields starting with a rule ID under process detail containers in both readers", () => {
  const request = "- request:\n  - method: GET\n  - path: /items\n  - params:\n    - check: E-Quantity.value";
  for (const [block, fieldKey, collection] of [
    [request, "request.check", "details"],
    ["- server:\n  - ItemQuery.read()", "server.check", "details"],
    ["- sync:", "sync.check", "details"],
    ["- receive:\n  - input: E-Quantity.value", "check", "receives"],
    ["- result:", "check", "results"]
  ] as const) {
    const value = "R-順序（判定済み）の結果を記録した。";
    const item = `  - check: ${value}`;
    const detailBlock = block === request ? `- request:\n  - method: GET\n  - path: /items\n${item}` : `${block}\n${item}`;
    const spec = source.replace(request, detailBlock);
    for (const parse of [parseMarkVSpec, parseReaderDocument]) {
      const parsed = parse(spec);
      const step = parsed.actions[0].processSteps[0];
      assert.deepEqual(parsed.diagnostics, []);
      assert.deepEqual(step[collection].find(detail => detail.key === fieldKey), {
        key: fieldKey, value, location: { line: lineNumber(spec, item) }
      });
      assert.deepEqual(step.checks?.map(check => check.id), ["R-順序"]);
    }
  }
});

test("preserves rule-like prose in result bullets and other free-form process details", () => {
  const spec = source.replace("- case: sent", `- result:
  - first violation: sold out
  - includes violation: missing stock
  - check: checksum status
- case: sent`).replace("  - response: A-Send.P2.response", `  - response: A-Send.P2.response
  - first violation: sold out
  - includes violation: missing stock`);
  const resultDetails = [
    ["first violation", "sold out"],
    ["includes violation", "missing stock"],
    ["check", "checksum status"]
  ];
  for (const parse of [parseMarkVSpec, parseReaderDocument]) {
    const parsed = parse(spec);
    const [request, , receive] = parsed.actions[0].processSteps;
    assert.deepEqual(parsed.diagnostics, []);
    assert.deepEqual(request.results, resultDetails.map(([key, value]) => ({
      key, value, location: { line: lineNumber(spec, `- ${key}: ${value}`) }
    })));
    assert.deepEqual(receive.receives.slice(1), resultDetails.slice(0, 2).map(([key, value]) => ({
      key, value, location: { line: lineNumber(spec, `- ${key}: ${value}`, 2) }
    })));
    assert.equal(evaluateScreen(parsed).status, "ready");
  }
});

test("preserves result prose starting with a rule ID in both readers", () => {
  const results = [
    ["first violation", "R-Parent was recorded in the audit log."],
    ["check", "R-順序 の判定結果を記録した。"],
    ["includes violation", "R-在庫（在庫なし）を記録した。"]
  ];
  const bullets = results.map(([key, value]) => `  - ${key}: ${value}`);
  const spec = source.replace("- case: sent", ["- result:", ...bullets, "- case: sent"].join("\n"));

  for (const parse of [parseMarkVSpec, parseReaderDocument]) {
    const parsed = parse(spec);
    const step = parsed.actions[0].processSteps[0];
    assert.deepEqual(step.results, results.map(([key, value], index) => ({
      key, value, location: { line: lineNumber(spec, bullets[index]) }
    })), parse.name);
    assert.deepEqual(parsed.diagnostics, [], parse.name);
    assert.deepEqual(step.checks?.map(check => check.id), ["R-順序"], parse.name);
  }
});

test("diagnoses misplaced rule declarations while keeping later process details in both readers", () => {
  const value = "R-順序 を記録した。";
  const explanation = `  - first violation: ${value}`;
  for (const [block, initialDetail, collection, prefix] of [
    ["receive", "  - response: A-Send.P2.response\n", "receives", ""],
    ["result", "", "results", ""],
    ["server", "  - ItemQuery.read()\n", "details", "server."]
  ] as const) {
    for (const key of ["check", "first violation", "includes violation"]) {
      const declaration = `  - ${key}: R-順序`;
      const spec = source.replace(
        "- receive:\n  - response: A-Send.P2.response\n",
        `- ${block}:\n${initialDetail}${declaration}\n${explanation}\n`
      );
      for (const parse of [parseMarkVSpec, parseReaderDocument]) {
        const parsed = parse(spec);
        const diagnostics = parsed.diagnostics.filter(diagnostic => diagnostic.code === "ruleCheck.syntax");
        assert.deepEqual(diagnostics.map(diagnostic => [diagnostic.severity, diagnostic.line]), [
          ["error", lineNumber(spec, declaration, key === "check" ? 3 : 1)]
        ]);
        const step = parsed.actions[0].processSteps[2];
        assert(!step[collection].some(item => item.key === prefix + key && item.value === "R-順序"));
        assert.deepEqual(step[collection].find(item => item.key === prefix + "first violation"), {
          key: prefix + "first violation", value, location: { line: lineNumber(spec, explanation) }
        });
      }
    }
  }
});

test("diagnoses an ordered list misplaced in process details without consuming sibling details", () => {
  for (const [container, collection, key] of [
    ["- result:", "results", "first violation"],
    ["- receive:\n  - response: A-Send.P2.response", "receives", "first violation"],
    ["- server:\n  - ItemQuery.read()", "details", "server.first violation"],
    ["- request:\n  - method: GET\n  - path: /items", "details", "request.first violation"]
  ] as const) {
    const declaration = "  - first violation:";
    const sibling = "  - first violation: R-在庫 を記録した。";
    const mixedList = [declaration, "    - R-残高 was recorded.", "    - R-在庫", "    - Additional context"];
    const detailBlock = [container, ...mixedList, sibling].join("\n");
    const spec = source.replace("- receive:\n  - response: A-Send.P2.response", detailBlock);

    for (const parse of [parseMarkVSpec, parseReaderDocument]) {
      const parsed = parse(spec);
      const step = parsed.actions[0].processSteps[2];
      assert.deepEqual(parsed.diagnostics.filter(diagnostic => diagnostic.code === "ruleCheck.syntax"), [{
        severity: "error", code: "ruleCheck.syntax", message: "Place first violation: directly under a Business Rule.",
        line: lineNumber(spec, declaration)
      }]);
      assert.deepEqual(step[collection].at(-1), {
        key, value: "R-在庫 を記録した。", location: { line: lineNumber(spec, sibling) }
      });
      assert.ok(!step[collection].some(detail => ["", "R-残高 was recorded.", "R-在庫", "Additional context"].includes(detail.value)));
      assert.equal(step.outcomes[0].flow, "stop");
    }
  }
});

test("preserves empty result fields and nested prose that mentions rule IDs", () => {
  const spec = source.replace("- case: sent", `- result:
  - first violation:
  - first violation:
    - The first violation was recorded in the audit log.
    - R-在庫 was recorded.
  - first violation: R-順序 の結果を記録した。
    - Additional context
- case: sent`);

  for (const parse of [parseMarkVSpec, parseReaderDocument]) {
    const parsed = parse(spec);
    assert.deepEqual(parsed.diagnostics, []);
    const step = parsed.actions[0].processSteps[0];
    assert.deepEqual(step.results.map(({ key, value }) => [key, value]), [
      ["first violation", ""],
      ["first violation", ""],
      ["result", "The first violation was recorded in the audit log."],
      ["result", "R-在庫 was recorded."],
      ["first violation", "R-順序 の結果を記録した。"],
      ["result", "Additional context"]
    ]);
  }
});

test("reports malformed rule checks at the declaration in both readers", () => {
  for (const [declaration, original] of [
    ["- check: R-順序.value", "- check: R-順序"],
    ["- check: missing ID", "- check: R-順序"],
    ["- check: E-Quantity.value", "  - check: R-順序"]
  ]) {
    const spec = source.replace(`${original}\n`, `${original.startsWith("  ") ? "  " : ""}${declaration}\n`);
    for (const parse of [parseMarkVSpec, parseReaderDocument]) {
      const diagnostics = parse(spec).diagnostics.filter(diagnostic => diagnostic.code === "ruleCheck.syntax");
      assert.deepEqual(diagnostics.map(diagnostic => [diagnostic.severity, diagnostic.line]), [
        ["error", lineNumber(spec, declaration, declaration.endsWith("E-Quantity.value") ? 2 : 1)]
      ]);
    }
  }
});

test("keeps first-violation text inside Business Rule messages in both readers", () => {
  const spec = source.replace("- message: STOCK", "- messages:\n  - First violation: sold out\n  - Try another item");
  for (const parse of [parseMarkVSpec, parseReaderDocument]) {
    const parsed = parse(spec);
    const stock = parsed.rules.find(rule => rule.id === "R-在庫");
    assert(stock);
    assert.deepEqual(businessRuleMessages(stock), ["First violation: sold out", "Try another item"]);
    assert.equal(stock.firstViolation, undefined);
    assert.deepEqual(parsed.diagnostics, []);
    assert.equal(evaluateScreen(parsed).status, "ready");
  }
});

test("misplaced rule checks and malformed lists report the exact bullet and leave existing guards alone", () => {
  const malformed = source
    .replace("  - path: /items", "  - path: /items\n  - check: R-在庫")
    .replace("- when: ready", "- when: ready\n- includes violation: R-在庫")
    .replace("  - violation: 要求を送信しない。", "  - violation: 要求を送信しない。\n  - case: rejected")
    .replace("  - includes violation: R-順序", "  - includes violation: R-順序\n    - description: not a branch description")
    .replace("  - R-残高", "  - R-残高\n    - R-在庫")
    .replace("  - R-在庫\n\n###", "  - wrong-id\n\n###");

  for (const parse of [parseMarkVSpec, parseReaderDocument]) {
    const parsed = parse(malformed);
    const diagnostics = parsed.diagnostics.filter(diagnostic =>
      diagnostic.code === "ruleCheck.syntax" || diagnostic.code === "firstViolation.syntax");
    assert.deepEqual(diagnostics.map(diagnostic => diagnostic.line), [
      lineNumber(malformed, "- includes violation: R-在庫"),
      lineNumber(malformed, "- check: R-在庫"),
      lineNumber(malformed, "- case: rejected"),
      lineNumber(malformed, "- description: not a branch description"),
      lineNumber(malformed, "- R-在庫"),
      lineNumber(malformed, "- wrong-id")
    ]);
    assert.ok(diagnostics.every(diagnostic => diagnostic.severity === "error"));
    const request = parsed.actions[0].processSteps[0];
    assert.deepEqual(request.when, ["ready"]);
    assert.deepEqual(request.outcomes.map(outcome => outcome.result), ["sent"]);
    assert.deepEqual(request.checks?.map(check => check.id), ["R-順序"]);
    assert.equal(parsed.actions[0].processSteps[2].outcomes[0].description, undefined);
    assert.deepEqual(parsed.rules[0].firstViolation?.map(reference => reference.id), ["R-残高"]);
  }
});

test("rule trace source links refresh when earlier edits move their targets", () => {
  const spec = source.replace("## Actions", "### E-Title Text\n\n- value: Title\n\n## Actions");
  for (const edited of [
    spec.replace("- value: Title", "- value: Title\n- help: More"),
    spec.replace("## Actions", "\n## Actions"),
    spec.replace("- check: R-順序", "\n- check: R-順序"),
    spec.replace("## Business Rules", "\n## Business Rules")
  ]) {
    assert.equal(computeMarkVSpecRenderInvalidation(spec, edited).requiresFullRender, true);
  }
  assert.equal(computeMarkVSpecRenderInvalidation(spec, spec).requiresFullRender, false);
});
