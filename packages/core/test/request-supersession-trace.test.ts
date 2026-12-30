import assert from "node:assert/strict";
import test from "node:test";
import { parseMarkVSpec, parseReaderDocument } from "../src/parser.js";
import { composeMarkVSpecTemplate } from "../src/project-loader.js";
import { renderMarkVSpecHtml } from "../src/renderer.js";
import { buildRequestSupersessionTrace } from "../src/request-supersession-trace.js";
import { lineNumber } from "./test-helpers.js";

const panel = `### L-Panel List panel

- stack
`;

function request(id: string, scope?: string) {
  return `### A-${id} ${id}

#### P1: Process Send ${id}

- request:
  - method: GET
  - path: /items${scope ? `\n  - supersede requests in: ${scope}` : ""}
`;
}

function receive(...ids: string[]) {
  return `### A-Receive Receive

#### P1: Process Classify

- receive:
${ids.map(id => `  - response: A-${id}.P1.response`).join("\n")}
- case: success
  - response: 200 items
  - display:
    - target: L-Result
    - element: E-Result
`;
}

const mixedSource = `---
id: SCR-LIST
type: screen
title: List
---

# SCR-LIST List

## Layout: desktop

${panel}
### L-Side Side panel

- stack

### L-Result Results

- stack

## Layout: mobile

${panel}
### L-Side Side panel

- stack

### L-Result Results

- stack

## Elements

### E-Result Text

- value: Items

## Actions

${request("Filter", "L-Panel")}
${request("Next", "L-Panel")}
${request("Side", "L-Side")}
${request("Initial")}
${receive("Filter", "Next", "Side", "Initial")}`;

test("diagnoses misplaced supersession bullets in structured sections in both parsers", () => {
  const source = mixedSource
    .replace("## Layout: desktop", [
      "## States",
      "",
      "- idle*",
      "- supersede requests in: L-State",
      "",
      "## Layout: desktop"
    ].join("\n"))
    .replace("- stack", [
      "- stack",
      "- supersede requests in: L-Layout",
      "- partial :",
      "  - id: PRT-List",
      "  - supersede requests in: L-PartialMetadata",
      "  - states:",
      "    - supersede requests in: partial-state"
    ].join("\n"))
    .replace("- value: Items", [
      "- value: Items",
      "- supersede requests in: L-Element",
      "- sample rows:",
      "  - row:",
      "    - supersede requests in: L-Sample",
      "",
      "### Section Notes",
      "",
      "Example syntax: supersede requests in: L-Prose.",
      "",
      "- supersede requests in: L-SectionNote",
      "",
      "```markdown",
      "- supersede requests in: L-Fenced",
      "```"
    ].join("\n"))
    .replace("#### P1: Process Send Filter", [
      "#### Data",
      "",
      "- supersede requests in: L-Data",
      "",
      "#### P1: Process Send Filter"
    ].join("\n"))
    .replace("  - path: /items", "  - path: /items\n  - params:\n    - supersede requests in: L-Parameter") +
    "\n## Notes\n\n- supersede requests in: L-Note\n";
  for (const parse of [parseMarkVSpec, parseReaderDocument]) {
    const result = parse(source);
    assert.deepEqual(result.states.map(state => state.name), ["idle"]);
    const misplaced = result.diagnostics
      .filter(diagnostic => diagnostic.code === "action.request.supersedePlacement")
      .sort((a, b) => (a.line ?? 0) - (b.line ?? 0));
    assert.deepEqual(misplaced.map(item => [item.severity, item.line]), [
      "L-State", "L-Layout", "L-PartialMetadata", "L-Element", "L-Data"
    ].map(id => ["error", lineNumber(source, `- supersede requests in: ${id}`)]));
    const step = result.actions[0].processSteps[0];
    assert.equal(step.supersedeRequestsIn?.layoutId, "L-Panel");
    assert.ok(step.details.some(detail => detail.key === "request.params.supersede requests in" && detail.value === "L-Parameter"));
    assert.equal(result.elements[0].sampleRows?.rows[0].fields["supersede requests in"], "L-Sample");
    assert.equal(result.layoutGroups[0].partial?.states["supersede requests in"], "partial-state");
  }
});

