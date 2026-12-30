import assert from "node:assert/strict";
import { test } from "node:test";

import { parseMarkVSpec } from "../src/parser.js";
import {
  validateDeferredSharedViewReferences,
  validatePreviewScenarioCases
} from "../src/preview-scenario-validator.js";

function screen(sections: string, template = ""): string {
  return `---
id: SCR-Example
type: screen
title: Example
${template ? `template:\n  id: ${template}\n  src: ./template.vspec.md\n` : ""}---

# SCR-Example Example

${sections}
`;
}

const context = `## View Context

### loggedIn

- type: boolean
- values:
  - true
  - false`;

const template = `---
id: TPL-Example
type: template
title: Template
---

# TPL-Example Template

${context.replace("- type: boolean", "- type: boolean\n- scope: shared")}
`;

function lineOf(source: string, text: string): number {
  const index = source.split("\n").findIndex((line) => line.trim() === text);
  assert.notEqual(index, -1, text);
  return index + 1;
}

test("parses shared definitions, state requirements, and scenario selections with locations", () => {
  const source = screen(`## States

- loaded*
  - Summary remains visible.
  - requires:
    - \${view.loggedIn}: false
  - Results have loaded.

## Preview Scenarios

### failed-page

- state: loaded
- template:
  - scenario: menu-expanded
- partials:
  - L-List:
    - scenario: page-failed
  - L-Aside:
    - scenario: retry`, "TPL-Example");
  const result = parseMarkVSpec(source);
  const [state] = result.states;
  const [scenario] = result.previewScenarios;
  assert.equal(state.message, "Summary remains visible. Results have loaded.");
  assert.deepEqual(state.requires, { loggedIn: "false" });
  assert.deepEqual(state.requireLocations, { loggedIn: [{ line: lineOf(source, "- ${view.loggedIn}: false") }] });
  assert.deepEqual(scenario.template, { scenario: "menu-expanded", location: { line: lineOf(source, "- scenario: menu-expanded") } });
  assert.deepEqual(scenario.partials, {
    "L-List": { scenario: "page-failed", location: { line: lineOf(source, "- scenario: page-failed") } },
    "L-Aside": { scenario: "retry", location: { line: lineOf(source, "- scenario: retry") } }
  });
  const definition = parseMarkVSpec(template).viewContexts[0];
  assert.equal(definition.scope, "shared");
  assert.deepEqual(definition.propertyLocations["scope"], [{ line: lineOf(template, "- scope: shared") }]);
  assert.deepEqual(validateDeferredSharedViewReferences(result, [definition]), []);
});

test("reports invalid scope, malformed requirements and invalid scenario blocks", () => {
  const source = screen(`## States

- loaded*
  - requires:
    - loggedIn: false
    - \${view.loggedIn}: true
    - \${view.loggedIn}: false
- empty
  - requires:

${context.replace("- type: boolean", "- type: boolean\n- scope: shared")}

## Preview Scenarios

### invalid

- state: loaded
- template: menu-expanded
- partials:
  - L-List:
  - L-Aside:
    - scenario: retry
    - scenario: repeated

### loaded

- template:
  - scenario: menu-expanded`);
  const errors = parseMarkVSpec(source).diagnostics.filter(({ severity }) => severity === "error");
  for (const message of [
    "has malformed requires entry",
    "repeats requires for view context",
    "State empty requires must be a single nonempty nested block",
    "scope: shared is only allowed in a template",
    "template must be a nonempty nested block",
    "partials host L-List must contain one scenario",
    "partials must specify exactly one scenario",
    "is a baseline state sample and cannot define template"
  ]) {
    assert.ok(errors.some((error) => error.message.includes(message) && error.line), message);
  }
});

