import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { decisions, evaluateScreen, parseMarkVSpec } from "../src/index.js";
const text = readFileSync("../../examples/08-contracts/decisions.vspec.md", "utf8");
const spec = parseMarkVSpec(text);
const known = (value: unknown) => ({ status: "known", value });
test("all sixteen completion cases and deliberately missing inputs", () => {
  assert.deepEqual(spec.diagnostics, []);
  for (let mask = 0; mask < 16; mask++) {
    const profile = { number: mask & 1 ? "X" : null, mail: !!(mask & 2), social: !!(mask & 4), failed: !!(mask & 8) };
    const result = decisions(spec, { model: { profile } }).results();
    const login = (mask & 7) === 1;
    assert.deepEqual(result.notice, known(login ? "login" : "email"));
    assert.deepEqual(result.showError, known(!login && profile.failed));
  }
  const notice = (profile: object) => decisions(spec, { model: { profile } }).resolve("notice");
  assert.deepEqual(notice({ number: null }), known("email"));
  assert.deepEqual(notice({ number: "X", mail: true }), known("email"));
  for (const p of [{}, { number: false }, { number: "X" }, { number: "X", mail: false }]) assert.equal(notice(p).status, "unknown");
});
test("typed maps and state-dependent validation guards", () => {
  for (const [code, value] of ["required", "optional", "hidden", "hidden"].entries()) {
    const snapshot = { state: "confirm", model: { profile: { code: String(code) } } };
    const report = evaluateScreen(spec, snapshot);
    assert.deepEqual(report.results?.field, known(value));
    assert.deepEqual(report.validations?.["V-Name"], known(code === 0));
    assert.deepEqual(decisions(spec, snapshot).condition("${rule.field} != hidden"), known(code < 2));
  }
  assert.deepEqual(evaluateScreen(spec, { state: "editing" }).validations?.["V-Name"], known(false));
  for (const code of ["5", 0, false]) assert.equal(decisions(spec, { model: { profile: { code } } }).resolve("field").status, "unknown");
});
test("input aliases are local, lazy and cannot renew an expired entry", () => {
  const model = { profile: { errors: false } };
  const snapshot = { model, query: "restoreInput=true" };
  assert.deepEqual(evaluateScreen(spec, { ...snapshot, phase: "initial" }).results?.restore, known(true));
  assert.equal(evaluateScreen(spec, snapshot).results?.restore.status, "unknown");
  assert.deepEqual(decisions(spec, { model: { profile: { errors: true } } }).resolve("restore"), known(true));
  for (const bad of [text.replace("${input.hasErrors}", "${input.unknown}"),
    text.replace("- restoring:", "- hasErrors:"), text.replace("${model.profile.code}", "${input.hasErrors}"),
    text.replace('    - "1": optional','    - "0": optional')]) {
    assert(parseMarkVSpec(bad).diagnostics.some(d => d.severity === "error"));
  }
  const cycle = parseMarkVSpec(text.replace("${rule.notice} = email", "${rule.showError}"));
  assert.equal(decisions(cycle).resolve("showError").status, "unknown");
  assert.equal(decisions(spec).condition("Explain this in prose").status, "unknown");
});

test("bare aliases cannot collide with state names even when declared later", () => {
  const invalid = text.replace("hasErrors:", "editing:").replace("${input.hasErrors}", "editing");
  const inputs = invalid.slice(invalid.indexOf("#### Inputs"), invalid.indexOf("#### Results"));
  for (const s of [invalid, invalid.replace(inputs, "").replace("### R-Field", inputs + "### R-Field")]) {
    assert(parseMarkVSpec(s).diagnostics.some(d => d.message.includes("input namespace")));
  }
});
test("entry targets preserve sibling values", () => {
  const doc = parseMarkVSpec(text.replace("- params:", "- params:\n  - code:\n    - target: ${model.profile.code}"));
  const report = evaluateScreen(doc, { query: "code=0", phase: "initial", model: { profile: { errors: true } } });
  assert.deepEqual(report.results?.restore, known(true));
  assert.deepEqual(report.results?.field, known("required"));
});

test("unknown enum operands and alias paths never evaluate successfully", () => {
  const engine = decisions(spec, { model: { profile: { code: "2" } } });
  assert.equal(engine.condition("${rule.field} != hiden").status, "unknown");
  const bad = text.replace("hasErrors: ${model.profile.errors}", "description: ${model.profile.typo}");
  assert(parseMarkVSpec(bad).diagnostics.some(d => d.message.includes("model.profile.typo")));
});

test("enum domains survive parentheses and bare operands exclude prose and labels", () => {
  const engine = decisions(spec, { model: { profile: { code: "2" } } });
  assert.equal(engine.condition("(${rule.field}) != hiden").status, "unknown");
  const doc = text.replace("### R-Completion Completion notice", "### R-Completion Completion notice\n\n#### Inputs\n- email: ${model.profile.mail}")
    + "\n- note: boolean\n  - from: Send email to a reviewer.\n";
  assert.deepEqual(parseMarkVSpec(doc).diagnostics, []);
});

test("only declared enum members are bare comparison literals", () => {
  const original = "${input.hasErrors} OR ${entry.businessError} OR ${input.restoring}";
  const snapshot = { model: { profile: { code: "hasErrors", errors: false } } };
  for (const op of ["=", "!="]) {
    const expr = "${model.profile.code} " + op + " hasErrors";
    const parsed = parseMarkVSpec(text.replace(original, expr));
    assert.ok(parsed.diagnostics.some(d => d.line === 89 && d.message.includes("input namespace")));
    assert.equal(decisions(parsed, snapshot).resolve("restore").status, "unknown");
    assert.equal(decisions(spec, snapshot).condition(expr).status, "unknown");
    const quoted = parseMarkVSpec(text.replace(original, expr.replace("hasErrors", '"hasErrors"')));
    assert.deepEqual(quoted.diagnostics, []);
    assert.deepEqual(decisions(quoted, snapshot).resolve("restore"), known(op === "="));
  }
  const forward = parseMarkVSpec(text.replace(original, "(${rule.field}) = required").replace("hasErrors:", "required:"));
  assert.deepEqual(forward.diagnostics, []);
  assert.deepEqual(decisions(forward, { model: { profile: { code: "0" } } }).resolve("restore"), known(true));
});
