import assert from "node:assert/strict";
import test from "node:test";
import { buildMarkVSpecProcessStepReadModel } from "../src/action-process-read-model.js";
import { buildReaderModel } from "../src/reader-model.js";
import { parseMarkVSpec, parseReaderDocument } from "../src/parser.js";
import { lineNumber } from "./test-helpers.js";

const declaration = "  - supersede requests in: L-一覧";
const source = `---
id: SCR-LIST
type: screen
title: List
---

# SCR-LIST List

## States

- ready*

## Layout: desktop

### L-一覧 List

- stack

#### Items

- E-Next
- E-Reload

## Layout: mobile

### L-一覧 List

- stack

#### Items

- E-Next
- E-Reload

## Elements

### E-Next Button

- label: Next page
- action: A-Next

### E-Reload Button

- label: Reload
- action: A-Reload

## Actions

### A-Next Next page

#### From

- ready

#### P1: Process Send

- when: ready
- request:
  - method: GET
  - path: /items
  - params:
    - page: 2
    - supersede requests in: literal-http-value
${declaration}
- case: sent
  - continue

### A-Reload Reload

#### From

- ready

#### P1: Process Send

- request:
  - method: GET
  - path: /items

### A-Receive Receive

#### P1: Process Classify

- receive:
  - response: A-Next.P1.response
  - response: A-Reload.P1.response
- case: success
  - response: 200 items
  - state: ready
`;

const parsers = [parseMarkVSpec, parseReaderDocument];

test("both parsers preserve the declaration line and keep guards, parameters and shared receive references independent", () => {
  for (const parse of parsers) {
    const result = parse(source);
    const location = { line: lineNumber(source, declaration) };
    const [next, reload, receive] = result.actions.map((action) => action.processSteps[0]);
    const request = buildMarkVSpecProcessStepReadModel(next);
    assert.deepEqual(next.supersedeRequestsIn, { layoutId: "L-一覧", location });
    assert.deepEqual(next.propertyLocations["supersede requests in"], [location]);
    assert.equal(next.details.some((detail) => detail.location.line === location.line), false);
    assert.deepEqual(next.when, ["ready"]);
    assert.deepEqual(next.skipWhen, []);
    assert.deepEqual(request.execution.params.map(({ key, value }) => [key, value]), [
      ["request.params.page", "2"],
      ["request.params.supersede requests in", "literal-http-value"]
    ]);
    assert.equal(next.outcomes[0].flow, "continue");
    assert.equal(Object.hasOwn(reload, "supersedeRequestsIn"), false);
    assert.deepEqual(receive.receives.map(({ value }) => value), ["A-Next.P1.response", "A-Reload.P1.response"]);
    assert.deepEqual(result.diagnostics.filter((diagnostic) => diagnostic.severity === "error"), []);
  }
});

test("both parsers diagnose invalid values, missing Layouts and duplicates at the source line", () => {
  for (const parse of parsers) {
    for (const [value, code] of [
      ["", "supersedeLayoutId"],
      ["E-Next", "supersedeLayoutId"],
      ["P-Panel", "supersedeLayoutId"],
      ["L-一覧 L-Other", "supersedeLayoutId"],
      ["L-一覧, L-Other", "supersedeLayoutId"],
      ["L-Missing", "supersedeMissingLayout"]
    ]) {
      const line = `  - supersede requests in: ${value}`.trimEnd();
      const input = source.replace(declaration, line);
      const actual = parse(input).diagnostics.filter((diagnostic) => diagnostic.code?.startsWith("action.request."));
      assert.deepEqual(actual.map(({ severity, code, line }) => [severity, code, line]), [
        ["error", `action.request.${code}`, lineNumber(input, line)]
      ]);
    }
    const input = source.replace(declaration, `${declaration}\n${declaration}`);
    const result = parse(input);
    const actual = result.diagnostics.filter((diagnostic) => diagnostic.code === "action.request.supersedeDuplicate");
    assert.deepEqual(actual.map(({ severity, line }) => [severity, line]), [
      ["error", lineNumber(input, declaration, 2)]
    ]);
    assert.equal(result.actions[0].processSteps[0].supersedeRequestsIn?.location.line, lineNumber(input, declaration));
  }
});

test("both parsers reject a misplaced declaration at any nesting depth in an action", () => {
  const misplaced = "- supersede requests in: L-一覧";
  for (const parse of parsers) {
    for (const change of [
      (input: string) => input.replace("## Actions", `## Actions\n\n${misplaced}`),
      (input: string) => input.replace("- when: ready", `- when: ready\n- params:\n  ${misplaced}`),
      (input: string) => input.replace("- receive:", `- receive:\n  - params:\n    ${misplaced}`),
      (input: string) => input.replace("- when: ready", `- when: ready\n${misplaced}`),
      (input: string) => input.replace("- case: sent", `- case: sent\n  ${misplaced}`),
      (input: string) => input.replace("  - path: /items", `  - path: /items\n    ${misplaced}`),
      (input: string) => input.replace("    - page: 2", `    - page: 2\n      ${misplaced}`),
      (input: string) => input.replace("- receive:", `- receive:\n  ${misplaced}`),
      (input: string) => input.replace("#### From", `${misplaced}\n\n#### From`),
      (input: string) => input.replace("- when: ready", `- when: ready\n- custom:\n  - request:\n    ${misplaced}`)
    ]) {
      const input = change(source.replace(`${declaration}\n`, ""));
      const result = parse(input);
      const actual = result.diagnostics.filter((diagnostic) => diagnostic.code?.startsWith("action.request."));
      assert.deepEqual(actual.map(({ severity, code, line }) => [severity, code, line]), [
        ["error", "action.request.supersedePlacement", lineNumber(input, misplaced)]
      ]);
      assert.ok(result.actions.every((action) => action.processSteps.every((step) => !step.supersedeRequestsIn)));
    }
  }
});

