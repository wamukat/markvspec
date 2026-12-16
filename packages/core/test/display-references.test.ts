import { buildStateScreenReadModels } from "../src/state-views-read-model.js";
import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { displayReferences, parseMarkVSpec, renderMarkVSpecHtml } from "../src/index.js";
import { buildDisplayContentSpecRows } from "../src/display-content-spec.js";
const text = readFileSync("../../examples/08-contracts/decisions.vspec.md", "utf8");
const spec = parseMarkVSpec(text);
const snapshot = { model: { profile: { name: "<Ada>", caption: "Your name", number: null } } };
const render = (snapshot: Parameters<typeof displayReferences>[1]) => renderMarkVSpecHtml(spec, { snapshot, includeConditionalContent: true, includeStyles: false });
test("two independent properties, computed text, escaping, edits and no sample substitution", () => {
  assert.equal(buildDisplayContentSpecRows([spec.elements[1]])[0].source, "computed");
  const html = render(snapshot);
  assert.match(html, /Your name<input/);
  assert.match(html, /value="&lt;Ada&gt;"/);
  assert.match(html, />email</);
  assert.doesNotMatch(html, /Example only/);
  assert.match(render({ ...snapshot, edits: { "E-Name": "" } }), /value=""/);
  assert.equal(snapshot.model.profile.name, "<Ada>");
  assert.match(render({}), /not evaluated in preview/);
  assert.doesNotMatch(render({}), /Example only/);
  assert.deepEqual(displayReferences(spec, { rule: { notice: "login" } }).at(-1)?.result, { status: "known", value: "login" });
});
test("inferred data, literal and localized labels match explicit origin", () => {
  for (const [label, origin] of [["Name", "fixed"], ["Name\n  - kind: i18n", "i18n"], ["${model.profile.caption}", "data"]]) {
    for (const source of ["", "\n- source: data"]) {
      const parsed = parseMarkVSpec(text.replace("${model.profile.caption}", label + source));
      assert.deepEqual(parsed.diagnostics, []);
      const rows = buildDisplayContentSpecRows([parsed.elements[0]]);
      assert.equal(rows.find(r => r.location === "label")?.source, origin);
      assert.equal(rows.find(r => r.location === "value")?.source, "data");
    }
  }
});
test("scope violations are diagnosed and src stays opaque", () => {
  for (const path of ["entry.restoreInput", "input.restoring", "rule.typo", "model.profile.typo"]) {
    const parsed = parseMarkVSpec(text.replace("model.profile.name", path));
    assert.ok(parsed.diagnostics.some(d => d.severity === "error"), path);
  }
  const external = parseMarkVSpec(text.replace("value: ${model.profile.name}", "src: ${view.external()}"));
  assert.equal(displayReferences(external).some(r => r.expression.includes("external")), false);
});

test("fixed control labels, unknown selection and opaque src metadata", () => {
  const select = parseMarkVSpec(text.replace("E-Name Input", "E-Name Select")
    .replace("${model.profile.caption}", "Pick").replace("- sample: Example only", "- options:\n  - A\n  - B"));
  const html = renderMarkVSpecHtml(select, { includeConditionalContent: true });
  assert.match(html, /Pick<select[^>]*><option value="\[not evaluated in preview\]" selected>/);
  assert.match(renderMarkVSpecHtml(select, { includeConditionalContent: true, snapshot: { model: { profile: { name: "B" } } } }), /value="B" selected/);
  const external = parseMarkVSpec(text.replace("value: ${model.profile.name}", "source: external\n- src: ${view.external}"));
  assert.equal(buildDisplayContentSpecRows(external.elements).find(r => r.location === "src")?.source, "external");
});

test("rule visibility agrees across snapshots, layout parents and state specs", () => {
  const ids = /data-mm-id="E-(Message|Name)"/;
  const hidden = { model: { profile: { code: "2", number: null, failed: false } } };
  assert.doesNotMatch(renderMarkVSpecHtml(spec, { snapshot: hidden }), ids);
  assert.match(renderMarkVSpecHtml(spec), ids);
  const constant = text.replace("from: ${model.profile.code}", 'from: "2"')
    .replace(/from: \$\{model.profile.number\}.*/, "from: false")
    .replace(/from: \$\{rule.notice\}.*/, "from: false");
  const parent = constant.replace("- stack", "- stack\n- hidden when: ${rule.field} = hidden")
    .replace("- visible when: ${rule.showError}", "");
  for (const source of [constant, parent]) {
    const parsed = parseMarkVSpec(source);
    assert.deepEqual(parsed.diagnostics, []);
    assert.doesNotMatch(renderMarkVSpecHtml(parsed), ids);
    for (const model of buildStateScreenReadModels(parsed, parsed, "desktop")) {
      assert.equal(model.renderedIds.elementIds.size, 0);
    }
  }
  const visible = parseMarkVSpec(constant.replace('from: "2"', 'from: "1"'));
  assert.match(renderMarkVSpecHtml(visible), /data-mm-id="E-Name"/);
  assert.ok(buildStateScreenReadModels(visible, visible, "desktop")[0].renderedIds.knownConditions?.has("${rule.field} != hidden"));
});

test("distinguish View Context default, preview sample and supplied value", () => {
  const parsed = parseMarkVSpec(text.replace("## Validations", "## View Context\n\n### selectedTab\n\n- type: enum\n- values:\n  - results*\n  - billing\n\n## Validations")
    .replace("text: ${rule.notice}", "text: ${view.selectedTab}").replace("- visible when: ${rule.showError}", ""));
  assert.deepEqual(parsed.diagnostics, []);
  const check = (expected: string, origin: string, view?: Record<string, string>) => {
    const ref = displayReferences(parsed, { view }).at(-1)!;
    assert.deepEqual(ref.result, { status: "known", value: expected });
    assert.equal(ref.origin, origin);
    assert.ok(renderMarkVSpecHtml(parsed, { snapshot: { view } }).includes(">" + expected + "<"));
  };
  check("results", "default");
  parsed.viewContextSamples.push({ name: "default", values: { selectedTab: "billing" }, valueLocations: {}, location: parsed.elements[0].location });
  check("billing", "sample");
  check("results", "supplied", { selectedTab: "results" });
});
