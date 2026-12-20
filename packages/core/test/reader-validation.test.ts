import assert from "node:assert/strict";
import test from "node:test";
import { parseReaderDocument } from "../src/parser.js";
import { readerSource } from "../src/reader-source.js";
import { readerDiagnostics } from "../src/reader-validation.js";

const header = `---
id: SCR-CHECK
type: screen
title: Check
---

# SCR-CHECK Check

## States

- idle*
- ready

`;

function diagnostics(body: string) {
  const source = header + body;
  return readerDiagnostics(parseReaderDocument(source), readerSource(source));
}

function layout(id: string, child: string) {
  return `### ${id} Container

- stack

#### Items

- ${child}

`;
}

test("rejects ancestor cycles, but not shared children or reversed nesting in another viewport", () => {
  const a = layout("L-A", "L-B");
  const b = layout("L-B", "L-A");
  const shared = layout("L-C", "L-B");
  const desktop = "## Layout: desktop\n\n";
  const mobile = "## Layout: mobile\n\n";
  assert.deepEqual(diagnostics(desktop + a + shared + mobile + b), []);
  const [cycle] = diagnostics(desktop + a + b);
  assert.equal(cycle.code, "reader.layoutCycle");
  assert.match(cycle.message, /L-A -> L-B -> L-A/);
});

test("follows controlled panels and slot insertions during cycle detection", () => {
  const body = "## Layout: desktop\n\n" + layout("L-A", "slot: main")
    + "## Slot: main\n\n" + layout("L-B", "E-Show")
    + "## Elements\n\n### E-Show Disclosure\n\n- label: Show\n- panel: L-A\n";
  const [cycle] = diagnostics(body);
  assert.equal(cycle.code, "reader.layoutCycle");
  assert.match(cycle.message, /L-A -> L-B -> L-A/);
});

const process = `## Actions

### A-Go Go

#### From
- idle

#### P1: Process Change state
`;

test("does not conflate direct, repeated-case and otherwise effects", () => {
  const body = process + `- state: idle
- case: success
  - state: ready
- case: success
  - state: idle

#### Otherwise
- state: ready
`;
  assert.deepEqual(diagnostics(body), []);
  const [flow] = diagnostics(process + "- case: success\n  - stop\n  - continue\n");
  assert.equal(flow.code, "reader.conflictingFlow");
  const [direct] = diagnostics(process + "- state: idle\n- navigate: SCR-OTHER\n");
  assert.equal(direct.code, "reader.overwrittenEffect");
  const [branch] = diagnostics(body + "- state: idle\n");
  assert.equal(branch.code, "reader.overwrittenEffect");
});

test("single display target cannot be overwritten or borrowed from another block", () => {
  const body = process + "- case: success\n  - display:\n    - target: L-First\n";
  const [target] = diagnostics(body + "    - target: L-Second\n");
  assert.equal(target.code, "reader.overwrittenEffect");
  const [combined] = diagnostics(body + "  - display:\n    - element: E-Content\n");
  assert.equal(combined.code, "reader.multipleDisplays");
  assert.deepEqual(diagnostics(body + "    - element: E-Content\n- case: failure\n  - display:\n    - target: L-Second\n    - element: E-Content\n"), []);
});

test("reader rejects circular ordering but accepts forward references and a shared baseline", () => {
  const base = "## Preview Scenarios\n\n### first\n\n- state: idle\n- before: second\n\n### second\n\n- state: ready\n";
  const [cycle] = diagnostics(base + "- before: first\n");
  assert.equal(cycle.code, "reader.scenarioCycle");
  assert.equal(cycle.line, (header + base).split("\n").length);
  assert.deepEqual(diagnostics(base + "- before: idle\n\n### idle\n"), []);
  assert.equal(diagnostics(base + "- before: idle\n\n### idle\n\n- state: idle\n")[0].code, "reader.scenarioOrder");
  assert.equal(diagnostics(base + "- before: idle\n- before: ready\n")[0].code, "reader.scenarioOrder");
});

test("a pre-initial state can neither own a display nor serve as a before target", () => {
  const base = header.replace("- idle*", "- loading+\n- idle*") + "## Preview Scenarios\n\n### variant\n\n";
  for (const spec of ["- state: loading", "- state: idle\n- before: loading"]) {
    const source = base + spec + "\n";
    const [issue] = readerDiagnostics(parseReaderDocument(source), readerSource(source));
    assert.equal(issue.code, "reader.scenarioOrder");
    assert.equal(issue.line, source.split("\n").length - 1);
  }
});

test("rejects overwritten trigger declarations within each independent control", () => {
  const elements = "## Elements\n\n### E-Submit Button\n\n";
  for (const key of ["action", "action event"]) {
    const body = elements + `- ${key}: A-Go\n- ${key}: A-Return\n`;
    const [error] = diagnostics(body);
    assert.equal(error.code, "reader.overwrittenEffect");
    assert.equal(error.line, (header + body).split("\n").length - 1);
  }
  for (const kind of ["Tabs", "Accordion", "ActionMenu"]) {
    const block = `## Elements\n\n### E-Tools ${kind}\n\n- items:\n  - First\n    - action: A-Go\n`;
    assert.deepEqual(diagnostics(block + "  - Second\n    - action: A-Return\n"), []);
    assert.equal(diagnostics(block + "    - action: A-Return\n")[0].code, "reader.overwrittenEffect");
  }
});
