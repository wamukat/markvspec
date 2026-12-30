import assert from "node:assert/strict";
import test from "node:test";
import { documentDisplayRenderer, renderMarkVSpecHtml } from "../src/renderer.js";
import { resolveDisplayMatch } from "../src/display-match.js";
import { composeMarkVSpecTemplate, parseMarkVSpec, requests } from "../src/index.js";
import { resolveScenarioComposition } from "../src/scenario-composition.js";
import { displayEffectsForScenarioCases } from "../src/state-screen-scenario-model.js";
import type { MarkVSpecParseResult } from "../src/types.js";

const layout = [
  "### L-Questions Questions", "- stack", "- repeat:", "  - src: ${data.questions}", "#### Items", "- L-Controls", "",
  "### L-Controls Controls", "- stack", "#### Items", "- E-Answer", "- E-Send", "- E-Load"
].join("\n");

const specText = [
  "---", "id: SCR-QUESTIONS", "type: screen", "title: Questions", "---", "", "# SCR-QUESTIONS Questions", "",
  "## States", "- ready*", "- invalid", "", "## Layout: desktop", "", layout, "", "## Elements", "",
  "### E-Answer ChoiceGroup", "- label: ${row.title}", "- multiple when: ${row.multi}", "- options:",
  "  - src: ${row.options}", "  - label: name", "  - value: id", "", "### E-Send Button", "- label: Submit", "- action: A-Send", "", "### E-Load Button", "- label: Restore", "- action: A-Load", "", "## Actions", "",
  "### A-Load Load", "#### From", "- ready", "#### P1: Process Load", "- case: restored", "  - state: invalid",
  "  - display:", "    - target: E-Answer.error", "    - message: V-Required.messages", "    - match by: questionId",
  "  - stop", "- case: failed", "  - state: invalid", "  - stop", "",
  "### A-Send Send", "#### From", "- ready", "#### P1: Process Submit", "- request:", "  - method: POST",
  "  - path: /questions", "  - params:", "    - questions[].id: Question ID", "    - questions[].options[].id: Every candidate ID",
  "    - questions[].options[].name: Every candidate name", "    - questions[].selected: E-Answer.value",
  "- case: sent", "  - stop", "",
  "## Preview Scenarios", "", "### invalid", "- samples:", "  - V-Required:", "    - rows:",
  "      - row:", "        - questionId: Q1", "      - row:", "        - questionId: Q2", "",
  "### restored", "- state: invalid", "- cases:", "  - A-Load.P1.restored", "- samples:", "  - L-Questions:",
  "    - rows:", "      - row:", "        - questionId: Q3", "        - title: New question", "        - multi: true",
  "        - options:", "          - row:", "            - id: C1", "            - name: Same name",
  "          - row:", "            - id: C2", "            - name: Same name",
  "      - row:", "        - questionId: Q2", "        - title: First match", "        - multi: false", "        - options: []",
  "      - row:", "        - questionId: Q2", "        - title: Second match", "        - multi: true", "",
  "### no-violations", "- state: invalid", "- cases:", "  - A-Load.P1.restored", "- samples:",
  "  - V-Required:", "    - rows: []", "  - L-Questions:", "    - rows: []", "",
  "### fetch-failed", "- state: invalid", "- cases:", "  - A-Load.P1.failed", "",
  "## Validations", "", "### V2:V-Required Required question", "- target: E-Answer",
  "- run: server", "- check: Answer is required.", "- messages:", "  - Enter an answer.", ""
].join("\n");

function match(result: MarkVSpecParseResult, scenarioName = "restored", viewport = "desktop") {
  const scenario = result.previewScenarios.find(candidate => candidate.name === scenarioName)!;
  const resolved = resolveScenarioComposition(result, scenario.state, scenario, undefined, viewport);
  const effects = displayEffectsForScenarioCases(resolved.screen.result, scenario.cases);
  const samples = Object.fromEntries(resolved.screen.samples.map(sample => [sample.elementId, sample]));
  return effects[0] && resolveDisplayMatch(result, effects[0], viewport, samples);
}