test("keeps same-named literals in value lists in both parsers", () => {
  const value = "supersede requests in: retained";
  const source = mixedSource.replace("## Actions", [
    "### E-Choice Select",
    "",
    "- options:",
    `  - ${value}`,
    "",
    "## Actions"
  ].join("\n")) + [
    "",
    "## View Context",
    "",
    "### variant",
    "",
    "- type: enum",
    "- values:",
    `  - ${value}*`,
    "  - other",
    "",
    "## Business Rules",
    "",
    `- ${value}`,
    "",
    "### R-Example Example",
    "",
    "- messages:",
    `  - ${value}`
  ].join("\n");
  for (const parse of [parseMarkVSpec, parseReaderDocument]) {
    const result = parse(source);
    assert.deepEqual(result.diagnostics.filter(item => item.code === "action.request.supersedePlacement"), []);
    const [option] = result.elements.find(element => element.id === "E-Choice")!.selectOptions;
    assert.equal(option.label, "supersede requests in");
    assert.equal(option.source, "retained");
    assert.ok(result.viewContexts[0].values.some(option => option.value === value && option.isDefault));
    assert.equal(result.rules[0].bullets[0].text, value);
    assert.deepEqual(result.rules[1].properties.messages, value);
    const misplaced = parse(source.replace("- messages:", "- supersede requests in: L-Panel\n- messages:"));
    const misplacedLine = lineNumber(source, "- messages:");
    assert.ok(misplaced.diagnostics.some(item =>
      item.code === "action.request.supersedePlacement" && item.line === misplacedLine));
  }
});

test("uses parsed block boundaries for supersession and same-named data keys", () => {
  for (const [elementRows, scenarioRows, row, requestBlock, params] of [
    ["sample rows:", "rows", "row", "request:", "params:"],
    ["sample rows :", "rows :", "row :", "request :", "params :"],
    ["sample rows:", "rows:", "row:", "request", "params"]
  ]) {
    const source = mixedSource
      .replace("## Layout: desktop", "## States\n\n- idle*\n\n## Layout: desktop")
      .replace("- value: Items", [
        "- value: Items",
        `- ${elementRows}`,
        `  - ${row}`,
        "    - supersede requests in: element-value",
        "- params :",
        "  - supersede requests in: element-parameter"
      ].join("\n"))
      .replace("- request:\n  - method: GET\n  - path: /items", [
        `- ${requestBlock}`,
        "  - method: GET",
        "  - path: /items",
        `  - ${params}`,
        "    - supersede requests in: request-parameter"
      ].join("\n")) + [
        "",
        "## Preview Scenarios",
        "",
        "### data",
        "",
        "- state: idle",
        "- route :",
        "  - supersede requests in: route-parameter",
        "- samples :",
        "  - E-Result:",
        `    - ${scenarioRows}`,
        `      - ${row}`,
        "        - supersede requests in: scenario-value"
      ].join("\n");
    for (const parse of [parseMarkVSpec, parseReaderDocument]) {
      const result = parse(source);
      assert.deepEqual(result.diagnostics.filter(item => item.code === "action.request.supersedePlacement"), []);
      const [element] = result.elements;
      assert.equal(element.sampleRows?.rows[0].fields["supersede requests in"], "element-value");
      assert.ok(element.routeParams.some(param => param.name === "supersede requests in" && param.source === "element-parameter"));
      const [scenario] = result.previewScenarios;
      assert.ok(scenario.route.some(param => param.key === "supersede requests in" && param.value === "route-parameter"));
      assert.equal(scenario.samples[0].rows?.rows[0].fields["supersede requests in"], "scenario-value");
      const [step] = result.actions[0].processSteps;
      assert.equal(step.supersedeRequestsIn?.layoutId, "L-Panel");
      assert.ok(step.details.some(detail => detail.key === "request.params.supersede requests in" && detail.value === "request-parameter"));
    }
  }
});

test("traces a request containing only its supersession declaration", () => {
  const source = mixedSource.replace("  - method: GET\n  - path: /items\n", "");
  for (const parse of [parseMarkVSpec, parseReaderDocument]) {
    const result = parse(source);
    const [filter, next, , , receiver] = result.actions.map(action => action.processSteps[0]);
    const trace = buildRequestSupersessionTrace(result);
    const [scope] = trace.get(filter)!.scopes;
    assert.deepEqual(scope.participants.map(({ step }) => step), [filter, next]);
    assert.deepEqual(trace.get(receiver)?.sources.find(({ process }) => process.step === filter)?.scopes, [scope]);
  }
});

