import assert from "node:assert/strict";
import test from "node:test";
import {
  buildMarkVSpecProcessStepReadModel,
  composeMarkVSpecTemplate,
  parseMarkVSpec,
  resolveMarkVSpecRowFrom,
  type MarkVSpecParseResult
} from "../src/index.js";

const screenHeader = `---
id: SCR-Inbox
type: screen
title: Inbox
---
# SCR-Inbox Inbox

## States
- loaded*
- loading`;

const mobileLayout = `## Layout: mobile
### L-Messages Messages
- stack
- repeat:
  - src: \${view.messageList}

#### Items
- L-Body

### L-Body Body
- row

#### Items
- "Open": E-DetailLink`;

const desktopLayout = `## Layout: desktop
### L-Desktop Desktop
- stack

#### Items
- E-Table`;

const mobileShell = `## Layout: mobile
### L-Shell Shell
- stack
#### Items
- L-Messages
- L-Messages

`;
const duplicatedRepeatLayout = mobileLayout.replace("## Layout: mobile\n", mobileShell);

const elements = `## Elements
### E-Table Table
- Columns:
  - message: Message
  - action: Open

### E-DetailLink Link
- label: Open
- action: A-Open`;

const actions = `## Actions
### A3:A-Open Open a message

#### From
- loaded
- loading

#### P1: Process Select the detail
- row from: E-DetailLink
- case: selected
  - navigate: /messages/{messageNo}
  - params:
    - messageNo: \${row.messageNo}
  - stop
- case: external
  - description: Open \${row.noticeUrl} in another tab.
  - stop`;

const screen = [screenHeader, desktopLayout, mobileLayout, elements, actions].join("\n\n");

function rowDiagnostics(result: MarkVSpecParseResult) {
  return result.diagnostics.filter(item => item.code?.startsWith("action.rowFrom."));
}

function lineOf(source: string, text: string): number {
  return source.split("\n").findIndex(line => line.trim() === text) + 1;
}

test("row from retains Process declaration and case arguments, resolving only viewports that place the element", () => {
  const result = parseMarkVSpec(screen);
  assert.deepEqual(result.diagnostics, []);
  const [action] = result.actions;
  const [step] = action.processSteps;
  assert.deepEqual(action.fromStates, ["loaded", "loading"]);
  assert.deepEqual(step.rowFrom, { elementId: "E-DetailLink", location: { line: lineOf(screen, "- row from: E-DetailLink") } });
  assert.equal(buildMarkVSpecProcessStepReadModel(step).execution.rowFrom, step.rowFrom);
  assert.deepEqual(step.outcomes[0].routeParams, [{
    name: "messageNo", source: "${row.messageNo}", location: { line: lineOf(screen, "- messageNo: ${row.messageNo}") }
  }]);
  assert.equal(step.outcomes[0].to, "/messages/{messageNo}");
  assert.equal(step.outcomes[1].description, "Open ${row.noticeUrl} in another tab.");
  const resolution = resolveMarkVSpecRowFrom(result, step);
  assert.deepEqual(resolution?.viewports.map(({ viewport, status }) => ({ viewport, status })), [
    { viewport: "desktop", status: "unplaced" },
    { viewport: "mobile", status: "resolved" }
  ]);
  const placement = resolution?.viewports[1].placements[0];
  assert.equal(placement?.layout.id, "L-Body");
  assert.equal(placement?.repeat?.id, "L-Messages");
  assert.equal(placement?.repeat?.repeat?.src, "${view.messageList}");
  assert.equal(placement?.location.line, lineOf(screen, '- "Open": E-DetailLink'));
});

test("each viewport resolves its own repeating Layout", () => {
  const source = screen.replace(desktopLayout, mobileLayout.replace("mobile", "desktop").replace("L-Messages", "L-DesktopRows"));
  const result = parseMarkVSpec(source);
  assert.deepEqual(result.diagnostics, []);
  const step = result.actions[0].processSteps[0];
  assert.deepEqual(resolveMarkVSpecRowFrom(result, step)?.viewports.map(view => view.placements[0].repeat?.id),
    ["L-DesktopRows", "L-Messages"]);
});

test("multiple links in one repeated Layout occurrence resolve to the same row source", () => {
  const result = parseMarkVSpec(screen.replace("- L-Body", "- L-Body\n- L-Body"));
  assert.deepEqual(result.diagnostics, []);
  const step = result.actions[0].processSteps[0];
  const mobile = resolveMarkVSpecRowFrom(result, step)?.viewports[1];
  assert.equal(mobile?.status, "resolved");
  assert.equal(mobile?.placements.length, 2);
  assert.equal(mobile?.placements[0].repeatOccurrence, mobile?.placements[1].repeatOccurrence);
});

