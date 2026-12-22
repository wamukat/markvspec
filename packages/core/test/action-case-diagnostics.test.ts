import assert from "node:assert/strict";
import test from "node:test";
import { parseMarkVSpec, renderDiagnosticMessageForLocale } from "../src/index.js";
import { lineNumber } from "./test-helpers.js";

function screen(effect: string) {
  return `---
id: SCR-CHECK
type: screen
title: Check
---

# SCR-CHECK Check

## States
- idle*

## Layout: desktop

### L-Page Page
- stack

#### Items
- E-Open
- E-Note

## Elements

### E-Open Button
- label: Open
- action: A-Open

### E-Note Text
- value: Ready

## Actions

### A-Open Open

#### From
- idle

#### P1: Process Choose
- case: selected
  - state: idle
  - ${effect}
  - stop
- case: next
  - state: idle
  - display:
    - target: L-Page
    - element: E-Note
  - stop
`;
}

test("points at ignored case effects without inventing a display or consuming the next case", () => {
  const cases = [
    ["display: Show notice", "  - display: Show notice", "inlineDisplay", "text after display:", "文章"],
    ["display:\n    - target: L-Page\n      element: E-Note", "      element: E-Note", "missingElementBullet", "Missing bullet", "同じ深さ"],
    ["update:\n      element: E-Note", "      element: E-Note", "updateElement", "does not accept", "使えません"],
    ["update:\n    - element: E-Note", "    - element: E-Note", "updateElement", "does not accept", "使えません"]
  ];
  for (const [effect, line, code, en, ja] of cases) {
    const source = screen(effect);
    const { diagnostics, actions } = parseMarkVSpec(source);
    assert.equal(diagnostics.length, 1, effect);
    const [warning] = diagnostics;
    assert.equal(warning.severity, "warning");
    assert.equal(warning.code, `action.process.${code}`);
    assert.equal(warning.line, lineNumber(source, line));
    assert.ok(warning.message.includes(en));
    assert.ok(renderDiagnosticMessageForLocale(warning, "ja").includes(ja));
    const [selected, next] = actions[0].processSteps[0].outcomes;
    assert.equal(selected.display, undefined);
    assert.equal(selected.target, undefined);
    assert.equal(selected.flow, "stop");
    assert.equal(next.result, "next");
    assert.equal(next.display?.target, "L-Page");
    assert.equal(next.display?.element, "E-Note");
  }
});

test("leaves valid case effects, parameter names and prose alone", () => {
  for (const effect of [
    "display:\n    - target: L-Page\n    - element: E-Note",
    "display:\n    - target: E-Note\n    - element: L-Page",
    "update:\n    - target: L-Page\n    - mode: replace\n    - fragment: notice",
    "description: display: Show notice, element: E-Note",
    "params:\n    - display: E-Note.value"
  ]) {
    assert.deepEqual(parseMarkVSpec(screen(effect)).diagnostics, [], effect);
  }
});