test("links shared response handling to each request and only groups explicit matching scopes", () => {
  const result = parseMarkVSpec(mixedSource);
  assert.deepEqual(result.diagnostics.filter(d => d.severity === "error"), []);
  const [filter, next, side, initial, receive] = result.actions.map(action => action.processSteps[0]);
  const trace = buildRequestSupersessionTrace(result, { viewport: "mobile" });
  const [panelScope] = trace.get(filter)!.scopes;
  assert.deepEqual(trace.get(next)!.scopes, [panelScope]);
  assert.deepEqual(panelScope.participants.map(({ action }) => action.id), ["A-Filter", "A-Next"]);
  assert.equal(panelScope.layout.viewport, "mobile");
  assert.deepEqual(panelScope.layouts.map(layout => layout.location.line), [
    lineNumber(mixedSource, "### L-Panel List panel"),
    lineNumber(mixedSource, "### L-Panel List panel", 2)
  ]);
  const [sideScope] = trace.get(side)!.scopes;
  assert.equal(sideScope.layout.id, "L-Side");
  assert.deepEqual(sideScope.participants.map(({ step }) => step), [side]);
  assert.equal(receive.outcomes[0].display?.target, "L-Result");
  for (const sender of [filter, next, side]) assert.deepEqual(trace.get(sender)!.receivers.map(({ step }) => step), [receive]);
  assert.equal(trace.has(initial), false);
  assert.deepEqual(trace.get(receive)!.sources.map(({ process, reference, scopes }) => [
    process.step, reference, scopes.map(scope => scope.layout.id)
  ]), [
    [filter, receive.receives[0], ["L-Panel"]],
    [next, receive.receives[1], ["L-Panel"]],
    [side, receive.receives[2], ["L-Side"]],
    [initial, receive.receives[3], []]
  ]);
});

test("lists only uniquely referenced sending steps among mixed response sources", () => {
  const source = mixedSource
    .replace("### A-Next Next\n", `### A-Next Next

#### P0: Process Prepare next page

- result:
  - page: 2
`)
    .replace("### A-Receive Receive", `### A-Service Load from service

#### P1: Process Load from service

- server:
  - ItemService.load()

### A-Duplicate Duplicate process marker

#### P1: Process Prepare request

- result:
  - page: 2

#### P1: Process Send request

- request:
  - method: GET
  - path: /items

### A-Receive Receive`)
    .replace("  - response: A-Next.P1.response", "  - response: A-Next.P0.response")
    .replace("  - response: A-Initial.P1.response", [
      "  - response: A-Initial.P1.response",
      "  - response: A-Service.P1.response",
      "  - response: A-Duplicate.P1.response"
    ].join("\n"));
  for (const parse of [parseMarkVSpec, parseReaderDocument]) {
    const result = parse(source);
    const receiver = result.actions.find(action => action.id === "A-Receive")!.processSteps[0];
    const next = result.actions.find(action => action.id === "A-Next")!.processSteps[1];
    const trace = buildRequestSupersessionTrace(result);
    assert.deepEqual(trace.get(receiver)?.sources.map(({ reference, scopes }) => [
      reference.value, scopes.map(scope => scope.layout.id)
    ]), [
      ["A-Filter.P1.response", ["L-Panel"]],
      ["A-Side.P1.response", ["L-Side"]],
      ["A-Initial.P1.response", []],
      ["A-Service.P1.response", []]
    ]);
    assert.deepEqual(trace.get(next)?.receivers, []);
  }
});

test("ignores all-unscoped receives and preserves the declared distinction when only one sender opts in", () => {
  const source = mixedSource.replace(/^  - supersede requests in: L-.+\n/gm, "");
  assert.equal(buildRequestSupersessionTrace(parseMarkVSpec(source)).size, 0);
  const result = parseMarkVSpec(source.replace("  - path: /items", "  - path: /items\n  - supersede requests in: L-Panel"));
  const [filter, , , , receive] = result.actions.map(action => action.processSteps[0]);
  const trace = buildRequestSupersessionTrace(result);
  assert.deepEqual(trace.get(filter)!.scopes[0].participants.map(({ step }) => step), [filter]);
  assert.deepEqual(trace.get(receive)!.sources.map(({ scopes }) => scopes.length), [1, 0, 0, 0]);
});

test("a partial mounted in two hosts has two independent scopes across viewport variants and a composed slot", () => {
  const template = parseMarkVSpec(`---
id: TPL-SHELL
type: template
title: Shell
---

# TPL-SHELL Shell

## Layout: desktop

### L-Shell Shell

- stack

#### Items

- slot:content

## Layout: mobile

### L-NarrowShell Narrow shell

- stack

#### Items

- slot:content

## Slots

### content
`);
  const screen = parseMarkVSpec(`---
id: SCR-MOUNTS
type: screen
title: Mounts
template: TPL-SHELL
references:
  partials:
    PRT-LIST: ./list.vspec.md
---

# SCR-MOUNTS Mounts

## Slot: content

### L-Left Left list host

- stack
- partial:
  - id: PRT-LIST

### L-Right Right list host

- stack
- partial:
  - id: PRT-LIST
`);
  const partial = parseMarkVSpec(mixedSource.replace("id: SCR-LIST\ntype: screen", "id: PRT-LIST\ntype: partial").replace("# SCR-LIST List", "# PRT-LIST List"));
  const composed = composeMarkVSpecTemplate(template, screen);
  const trace = buildRequestSupersessionTrace(composed, {
    viewport: "mobile",
    partialPreviews: new Map([["PRT-LIST", partial]]),
    partialPaths: new Map([["PRT-LIST", "/docs/list.vspec.md"]])
  });
  const [filter, next, , , receiver] = partial.actions.map(action => action.processSteps[0]);
  const scopes = trace.get(filter)!.scopes;
  assert.deepEqual(scopes.map(scope => scope.placement.map(layout => layout.id)), [
    ["L-NarrowShell", "L-Left"], ["L-NarrowShell", "L-Right"]
  ]);
  assert.notEqual(scopes[0], scopes[1]);
  for (const scope of scopes) {
    assert.deepEqual(scope.participants.map(({ step }) => step), [filter, next]);
    assert.equal(scope.sourcePath, "/docs/list.vspec.md");
  }
  assert.deepEqual(trace.get(receiver)!.sources[0].scopes, scopes);
  assert.equal(trace.get(receiver)!.sources[0].process.documentRole, "partial");
  assert.deepEqual(trace.get(filter)!.receivers.map(({ step }) => step), [receiver]);
});