test("row from diagnostics identify declaration placement, duplicates and invalid origins", () => {
  const declaration = "- row from: E-DetailLink";
  const cases = [
    [screen.replace(declaration, "- row from: E-Missing"), "undefinedElement", "- row from: E-Missing"],
    [screen.replace("- action: A-Open", "- href: /messages"), "wrongAction", declaration],
    [screen.replace('- "Open": E-DetailLink', "- E-Table"), "outsideRepeat", declaration],
    [screen.replace("- repeat:\n  - src: ${view.messageList}\n", ""), "outsideRepeat", declaration],
    [screen.replace(mobileLayout, duplicatedRepeatLayout), "ambiguous", declaration],
    [screen.replace(declaration, `${declaration}\n- row from: E-Other`), "duplicate", "- row from: E-Other"],
    [screen.replace(declaration, "- row from: E-DetailLink E-Other"), "elementId", "- row from: E-DetailLink E-Other"],
    [screen.replace(declaration, "").replace("#### From\n", `#### From\n${declaration}\n`), "placement", declaration],
    [screen.replace(declaration, "").replace("- case: selected\n", `- case: selected\n  ${declaration}\n`), "placement", declaration],
    [screen.replace(declaration, "").replace("#### P1: Process", `${declaration}\n\n#### P1: Process`), "placement", declaration]
  ] as const;
  for (const [source, code, text] of cases) {
    const diagnostic = rowDiagnostics(parseMarkVSpec(source)).find(item => item.code === `action.rowFrom.${code}`);
    assert.equal(diagnostic?.line, lineOf(source, text), code);
    assert.equal(diagnostic?.severity, "error");
  }
});

test("row from does not carry parameter or guard references into another Process or receiver", () => {
  const additional = `
#### P2: Process Request the page
- when: \${row.active}
- request:
  - method: GET
  - path: /messages
  - params:
    - old: \${row.old}
    - external: \${view.external}

### A-Receive Receive the response
#### From
- loaded
#### P1: Process Receive the message
- receive:
  - response: A-Open.P2.response
- case: received
  - description: \${row.note}
  - navigate: /messages/{next}
  - params:
    - next: \${row.next}
  - stop`;
  const source = [screen, additional].join("\n");
  assert.deepEqual(rowDiagnostics(parseMarkVSpec(source)).map(item => [item.code, item.line]), [
    ["action.rowFrom.scope", lineOf(source, "- old: ${row.old}")],
    ["action.rowFrom.scope", lineOf(source, "- when: ${row.active}")],
    ["action.rowFrom.scope", lineOf(source, "- next: ${row.next}")]
  ]);
  const explicitReceive = source.replace("- receive:", "- row from: E-DetailLink\n- receive:");
  assert.ok(rowDiagnostics(parseMarkVSpec(explicitReceive)).some(item => item.code === "action.rowFrom.receive"));
});

test("parameter names and free-form results are independent of row from syntax", () => {
  const source = screen
    .replace("- messageNo: ${row.messageNo}", "- row from: report-column")
    .replace("- row from: E-DetailLink", "- result:\n  - row from: source metadata");
  const result = parseMarkVSpec(source);
  assert.deepEqual(rowDiagnostics(result), []);
  const [step] = result.actions[0].processSteps;
  assert.equal(step.rowFrom, undefined);
  assert.equal(step.results[0].key, "row from");
  assert.equal(step.outcomes[0].routeParams[0].name, "row from");
  assert.equal(step.outcomes[0].routeParams[0].source, "report-column");
});

test("viewports resolve against the selected Slot after composition", () => {
  const template = parseMarkVSpec(`---
id: TPL-Shell
type: template
title: Shell
---
# TPL-Shell Shell

## Layout: desktop
### L-Desktop
- stack
#### Items
- slot: content

## Layout: mobile
### L-Mobile
- stack
#### Items
- slot: content

## Slots
### content`);
  const header = screenHeader.replace("type: screen", "type: screen\ntemplate:\n  id: TPL-Shell\n  src: shell.vspec.md");
  const defaultSlot = mobileLayout.replace("Layout: mobile", "Slot: content");
  const mobileSlot = mobileLayout.replace("Layout: mobile", "Slot: content: mobile").replace("L-Messages", "L-MobileRows");
  const content = [header, defaultSlot, mobileSlot, elements, actions].join("\n\n");
  const definition = parseMarkVSpec(content);
  assert.deepEqual(rowDiagnostics(definition), []);
  const composed = composeMarkVSpecTemplate(template, definition, "/repo/shell.vspec.md", "/repo/inbox.vspec.md");
  assert.deepEqual(rowDiagnostics(composed), []);
  const step = composed.actions[0].processSteps[0];
  assert.deepEqual(resolveMarkVSpecRowFrom(composed, step)?.viewports.map(view => view.placements[0].repeat?.id),
    ["L-Messages", "L-MobileRows"]);

  const brokenSource = content.replace(defaultSlot, duplicatedRepeatLayout.replace("Layout: mobile", "Slot: content"));
  const broken = composeMarkVSpecTemplate(template, parseMarkVSpec(brokenSource),
    "/repo/shell.vspec.md", "/repo/inbox.vspec.md");
  const [diagnostic] = rowDiagnostics(broken);
  assert.equal(diagnostic?.code, "action.rowFrom.ambiguous");
  assert.equal(diagnostic?.line, lineOf(brokenSource, "- row from: E-DetailLink"));
  assert.equal(diagnostic?.sourcePath, "/repo/inbox.vspec.md");
  assert.equal(diagnostic?.params?.viewports, "desktop");
});