test("validates local and inherited view requirements and sample values", () => {
  const sections = `## States

- guest*
  - requires:
    - \${view.loggedIn}: false
    - \${view.missing}: red
- broken
  - requires:
    - \${view.loggedIn}: maybe

## View Context Samples

### default

- \${view.loggedIn}: true

### explicit

- \${view.loggedIn}: true
- \${view.localToTemplate}: yes

## Preview Scenarios

### implicit-default

- state: guest

### explicit-view

- state: guest
- view: explicit

## Elements

### E-Info Text

- visible when: \${view.loggedIn}
- hidden when: \${view.localToTemplate}
`;
  const source = screen(sections, "TPL-Example");
  const result = parseMarkVSpec(source);
  const viewConflict = result.diagnostics.find(({ code }) => code === "previewScenario.viewConflictsWithRequires");
  assert.match(viewConflict?.message ?? "", /Preview Scenario explicit-view selects/);
  assert.equal(viewConflict?.line, source.split("\n").map((line) => line.trim()).lastIndexOf("- ${view.loggedIn}: true") + 1);
  assert.equal(result.diagnostics.filter(({ code }) => code === "previewScenario.viewConflictsWithRequires").length, 1);
  assert.equal(result.diagnostics.some(({ message }) => message.includes("references missing view context")), false);

  const definitions = parseMarkVSpec(template).viewContexts;
  const deferred = validateDeferredSharedViewReferences(result, [
    ...definitions,
    { ...definitions[0], name: "localToTemplate", scope: undefined }
  ]);
  assert.deepEqual(deferred.map(({ message, line }) => [message, line]), [
    ["View Context Sample explicit references missing view context localToTemplate.", lineOf(source, "- ${view.localToTemplate}: yes")],
    ["State guest requirement references missing view context missing.", lineOf(source, "- ${view.missing}: red")],
    ["State broken requirement sets loggedIn to unsupported value maybe.", lineOf(source, "- ${view.loggedIn}: maybe")],
    ["Condition references missing view context localToTemplate.", lineOf(source, "- hidden when: ${view.localToTemplate}")]
  ]);
  const indexed = parseMarkVSpec(screen(sections), { deferSharedViews: true });
  assert.equal(indexed.diagnostics.some(({ message }) => message.includes("references missing view context")), false);
  for (const kind of ["screen", "partial"]) {
    const standalone = parseMarkVSpec(screen(`${sections}\n${context}`).replace("type: screen", `type: ${kind}`));
    assert.ok(standalone.diagnostics.some(({ message }) => message.includes("State guest requirement references missing view context missing")));
    assert.ok(standalone.diagnostics.some(({ message }) => message.includes("State broken requirement sets loggedIn to unsupported value maybe")));
  }
});

test("keeps legacy case state mismatch warnings and errors for strict state destinations", () => {
  const sections = `## States

- guest*
  - requires:
    - \${view.loggedIn}: false
- idle
- member

${context}

## Actions

### A-Load Load

#### From
- idle

#### P1: Process Load

- case: found
  - state: member

## Preview Scenarios

### legacy

- state: idle
- cases:
  - A-Load.P1.found

### constrained

- state: guest
- cases:
  - A-Load.P1.found

### composed

- state: idle
- cases:
  - A-Load.P1.found
- template:
  - scenario: menu-expanded

### invalid-case

- state: guest
- cases:
  - A-Load.P1.unknown`;
  const result = parseMarkVSpec(screen(sections));
  for (const [name, severity] of [
    ["legacy", "warning"],
    ["constrained", "error"],
    ["composed", "error"],
    ["invalid-case", "error"]
  ]) {
    const scenario = result.previewScenarios.find((candidate) => candidate.name === name);
    assert.ok(result.diagnostics.some((diagnostic) =>
      diagnostic.message.startsWith(`Preview Scenario ${name} `) && diagnostic.severity === severity &&
      diagnostic.line === scenario?.cases[0]?.location.line
    ), name);
  }
  assert.equal(validatePreviewScenarioCases(result, result.previewScenarios[0], true)[0]?.severity, "error");
});

test("compares explicit states with screen ID prefixes and skips navigation to the same ID", () => {
  const source = screen(`## States

- idle*
- guest
  - requires:
    - \${view.loggedIn}: false
- SCR-READY

${context}

## Actions

### A-Open Open

#### From
- idle

#### P1: Process Open

- case: local
  - state: SCR-READY
- case: unknown
  - state: SCR-UNKNOWN
- case: navigate
  - navigate: SCR-READY

## Preview Scenarios

### legacy

- state: idle
- cases:
  - A-Open.P1.local
  - A-Open.P1.unknown

### constrained

- state: guest
- cases:
  - A-Open.P1.local
  - A-Open.P1.unknown

### reached

- state: SCR-READY
- cases:
  - A-Open.P1.local

### another-screen

- state: guest
- cases:
  - A-Open.P1.navigate`);
  const result = parseMarkVSpec(source);
  const [legacy, constrained] = result.previewScenarios;
  assert.deepEqual(
    result.diagnostics.filter(({ message }) => message.includes("state effect")).map(({ severity, code, line }) => [severity, code, line]),
    [
      ["warning", undefined, legacy.cases[0].location.line],
      ["warning", undefined, legacy.cases[1].location.line],
      ["error", "previewScenario.caseDestinationMismatch", constrained.cases[0].location.line],
      ["error", "previewScenario.caseDestinationMismatch", constrained.cases[1].location.line]
    ]
  );
});