test("counts repeated host uses that render, skips detached roots, and keeps conditional alternatives", () => {
  function layouts(viewport: string, rootId: string) {
    return `## Layout: ${viewport}

### ${rootId} Root

- stack

#### Items

- L-Host
- L-Host

### L-Host List host

- stack
- partial:
  - id: PRT-LIST

### L-Detached Detached host

- stack
- partial:
  - id: PRT-LIST

### L-Alternate Alternate host

- stack
- visible when: alternate
- partial:
  - id: PRT-LIST
`;
  }
  const result = parseMarkVSpec(`---
id: SCR-MOUNTS
type: screen
title: Mounts
references:
  partials:
    PRT-LIST: ./list.vspec.md
---

# SCR-MOUNTS Mounts

## States

- ready*
- alternate

${layouts("desktop", "L-Root")}
${layouts("mobile", "L-NarrowRoot")}`);
  const partial = parseMarkVSpec(mixedSource.replace("id: SCR-LIST\ntype: screen", "id: PRT-LIST\ntype: partial").replace("# SCR-LIST List", "# PRT-LIST List"));
  const partialPreviews = new Map([["PRT-LIST", partial]]);
  assert.deepEqual(result.diagnostics.filter(d => d.severity === "error"), []);
  for (const [viewport, rootId] of [["desktop", "L-Root"], ["mobile", "L-NarrowRoot"]]) {
    const trace = buildRequestSupersessionTrace(result, { viewport, partialPreviews });
    const scopes = trace.get(partial.actions[0].processSteps[0])!.scopes;
    const renderPartial = () => renderMarkVSpecHtml(partial, { viewport, includeStyles: false });
    const ready = renderMarkVSpecHtml(result, { viewport, state: "ready", renderPartial });
    const alternate = renderMarkVSpecHtml(result, { viewport, state: "alternate", renderPartial });
    assert.equal([...ready.matchAll(/data-mm-id="L-Host"/gu)].length, 2);
    assert.equal([...ready.matchAll(/data-mm-id="L-Panel"/gu)].length, 2);
    assert.match(alternate, /data-mm-id="L-Alternate"/u);
    assert.doesNotMatch(ready + alternate, /data-mm-id="L-Detached"/u);
    assert.deepEqual(scopes.map(scope => [scope.placement.map(layout => layout.id), scope.placementOccurrence]), [
      [[rootId, "L-Host"], 1],
      [[rootId, "L-Host"], 2],
      [["L-Alternate"], undefined]
    ]);
  }
});

test("template and screen references are resolved in their defining documents", () => {
  const template = parseMarkVSpec(mixedSource.replace("id: SCR-LIST\ntype: screen", "id: TPL-LIST\ntype: template"));
  const screen = parseMarkVSpec(mixedSource.replaceAll("## Layout: ", "## Slot: content: "));
  // Preserve lookup identity even in an invalid composition with colliding action IDs.
  const composed = composeMarkVSpecTemplate(template, screen);
  const trace = buildRequestSupersessionTrace(composed, { templatePath: "/docs/template.vspec.md" });
  const [templateFilter, , , , templateReceive, screenFilter, , , , screenReceive] = composed.actions.map(action => action.processSteps[0]);
  assert.equal(trace.get(templateReceive)!.sources[0].process.step, templateFilter);
  assert.equal(trace.get(screenReceive)!.sources[0].process.step, screenFilter);
  assert.equal(trace.get(templateReceive)!.sources[0].process.sourcePath, "/docs/template.vspec.md");
  assert.equal(trace.get(templateFilter)!.scopes[0].layout.documentRole, "template");
  assert.equal(trace.get(screenFilter)!.scopes[0].layout.documentRole, undefined);
});