test("join inherited violation IDs with the new display order, preserving every duplicate display row", () => {
  const result = parseMarkVSpec(specText);
  assert.deepEqual(result.diagnostics, []);
  const effect = result.actions[0].processSteps[0].outcomes[0].display!;
  assert.equal(effect.matchBy, "questionId");
  assert.deepEqual(effect.contentSource, []);
  const resolved = match(result)!;
  assert.equal(resolved.layout, result.layoutGroups[0]);
  assert.deepEqual(resolved.violations?.map(violation => [violation.key, violation.matchedRows?.map(row => row.values?.title)]), [
    ["Q1", []], ["Q2", ["First match", "Second match"]]
  ]);
  assert.equal(resolved.displayRows?.[1], resolved.violations?.[1].matchedRows?.[0]);
  assert.equal(resolved.displayRows?.[2], resolved.violations?.[1].matchedRows?.[1]);
  assert.deepEqual(resolved.unknownDisplayRows, []);
  const candidates = resolved.displayRows?.[0].values?.options;
  assert.ok(typeof candidates === "object");
  assert.deepEqual(candidates.rows.map(row => [row.values?.id, row.values?.name]), [["C1", "Same name"], ["C2", "Same name"]]);
  assert.equal(match(result, "fetch-failed"), undefined);
});

test("missing samples, empty samples, and unknown display keys remain distinct", () => {
  const result = parseMarkVSpec(specText);
  assert.deepEqual(match(result, "no-violations")?.violations, []);
  assert.deepEqual(match(result, "no-violations")?.displayRows, []);
  const effect = result.actions[0].processSteps[0].outcomes[0].display!;
  const missing = resolveDisplayMatch(result, effect, "desktop", undefined)!;
  assert.equal(missing.violations, undefined);
  assert.equal(missing.displayRows, undefined);
  const inherited = result.previewScenarios[0].samples[0];
  const onlyViolations = resolveDisplayMatch(result, effect, "desktop", undefined, { [inherited.elementId]: inherited })!;
  assert.deepEqual(onlyViolations.violations?.map(row => row.matchedRows), [undefined, undefined]);
  const onlyDisplay = resolveDisplayMatch(result, effect, "desktop",
    { "L-Questions": result.previewScenarios[1].samples[0] }, {})!;
  assert.equal(onlyDisplay.violations, undefined);
  assert.equal(onlyDisplay.displayRows?.length, 3);

  const withoutKnownKey = parseMarkVSpec(specText.replace("questionId: Q3", "anotherKey: Q3"));
  assert.deepEqual(withoutKnownKey.diagnostics, []);
  assert.equal(match(withoutKnownKey)?.unknownDisplayRows.length, 1);
  const typed = match(parseMarkVSpec(specText.replace("questionId: Q1", "questionId: 2").replace("questionId: Q3", 'questionId: "2"')));
  assert.deepEqual(typed?.violations?.[0].matchedRows, []);
});

test("diagnose malformed match contracts, missing validation, missing row keys and ambiguous placement", () => {
  const cases = [
    [specText.replace("match by: questionId", "match by: ${row.questionId}"), "match by:", /single row key/],
    [specText.replace("match by: questionId", "match by: questionId\n    - match by: other"), "match by: other", /once per display/],
    [specText.replace("target: E-Answer.error", "target: E-Answer"), "match by:", /E-\*\.error/],
    [specText.replace("message: V-Required.messages", "message: V-Missing.messages"), "message: V-Missing", /missing Validation/],
    [specText.replace("questionId: Q1", "otherId: Q1"), "      - row:", /needs a scalar questionId key/],
    [specText.replace("questionId: Q1", "questionId:"), "questionId:\n", /needs a scalar questionId key/],
    [specText.replace("  - V-Required:", "  - V-Missing:"), "  - V-Missing:", /missing Validation/],
    [specText.replace("## Elements", "## Layout: mobile\n\n" + layout.replace("- E-Answer", "- E-Answer\n- E-Answer") + "\n## Elements"), "match by:", /ambiguous placements in viewport mobile/],
    [specText.replace("## Elements", "## Layout: mobile\n\n" + layout.replace("- repeat:\n  - src: ${data.questions}\n", "") + "\n## Elements"), "match by:", /no placement inside a repeated Layout in viewport mobile/]
  ] as const;
  for (const [text, marker, message] of cases) {
    const index = text.indexOf(marker);
    assert.notEqual(index, -1, marker);
    const line = text.slice(0, index).split("\n").length;
    assert.ok(parseMarkVSpec(text).diagnostics.some(d => d.severity === "error" && d.line === line && message.test(d.message)), marker + " " + message);
  }
});

