import assert from "node:assert/strict";
import test from "node:test";
import { evaluateMarkVSpecDiagnostics, parseMarkVSpec, renderDiagnosticMessageForLocale } from "../src/index.js";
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
    ["display: Show notice", "  - display: Show notice", "inlineDisplay", 'Unexpected text follows "display:"', "文章"],
    ["display:\n    - target: L-Page\n      element: E-Note", "      element: E-Note", "missingElementBullet", 'The list marker before "element:" is missing', "同じ深さ"],
    ["update:\n      element: E-Note", "      element: E-Note", "updateElement", 'The "update:" block cannot contain "element:"', "使えません"],
    ["update:\n    - element: E-Note", "    - element: E-Note", "updateElement", 'The "update:" block cannot contain "element:"', "使えません"]
  ];
  for (const [effect, line, code, en, ja] of cases) {
    const source = screen(effect);
    const { diagnostics, actions } = parseMarkVSpec(source);
    assert.equal(diagnostics.length, 1, effect);
    const [warning] = diagnostics;
    assert.equal(warning.severity, "warning");
    assert.equal(warning.code, `action.process.${code}`);
    assert.equal(warning.line, lineNumber(source, line));
    assert.ok(warning.message.startsWith(en));
    assert.ok(warning.message.includes("in action A-Open, step P1, case selected."));
    assert.doesNotMatch(warning.message, /:[.,]/);
    if (code === "updateElement") {
      assert.ok(warning.message.includes('a "display:" block with separate "- target:" and "- element:" bullets'));
    } else if (code === "missingElementBullet") {
      assert.ok(warning.message.includes('Align "- element:" with "- target:" under "display:"'));
    }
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

test("locates unmarked element lines across Markdown breaks and retains explicit update details", () => {
  for (const separator of ["\n", "  \n", "\\\n", "\n\n", "\r\n"]) {
    for (const [block, detail] of [
      ["display", "target: L-Page"],
      ["update", ""],
      ["update", "target: L-Page"],
      ["update", "mode: replace"],
      ["update", "fragment: notice"]
    ]) {
      const target = detail && !detail.startsWith("target:") ? "\n    - target: L-Page" : "";
      const first = `${block}:${target}${detail ? `\n    - ${detail}` : ""}`;
      const source = screen(`${first}${separator}      element: E-Note`);
      const { diagnostics, actions } = parseMarkVSpec(source);
      assert.equal(diagnostics.length, 1, source);
      const folded = separator !== "\n" && separator !== "\r\n";
      assert.equal(diagnostics[0].severity, block === "display" && folded ? "error" : "warning");
      assert.equal(diagnostics[0].code, block === "display" ? "action.process.missingElementBullet" : "action.process.updateElement");
      assert.equal(diagnostics[0].line, lineNumber(source, "      element: E-Note"));
      const [selected, next] = actions[0].processSteps[0].outcomes;
      assert.equal(selected.display, undefined);
      assert.equal(selected.target, block === "update" && detail ? "L-Page" : undefined);
      assert.equal(selected.mode, detail.startsWith("mode:") ? "replace" : undefined);
      assert.equal(selected.fragment, detail.startsWith("fragment:") ? "notice" : undefined);
      assert.equal(selected.flow, "stop");
      assert.equal(next.display?.element, "E-Note");
    }
  }
});

test("keeps update children after a malformed continuation and ignores element in description prose", () => {
  const source = screen("update:  \n      element: E-Note\n    - target: L-Page\n    - fragment: notice");
  const { actions, diagnostics } = parseMarkVSpec(source);
  assert.deepEqual(diagnostics.map(d => d.code), ["action.process.updateElement"]);
  const [selected] = actions[0].processSteps[0].outcomes;
  assert.equal(selected.target, "L-Page");
  assert.equal(selected.fragment, "notice");
  assert.deepEqual(parseMarkVSpec(screen("description: An example  \n      element: E-Note")).diagnostics, []);
});

test("flags only inline display when it has recognized children, without inventing a display", () => {
  for (const payload of ["element: E-Note", "message: R-Notice.messages", "partial: PRT-NOTICE"]) {
    const source = screen(`display: E-Note\n    - target: L-Page\n    - ${payload}`);
    const { actions, diagnostics } = parseMarkVSpec(source);
    assert.deepEqual(diagnostics.map(d => [d.code, d.severity, d.line]), [
      ["action.process.inlineDisplay", "warning", lineNumber(source, "- display: E-Note")]
    ]);
    const [selected, next] = actions[0].processSteps[0].outcomes;
    assert.equal(selected.display, undefined);
    assert.equal(selected.target, undefined);
    assert.equal(selected.flow, "stop");
    assert.equal(next.display?.element, "E-Note");
  }
  assert.deepEqual(parseMarkVSpec(screen("display:\n    - target: L-Page\n    - element: E-Note")).diagnostics, []);
});

test("keeps diagnostics outside the direct children of an invalid display", () => {
  for (const effect of [
    "target: L-Page",
    "display: E-Note\n    - element: E-Note\n  - target: L-Page",
    "display: E-Note\n    - target: L-Page\n    - mode: replace"
  ]) {
    const { diagnostics } = parseMarkVSpec(screen(effect));
    assert.equal(diagnostics.filter(d => d.message.includes("Put update details")).length, 1, effect);
  }
});

test("preserves the default validation gate for folded targets, considering explicit payloads in either order", () => {
  for (const separator of ["  \n", "\\\n", "\n\n"]) {
    const target = `    - target: L-Page${separator}      element: E-Ignored`;
    const explicit = "    - element: E-Note";
    for (const fields of [[target], [target, explicit], [explicit, target]]) {
      const source = screen("display:\n" + fields.join("\n"));
      const { diagnostics, actions } = parseMarkVSpec(source);
      const hasPayload = fields.length === 2;
      assert.deepEqual(diagnostics.map(d => [d.code, d.line]), [
        ["action.process.missingElementBullet", lineNumber(source, "element: E-Ignored")]
      ]);
      assert.equal(evaluateMarkVSpecDiagnostics(diagnostics).exitCode, hasPayload ? 0 : 1);
      assert.equal(evaluateMarkVSpecDiagnostics(diagnostics, { failOnWarnings: true }).exitCode, 1);
      const display = actions[0].processSteps[0].outcomes[0].display;
      assert.equal(display?.target, hasPayload ? "L-Page" : undefined);
      assert.equal(display?.element, hasPayload ? "E-Note" : undefined);
    }
  }
});

test("points only at the unmarked element when the display already has content", () => {
  for (const [key, value] of [
    ["element", "E-Note"],
    ["message", "R-Notice.messages"],
    ["partial", "PRT-NOTICE"]
  ] as const) {
    for (const separator of ["\n", "\r\n", "  \n", "\\\n", "\n\n"]) {
      const target = `    - target: L-Page${separator}      element: E-Open`;
      const content = `    - ${key}: ${value}`;
      for (const fields of [[target, content], [content, target]]) {
        let source = screen("display:\n" + fields.join("\n"));
        if (key === "message") {
          source += "\n## Business Rules\n\n### R1:R-Notice Notice\n- description: Show a notice.\n- messages:\n  - Ready.\n";
        }
        if (key === "partial") {
          source = source.replace("type: screen", "type: screen\nreferences:\n  partials:\n    PRT-NOTICE: ./notice.vspec.md")
            .replace("- stack", "- stack\n- partial:\n  - id: PRT-NOTICE\n  - states:\n    - idle: loaded");
        }
        const { diagnostics, actions } = parseMarkVSpec(source);
        const softBreak = separator === "\n" || separator === "\r\n";
        assert.deepEqual(diagnostics.map(d => [d.code, d.line, d.severity]), [
          ["action.process.missingElementBullet", lineNumber(source, "element: E-Open"), softBreak ? "error" : "warning"]
        ]);
        assert.match(diagnostics[0].message, /^The list marker before "element:" is missing in action A-Open, step P1, case selected\./);
        assert.match(diagnostics[0].message, /keep "- target:" and exactly one content bullet/);
        assert.match(renderDiagnosticMessageForLocale(diagnostics[0], "ja"), /表示内容を1つだけ残し、不要な行を削除/);
        assert.equal(evaluateMarkVSpecDiagnostics(diagnostics).exitCode, softBreak ? 1 : 0);
        assert.equal(evaluateMarkVSpecDiagnostics(diagnostics, { failOnWarnings: true }).exitCode, 1);
        const [selected, next] = actions[0].processSteps[0].outcomes;
        assert.equal(selected.display?.target, "L-Page");
        assert.equal(selected.display?.propertyLocations.target[0].line, source.slice(0, source.indexOf(target)).split("\n").length);
        assert.equal(selected.display?.[key], value);
        assert.equal(selected.display?.element, key === "element" ? "E-Note" : undefined);
        assert.equal(next.display?.element, "E-Note");
        assert.equal(next.flow, "stop");
        const corrected = source.replace(target, "    - target: L-Page");
        assert.deepEqual(parseMarkVSpec(corrected).diagnostics, []);
      }
    }
  }
});
