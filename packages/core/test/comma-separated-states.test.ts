import assert from "node:assert/strict";
import test from "node:test";
import { parseMarkVSpec, renderMarkVSpecHtml } from "../src/index.js";
import { renderDiagnosticMessageForLocale } from "../src/diagnostic-messages.js";

function source(layout: string, element: string) {
  return `---
id: SCR-REGISTER
type: screen
title: Register
---

# SCR-REGISTER Register

## States

- idle*
- submitting
- accepted

## Layout: desktop

### L-Form Form

- stack
- disabled when: submitting
- ${layout}

#### Items

- E-Register

## Elements

### E-Register Button

- label: Register
- ${element}
`;
}

function inspect(input: string) {
  const result = parseMarkVSpec(input);
  const warnings = result.diagnostics.filter(item => item.code === "condition.commaSeparatedStates");
  const html = renderMarkVSpecHtml(result, { state: "accepted", includeStyles: false });
  return { warnings, html };
}

test("reports a declared state list on the affected Layout and Element lines without interpreting it", () => {
  const input = source("visible when: idle, submitting", "disabled when: idle,accepted");
  const { warnings, html } = inspect(input);
  assert.deepEqual(warnings.map(item => item.line), input.split("\n").flatMap((line, i) => line.includes(",") ? [i + 1] : []));
  for (const item of warnings) {
    assert.equal(item.severity, "warning");
    assert.match(item.message, /separate line/);
    assert.match(renderDiagnosticMessageForLocale(item, "ja"), /別の行/);
  }
  assert.match(html, /data-mm-id="E-Register"/);
});

test("separate conditions hide the accepted form and keep valid conditions warning-free", () => {
  const corrected = inspect(source("visible when: idle\n- visible when: submitting", "disabled when: submitting"));
  assert.deepEqual(corrected.warnings, []);
  assert.doesNotMatch(corrected.html, /data-mm-id="E-Register"/);
  for (const condition of ["idle", "idle, unknown", "idle,", "user can view, edit", "${model.status} = idle, submitting"]) {
    assert.deepEqual(inspect(source("hidden when: " + condition, "visible when: " + condition)).warnings, []);
  }
});