test("request checks consider repeat, nested request keys, explicit sources and plain text", () => {
  const cases = [
    [specText.replace("questions[].selected: E-Answer.value", "other[].selected: E-Answer.value"), "other[].selected", /Mismatched row source/],
    [specText.replace("questions[].selected: E-Answer.value", "selected: E-Answer.value"), "selected: E-Answer", /Expected a standalone control/],
    [specText.replace("${data.questions}", "${service.questions}"), "questions[].selected", /Cannot verify row source/],
    [specText.replace("- label: ${row.title}", "- source: data\n- src: ${data.other[].id}\n- label: ${row.title}"), "questions[].selected", /consistent repeat\.src/],
    [specText.replace("questions[].options[].id: Every candidate ID", "questions[].options[].id: E-Answer.value"), "options[].id: E-", /Expected questions\[\].options\[\]/]
  ] as const;
  for (const [text, marker, message] of cases) {
    const line = text.split("\n").findIndex(value => value.includes(marker)) + 1;
    assert.ok(parseMarkVSpec(text).diagnostics.some(d => d.line === line && message.test(d.message)), marker);
  }
  const checkbox = specText.replace("### E-Answer ChoiceGroup", "### E-Answer Checkbox")
    .replace(/- multiple when:[\s\S]*?### E-Send/, "- checked: ${row.selected}\n\n### E-Send")
    .replace("questions[].selected: E-Answer.value", 'questions[].selected: "1"\n      - send when: E-Answer.checked');
  assert.deepEqual(parseMarkVSpec(checkbox).diagnostics, []);
  const wrong = parseMarkVSpec(checkbox.replace("questions[].selected", "other[].selected"));
  assert.ok(wrong.diagnostics.some(d => d.line === checkbox.split("\n").findIndex(line => line.includes("send when:")) + 1 && /Mismatched row source/.test(d.message)));
  assert.deepEqual(parseMarkVSpec(specText.replace("E-Answer.value", "List of chosen answer IDs")).diagnostics, []);
  const [request] = requests(parseMarkVSpec(specText), undefined, { rows: { questions: [{ "E-Answer": { value: ["C1", "C2"] } }] } });
  assert.equal(request.params.at(-1)?.status, "blocked");
  assert.equal(request.params.at(-1)?.reason, "Undefined wire representation");
  assert.ok(request.params.some(param => param.name === "questions[].options[].id" && param.reason?.includes("Nested rows unavailable")));
});

test("slot placement uses the composed viewport and reports the source line", () => {
  const template = parseMarkVSpec([
    "---", "id: TPL-QUESTIONS", "type: template", "title: Shell", "---", "", "# TPL-QUESTIONS Shell", "",
    "## Layout: desktop", "", "### L-Shell Shell", "- stack", "#### Items", "- slot: content", "",
    "## Layout: mobile", "", "### L-Shell Shell", "- stack", "#### Items", "- slot: content", "",
    "## Slots", "", "### content", "- required: true", ""
  ].join("\n"));
  const screenText = specText
    .replace("title: Questions", "title: Questions\ntemplate:\n  id: TPL-QUESTIONS\n  src: shell.vspec.md")
    .replace("## Layout: desktop", "## Slot: content");
  const screen = parseMarkVSpec(screenText);
  assert.deepEqual(template.diagnostics, []);
  assert.deepEqual(screen.diagnostics, []);
  const composed = composeMarkVSpecTemplate(template, screen, "/docs/shell.vspec.md", "/docs/questions.vspec.md");
  assert.deepEqual(composed.diagnostics, []);
  assert.equal(match(composed, "restored", "desktop")?.layout, composed.slotContents[0].layoutGroups[0]);
  assert.equal(match(composed, "restored", "mobile")?.layout, composed.slotContents[0].layoutGroups[0]);

  const mobile = "\n## Slot: content: mobile\n\n" + layout.replace("- repeat:\n  - src: ${data.questions}\n", "");
  const invalid = parseMarkVSpec(screenText.replace("## Elements", mobile + "\n## Elements"));
  const problems = composeMarkVSpecTemplate(template, invalid, "/docs/shell.vspec.md", "/docs/questions.vspec.md").diagnostics;
  assert.ok(problems.some(d => d.code === "display.matchByPlacement" && d.sourcePath === "/docs/questions.vspec.md" && /viewport mobile/.test(d.message)));

  // A plain parameter with no [] or guard is selected for checking by its repeated placement.
  // The Slot establishes that placement only after composition.
  const plainInput = (source: string) => source
    .replace("### E-Answer ChoiceGroup", "### E-Answer Input")
    .replace(/- multiple when:[\s\S]*?### E-Send/u, "### E-Send")
    .replace(/    - questions\[\]\.id:[\s\S]*?    - questions\[\]\.selected: E-Answer.value/u, "    - selected: E-Answer.checked");
  const expectedMessage = "selected: Expected Checkbox for E-Answer.checked";
  const invalidStandalone = parseMarkVSpec(plainInput(specText));
  assert.ok(invalidStandalone.diagnostics.some(d => d.message === expectedMessage));
  const invalidScreenText = plainInput(screenText);
  const invalidScreen = parseMarkVSpec(invalidScreenText);
  assert.ok(!invalidScreen.diagnostics.some(d => d.message === expectedMessage));
  const invalidComposed = composeMarkVSpecTemplate(template, invalidScreen, "/docs/shell.vspec.md", "/docs/questions.vspec.md");
  const referringLine = invalidScreenText.split("\n").findIndex(line => line.includes("selected: E-Answer.checked")) + 1;
  assert.deepEqual(invalidComposed.diagnostics.filter(d => d.message === expectedMessage).map(d => [d.severity, d.line, d.sourcePath]), [
    ["error", referringLine, "/docs/questions.vspec.md"]
  ]);
});

function draw(result: MarkVSpecParseResult, scenarioName: string, viewport = "desktop") {
  const scenario = result.previewScenarios.find(candidate => candidate.name === scenarioName)!;
  const composition = resolveScenarioComposition(result, scenario.state, scenario, undefined, viewport);
  const effects = displayEffectsForScenarioCases(composition.screen.result, scenario.cases);
  const options = {
    includeStyles: false, viewport, state: scenario.state,
    sampleOverrides: Object.fromEntries(composition.screen.samples.map(sample => [sample.elementId, sample]))
  };
  return renderMarkVSpecHtml(result, { ...options, renderDisplay: documentDisplayRenderer(result, effects, options) });
}

test("only joined rows receive feedback, and re-rendering uses the edited violation sample", () => {
  const countMessages = (html: string) => (html.match(/data-mm-field-error-for="E-Answer"/gu) ?? []).length;
  const html = draw(parseMarkVSpec(specText), "restored");
  const start = html.indexOf("First match");
  assert.ok(start > 0);
  assert.equal(countMessages(html.slice(0, start)), 0);
  assert.equal(countMessages(html.slice(start, html.indexOf("Second match"))), 1);
  assert.equal(countMessages(html.slice(html.indexOf("Second match"))), 1);
  assert.doesNotMatch(html, /Q1/u);

  const edited = specText.replace("questionId: Q1", "questionId: Q3").replace("questionId: Q2", "questionId: Q4");
  const updated = draw(parseMarkVSpec(edited), "restored");
  assert.equal(countMessages(updated.slice(0, updated.indexOf("First match"))), 1);
  assert.equal(countMessages(updated.slice(updated.indexOf("First match"))), 0);
  const fetchFailedWithRows = specText.replace("  - A-Load.P1.failed", "  - A-Load.P1.failed\n- samples:\n  - L-Questions:\n    - rows:\n      - row:\n        - questionId: Q2\n        - title: No selected display effect");
  assert.match(draw(parseMarkVSpec(fetchFailedWithRows), "fetch-failed"), /No selected display effect/u);
  assert.equal(countMessages(draw(parseMarkVSpec(fetchFailedWithRows), "fetch-failed")), 0);
  assert.equal(countMessages(draw(parseMarkVSpec(specText), "no-violations")), 0);

  const missing = specText.replace(/### invalid\n[\s\S]*?### restored/u, "### restored");
  assert.match(draw(parseMarkVSpec(missing), "restored"), /First match/u);
  assert.equal(countMessages(draw(parseMarkVSpec(missing), "restored")), 0);
  assert.equal(countMessages(draw(parseMarkVSpec(specText.replace("    - match by: questionId\n", "")), "restored")), 3);
});

test("malformed violation rows suppress all matches, including when they override a valid baseline", () => {
  const scenarios = [
    "    - rows:\n      - bad: inline",
    "    - rows:\n      - row:\n        - questionId: Q2\n      - bad: inline",
    "    - rows:\n      - row:\n        - questionId: Q2\n        - questionId: Q1",
    "    - rows: []\n      - row:\n        - questionId: Q2"
  ];
  for (const rows of scenarios) {
    const text = specText.replace("  - L-Questions:", "  - V-Required:\n" + rows + "\n  - L-Questions:");
    const result = parseMarkVSpec(text);
    const diagnostic = result.diagnostics.find(d => d.code === "previewScenario.invalidViolationRows");
    assert.ok(diagnostic && diagnostic.severity === "error", rows);
    assert.equal(match(result)?.violationRows, undefined, rows);
    assert.equal(match(result)?.violations, undefined, rows);
    assert.doesNotMatch(draw(result, "restored"), /data-mm-field-error-for="E-Answer"/u);
    assert.deepEqual(match(result, "no-violations")?.violations, []);
  }
});

test("match decimal values before Number rounding and retain scalar types", () => {
  for (const [key, display, expected] of [
    ["9007199254740993", "9007199254740992", false],
    ["9007199254740993", "9007199254740993.0", true],
    ["-9007199254740993", "-9007199254740992", false],
    ["0.10000000000000001", "0.1", false],
    ["1e309", '"1e309"', false], ['"1e309"', "1e309", false],
    ["1e309", "10e308", true], ["1e309", "2e309", false],
    ["1e-324", "0", false], ["1e-324", "10e-325", true],
    ["-0", "0.0", true], ["1.0", "1", true], ["-12.3400", "-1234E-2", true],
    ["1e+02", "100", true], ["2", '"2"', false], ["true", '"true"', false],
    ['"9007199254740993"', "9007199254740993", false],
    ['"9007199254740993"', '"9007199254740993"', true], ["Q3", '"Q3"', true]
  ] as const) {
    const spec = parseMarkVSpec(specText.replace("questionId: Q1", "questionId: " + key)
      .replace("questionId: Q3", "questionId: " + display));
    assert.deepEqual(spec.diagnostics, []);
    const resolved = match(spec)!;
    assert.equal(resolved.violations?.[0].matchedRows?.length, expected ? 1 : 0, key + " vs " + display);
    assert.deepEqual(resolved.unknownDisplayRows, []);
  }
});

test("deduplicate equivalent violations but retain all and only matching occurrences", () => {
  const source = specText.replace("questionId: Q1", "questionId: 9007199254740992")
    .replaceAll("questionId: Q2", "questionId: 9007199254740993")
    .replace("questionId: Q3", "questionId: 9007199254740992.0");
  const violations = match(parseMarkVSpec(source))!.violations!;
  assert.deepEqual(violations.map(v => v.matchedRows?.map(row => row.values?.title)),
    [["New question"], ["First match", "Second match"]]);
  assert.equal(violations[1].source?.fields.questionId, "9007199254740993");
  const equivalent = source.replace("9007199254740992", "9007199254740993.00");
  assert.equal(match(parseMarkVSpec(equivalent))!.violations?.length, 1);
});
