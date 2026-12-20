import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";
import { parseMarkVSpec } from "../src/parser.js";
import { readerActions } from "../src/reader-actions.js";
import { lineNumber } from "./test-helpers.js";

const example = (name: string) => readFileSync("../../examples/03-actions/" + name + ".vspec.md", "utf8");

test("reader retains parallel calls, direct effects and each independent receive source", () => {
  const source = example("parallel-initial-load");
  const [start, apply] = readerActions(parseMarkVSpec(source));
  assert.equal(start.events[0].event, "page.load");
  assert.equal(start.starts[0].definitions[0].preInitial, true);
  const [direct, first, second] = start.steps;
  assert.deepEqual(direct.direct.transitions.map(t => [t.from, t.to]), [["before-load", "initializing"]]);
  assert.equal(direct.direct.explicitDisplay, undefined);
  assert.equal(first.step.parallelGroup, "initial-load");
  assert.equal(second.step.parallelGroup, "initial-load");
  assert.deepEqual(apply.steps[0].receives.map(r => r.sources.map(s => s.location.line)), [
    [lineNumber(source, "#### P1: Process Call server service")],
    [lineNumber(source, "#### P2: Process Call server service")]
  ]);
  assert.deepEqual(apply.steps[0].branches.map(b => [b.outcome.response?.definition, b.outcome.flow]), [
    ["profile and points loaded", "stop"], ["one or more calls failed", "stop"]
  ]);
});

test("reader links display-only elements and message owners without a preview scenario (#2506)", () => {
  const source = example("display-effects").replace(/## Preview Scenarios[\s\S]*?## Field Validations/u, "## Field Validations");
  const [submit] = readerActions(parseMarkVSpec(source));
  const [invalid, duplicate, missing] = submit.steps[0].branches;
  assert.equal(invalid.explicitDisplay?.targets[0].id, "E-EmailInput");
  assert.equal(invalid.explicitDisplay?.messageOwners[0].id, "V-EmailRequired");
  assert.equal(duplicate.explicitDisplay?.messageOwners[0].id, "R-EmailMustBeUnique");
  assert.equal(missing.explicitDisplay?.targets[0].id, "L-MessageArea");
  const banner = missing.explicitDisplay!.elements[0];
  assert.equal(banner.location.line, lineNumber(source, "### 6:E-FormBanner Banner"));
  assert.equal(banner.type, "Banner");
  assert.equal(banner.properties.text, "Check the highlighted fields before submitting.");
  const changed = source.replace("element: E-FormBanner", "element: E-Unknown");
  const command = readerActions(parseMarkVSpec(changed))[0].steps[0].branches[2].explicitDisplay!;
  assert.equal(command.command.element, "E-Unknown");
  assert.deepEqual(command.elements, []);
});

const input = `---
id: SCR-LOOKUP
type: screen
title: Lookup
---

# SCR-LOOKUP Lookup

## States

- idle*
- active

## Elements

### E-One Button

- label: Go
- action: A-Read

### E-Two Button

- label: Go
- action: A-Read
- action event: change

## Actions

### A-Read Lookup

#### From
- idle
- active

#### P1: Process Lookup
- when: active
- request:
  - method: GET
  - path: /a
- case: sent
  - state: active

#### P2: Process Lookup
- request:
  - method: GET
  - path: /b
  - params:
    - z: E-One.value
    - a: E-Two.value
- case: sent
  - state: idle

#### Otherwise
- state: idle
`;

test("reader keeps shared origins, zero-argument requests and same-name outcomes separate", () => {
  const spec = parseMarkVSpec(input);
  const [action] = readerActions(spec);
  assert.deepEqual(action.bindings.map(b => [b.element.id, b.explicitEvent, b.previewEvent]), [
    ["E-One", undefined, "click"], ["E-Two", "change", "change"]
  ]);
  const [first, second] = action.steps;
  assert.equal(first.guard.decision.status, "unknown");
  assert.deepEqual(first.request?.parameters, []);
  assert.deepEqual(second.request?.parameters.map(p => [p.name, p.status]), [["z", "blocked"], ["a", "blocked"]]);
  assert.deepEqual(first.branches[0].transitions.map(t => t.to), ["active", "active"]);
  assert.deepEqual(second.branches[0].transitions.map(t => t.to), ["idle", "idle"]);
  assert.equal(action.otherwise[0].outcome.result, "otherwise");
  const [evaluated] = readerActions(spec, {
    state: "idle", elements: { "E-One": { value: 1 }, "E-Two": { value: 2 } }
  });
  assert.deepEqual(evaluated.steps[0].guard.decision, { status: "known", value: false });
  assert.deepEqual(evaluated.steps[1].request?.parameters.map(p => p.status), ["send", "send"]);
});