test("both parsers preserve a matching parameter name in server detail and route cases", () => {
  const input = source.replace("- case: sent\n  - continue", `- case: sent
  - params:
    - supersede requests in: case-value
  - continue
#### P2: Process Service
- server:
  - Service.load()
  - params:
    - supersede requests in: server-value
#### Otherwise
- params:
  - supersede requests in: otherwise-value
- state: ready`);
  for (const parse of parsers) {
    const result = parse(input);
    const action = result.actions[0];
    const [request, server] = action.processSteps;
    assert.equal(server.details.find(({ key }) => key === "server.params.supersede requests in")?.value, "server-value");
    assert.equal(request.outcomes[0].routeParams.find(({ name }) => name === "supersede requests in")?.source, "case-value");
    assert.equal(action.outcomes[0].routeParams.find(({ name }) => name === "supersede requests in")?.source, "otherwise-value");
    assert.equal(result.diagnostics.some((diagnostic) => diagnostic.code?.startsWith("action.request.")), false);
  }
});

test("both parsers retain matching text in Process notes and free-form results", () => {
  const resultLine = "  - supersede requests in: result-value";
  const note = "- supersede requests in: L-一覧";
  const input = source.replace(`${declaration}\n`, "")
    .replace("- case: sent", `- result:\n${resultLine}\n- case: sent`)
    .replace("  - continue\n\n### A-Reload", `  - continue\n\nThe preceding request is complete.\n\n${note}\n\n### A-Reload`);

  for (const parse of parsers) {
    const result = parse(input);
    const [step] = result.actions[0].processSteps;
    assert.deepEqual(result.diagnostics, []);
    assert.deepEqual(step.results, [{
      key: "supersede requests in",
      value: "result-value",
      location: { line: lineNumber(input, resultLine) }
    }]);
    assert.deepEqual(step.notes, ["The preceding request is complete.", "", note]);
    assert.equal(step.supersedeRequestsIn, undefined);
    assert.equal(step.propertyLocations["supersede requests in"], undefined);
    assert.equal(step.outcomes[0].flow, "continue");
  }
});

test("a Process with request supersession rejects separate request blocks at the additional header", () => {
  const base = source.replace(`\n${declaration}`, "");
  const entry = "list.vspec.md";
  for (const [first, second, separator] of [
    [true, false, ""], [false, true, ""], [true, true, ""], [true, true, "\n"]
  ] as const) {
    const input = base.replace("- case: sent", [
      ...(first ? [declaration] : []),
      `${separator}- request:`,
      "  - method: GET",
      "  - path: /other",
      ...(second ? [declaration] : []),
      "- case: sent"
    ].join("\n"));
    const location = lineNumber(input, "- request:", 2);
    for (const parse of parsers) {
      const result = parse(input);
      const actual = result.diagnostics.filter(({ code }) => code?.startsWith("action.request."));
      assert.deepEqual(actual.map(({ severity, code, line }) => [severity, code, line]), [
        ["error", "action.request.supersedeMultipleRequests", location]
      ]);
      assert.equal(result.actions[0].processSteps[0].supersedeRequestsIn, undefined);
    }
    const reader = buildReaderModel({ entry, sources: new Map([[entry, input]]) });
    assert.equal(reader.ok, false);
    assert.deepEqual(reader.diagnostics.filter(({ line }) => line === location).map(({ code }) => code), [
      "action.request.supersedeMultipleRequests"
    ]);
  }

  const split = source.replace("- case: sent\n  - continue", `#### P2: Process Send again
- request:
  - method: GET
  - path: /other
${declaration}
- case: sent
  - continue`);
  for (const parse of parsers) {
    const result = parse(split);
    assert.deepEqual(result.diagnostics, []);
    assert.deepEqual(result.actions[0].processSteps.map(step => step.supersedeRequestsIn?.layoutId), ["L-一覧", "L-一覧"]);
  }

  const legacy = base.replace("- case: sent", "- request:\n  - method: GET\n  - path: /other\n- case: sent");
  const legacyResult = parseMarkVSpec(legacy);
  assert.deepEqual(legacyResult.diagnostics, []);
  assert.deepEqual(legacyResult.actions[0].processSteps[0].details.filter(({ key }) => key === "request.path").map(({ value }) => value), ["/items", "/other"]);
  const reader = buildReaderModel({ entry, sources: new Map([[entry, legacy]]) });
  assert.ok(reader.diagnostics.some(({ code, line }) => code === "reader.multipleRequests" && line === lineNumber(legacy, "- request:", 2)));
});
