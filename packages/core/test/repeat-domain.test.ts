import assert from "node:assert/strict";
import test from "node:test";
import {
  composeMarkVSpecTemplate,
  evaluateRepeatRowCondition,
  isFormControlElement,
  parseMarkVSpec,
  readRepeatRowValue,
  resolveRepeatChoice,
  resolveScenarioComposition,
  templatePreviewForComposition
} from "../src/index.js";

const screenHeader = `---
id: SCR-Questionnaire
type: screen
title: Questionnaire
---
# SCR-Questionnaire Questionnaire

## States
- ready*
`;

const layout = [
  "## Layout: desktop",
  "### L-Page Page",
  "- stack",
  "#### Items",
  "- L-Questions",
  "- L-Interests",
  "",
  "### L-Questions Questions",
  "- stack",
  "- repeat:",
  "  - src: ${data.questionList}",
  "#### Items",
  "- L-QuestionBody",
  "",
  "### L-QuestionBody Question",
  "- stack",
  "#### Items",
  "- E-Question",
  "- E-Answer",
  "",
  "### L-Interests Interests",
  "- stack",
  "- repeat:",
  "  - src: ${data.interestList}",
  "#### Items",
  "- E-Interest"
].join("\n");

const elements = [
  "## Elements",
  "### E-Question Text",
  "- text: ${row.questionContent}",
  "",
  "### E-Answer ChoiceGroup",
  "- multiple when: ${row.multiSelect}",
  "- options:",
  "  - src: ${row.answerOptions}",
  "  - label: answerContent",
  "  - value: answerId",
  "  - selected: defaultSelected",
  "",
  "### E-Interest Checkbox",
  "- label: ${row.attrName}",
  "- checked: ${row.selected}"
].join("\n");

const scenarios = `## Preview Scenarios
### ready
- samples:
  - L-Questions:
    - rows:
      - row:
        - questionId: Q3
        - questionContent: "Use the gym?"
        - hissuKbn: "1"
        - multiSelect: true
        - answerOptions:
          - row:
            - answerId: A
            - answerContent: Same label
            - defaultSelected: true
          - row:
            - answerId: B
            - answerContent: Same label
            - defaultSelected: true
          - row:
            - answerId: C
            - answerContent: ""
            - defaultSelected: false
          - row:
            - answerId: ""
            - answerContent: Blank ID
            - defaultSelected: false
          - row:
            - answerId: D
            - answerContent: No selection sample
      - row:
        - questionId: Q2
        - hissuKbn: 1
        - multiSelect: false
        - answerOptions:
          - row:
            - answerId: A
            - answerContent: Other question
            - defaultSelected: false
      - row:
        - questionId: Q1
        - hissuKbn: true
        - answerOptions: []
      - row:
        - questionId: Q0
        - multiSelect: "false"
  - L-Interests:
    - rows:
      - row:
        - attrName: Sports
        - selected: false
  - E-Interest: Extra example

### no-questions
- state: ready
- samples:
  - L-Questions:
    - rows: []

### unchanged
- state: ready`;

const source = [screenHeader, layout, elements, scenarios].join("\n\n");

function lineOf(markdown: string, line: string): number {
  const index = markdown.split("\n").findIndex(text => text === line);
  assert.notEqual(index, -1);
  return index + 1;
}

test("repeat and ChoiceGroup preserve source mappings, element type, and candidate locations", () => {
  const parsed = parseMarkVSpec(source);
  assert.deepEqual(parsed.diagnostics, []);
  const repeat = parsed.layoutGroups.find(group => group.id === "L-Questions")?.repeat;
  assert.equal(repeat?.src, "${data.questionList}");
  assert.equal(repeat?.propertyLocations.src[0].line, lineOf(source, "  - src: ${data.questionList}"));
  const choice = parsed.elements.find(element => element.id === "E-Answer")!;
  assert.equal(isFormControlElement(choice), true);
  assert.equal(choice.properties["multiple when"], "${row.multiSelect}");
  assert.equal(choice.choiceOptions?.src, "${row.answerOptions}");
  assert.equal(choice.choiceOptions?.propertyLocations.label[0].line, lineOf(source, "  - label: answerContent"));
  assert.equal(choice.selectOptions.length, 0);

  const rows = parsed.previewScenarios[0].samples[0].rows!.rows;
  assert.deepEqual(rows.map(row => row.values?.questionId), ["Q3", "Q2", "Q1", "Q0"]);
  assert.equal(readRepeatRowValue(rows[0], "${row.questionContent}"), "Use the gym?");
  const resolved = resolveRepeatChoice(choice, rows[0]);
  assert.equal(resolved.multiple, true);
  assert.deepEqual(resolved.options?.map(option => [option.id, option.label, option.selected]), [
    ["A", "Same label", true], ["B", "Same label", true], ["C", "", false], ["", "Blank ID", false], ["D", "No selection sample", undefined]
  ]);
  assert.equal(resolved.options?.[1].idLocation?.line, lineOf(source, "            - answerId: B"));
  assert.equal(resolveRepeatChoice(choice, rows[1]).multiple, false);
  assert.deepEqual(resolveRepeatChoice(choice, rows[1]).options?.map(option => [option.id, option.selected]), [["A", false]]);
  assert.deepEqual(resolveRepeatChoice(choice, rows[2]), { multiple: undefined, options: [] });
  assert.deepEqual(resolveRepeatChoice(choice, rows[3]), { multiple: undefined });
  assert.equal(parsed.previewScenarios[0].samples[2].value, "Extra example");
});

test("row predicates preserve quoted string, number, boolean and absent values", () => {
  const rows = parseMarkVSpec(source).previewScenarios[0].samples[0].rows!.rows;
  assert.deepEqual(rows.map(row => evaluateRepeatRowCondition(row, '${row.hissuKbn} = "1"')), [true, false, false, undefined]);
  assert.deepEqual(rows.map(row => evaluateRepeatRowCondition(row, "${row.hissuKbn} = 1")), [false, true, false, undefined]);
  assert.deepEqual(rows.map(row => evaluateRepeatRowCondition(row, "${row.hissuKbn} = true")), [false, false, true, undefined]);
  assert.equal(evaluateRepeatRowCondition(rows[0], "${row.questionContent}"), undefined);
  assert.equal(evaluateRepeatRowCondition(rows[1], "${row.multiSelect}"), false);
  assert.equal(evaluateRepeatRowCondition(rows[0], "${row.hissuKbn} = one"), undefined);
  assert.equal(readRepeatRowValue(rows[0], "${view.questionList}"), undefined);
  assert.equal(readRepeatRowValue(rows[0], "${row.constructor}"), undefined);
});

test("a scenario inherits each layout sample or overrides it with explicit zero rows", () => {
  const parsed = parseMarkVSpec(source);
  const [baseline, empty, unchanged] = parsed.previewScenarios;
  const noQuestions = resolveScenarioComposition(parsed, "ready", empty).screen.samples;
  assert.equal(noQuestions[0].rows?.explicitEmpty, true);
  assert.equal(noQuestions[0].rows?.rows.length, 0);
  assert.deepEqual(noQuestions.slice(1), baseline.samples.slice(1));
  assert.deepEqual(resolveScenarioComposition(parsed, "ready", unchanged).screen.samples, baseline.samples);
  assert.deepEqual(resolveScenarioComposition(parseMarkVSpec([screenHeader, layout, elements].join("\n\n")), "ready").screen.samples, []);
});

test("duplicate candidate IDs and excess single selections identify the offending candidate", () => {
  const invalid = source.replace("- multiSelect: true", "- multiSelect: false").replace("- answerId: B", "- answerId: A");
  const diagnostics = parseMarkVSpec(invalid).diagnostics;
  assert.deepEqual(diagnostics.map(item => item.code), ["choiceGroup.duplicateOptionId", "choiceGroup.multipleSelected"]);
  const secondOptionOriginalLine = lineOf(source, "            - answerId: B");
  assert.equal(diagnostics[0].line, secondOptionOriginalLine);
  assert.equal(diagnostics[1].line, secondOptionOriginalLine + 2);
});

test("invalid repeat declarations and sample targets report the declaration line", () => {
  const invalid = source
    .replace("  - src: ${data.questionList}\n", "")
    .replace("### L-QuestionBody Question\n- stack", "### L-QuestionBody Question\n- stack\n- repeat:\n  - src: ${data.nested}")
    .replace("- multiple when: ${row.multiSelect}\n", "")
    .replace("  - L-Questions:\n    - rows: []", "  - L-Missing:\n    - rows: []\n  - L-Page:\n    - rows: []");
  const diagnostics = parseMarkVSpec(invalid).diagnostics;
  for (const [code, line] of [
    ["repeat.missingSource", lineOf(invalid, "### L-Questions Questions") + 2],
    ["repeat.nestedLayout", lineOf(invalid, "  - src: ${data.nested}") - 1],
    ["choiceGroup.missingMode", lineOf(invalid, "### E-Answer ChoiceGroup")],
    ["previewScenario.samplesMissingLayout", lineOf(invalid, "  - L-Missing:")],
    ["previewScenario.samplesNonRepeatingLayout", lineOf(invalid, "  - L-Page:")]
  ]) {
    assert.ok(diagnostics.some(diagnostic => diagnostic.code === code && diagnostic.line === line), `${code} at ${line}`);
  }
});

test("ChoiceGroup preserves sample IDs across document and viewport scopes", () => {
  const template = parseMarkVSpec([
    screenHeader.replace("SCR-Questionnaire", "TPL-Questionnaire").replace("type: screen", "type: template").replace("# SCR-", "# TPL-"),
    layout.replace("- L-Interests\n", "- slot: main\n").split("\n### L-Interests")[0],
    "## Slots\n### main",
    elements.split("\n### E-Interest")[0],
    scenarios.split("\n  - L-Interests:")[0]
  ].join("\n\n"));
  const screen = parseMarkVSpec([
    screenHeader,
    ["## Slot: main", "### L-Questions Slot questions", "- stack", "- repeat:", "  - src: ${data.slotQuestions}", "#### Items", "- E-Description"].join("\n"),
    ["## Elements", "### E-Description Text", "- text: ${row.questionContent}"].join("\n"),
    ["## Preview Scenarios", "### ready", "- samples:", "  - L-Questions:", "    - rows: []"].join("\n")
  ].join("\n\n"));
  const composed = composeMarkVSpecTemplate(template, screen);
  assert.deepEqual(composed.diagnostics, []);
  const preview = resolveScenarioComposition(composed, "ready");
  assert.equal(preview.screen.samples[0].rows?.rows.length, 0);
  assert.equal(templatePreviewForComposition(preview)?.sampleOverrides?.["L-Questions"].rows?.rows.length, 4);
  assert.equal(composed.layoutGroups.find(group => group.id === "L-Questions")?.repeat?.src, "${data.questionList}");
  assert.equal(composed.slotContents[0].layoutGroups[0].repeat?.src, "${data.slotQuestions}");

  const otherViewport = [
    "## Layout: mobile",
    "### L-QuestionBody Standalone",
    "- stack",
    "- repeat:",
    "  - src: ${data.mobile}",
    "#### Items",
    "- E-Question"
  ].join("\n");
  const layouts = parseMarkVSpec([screenHeader, layout, otherViewport, elements, scenarios].join("\n\n"));
  assert.equal(layouts.diagnostics.some(diagnostic => diagnostic.code === "repeat.nestedLayout"), false);
});

const panelControllers = [
  ["Tabs", "- items:\n  - Question\n    - panel: L-QuestionBody\n    - active when: ready"],
  ["Accordion", "- items:\n  - Question\n    - panel: L-QuestionBody\n    - open when: ready"],
  ["Disclosure", "- panel: L-QuestionBody\n- open when: ready"]
];

test("controlled panels participate in repeat and candidate validation", () => {
  const controlledLayout = layout.replace("- L-QuestionBody\n", "- E-Controller\n");
  for (const [type, properties] of panelControllers) {
    const controlledElements = `${elements}\n\n### E-Controller ${type}\n- label: Question\n${properties}`;
    const controlledSource = [screenHeader, controlledLayout, controlledElements, scenarios].join("\n\n");
    assert.deepEqual(parseMarkVSpec(controlledSource).diagnostics, [], type);

    const invalidSelection = controlledSource.replace("- multiSelect: true", "- multiSelect: false").replace("- answerId: B", "- answerId: A");
    assert.deepEqual(parseMarkVSpec(invalidSelection).diagnostics.map(item => item.code),
      ["choiceGroup.duplicateOptionId", "choiceGroup.multipleSelected"], type);

    const nested = controlledSource.replace("### L-QuestionBody Question\n- stack", "### L-QuestionBody Question\n- stack\n- repeat:\n  - src: ${data.inner}");
    const diagnostics = parseMarkVSpec(nested).diagnostics;
    assert.deepEqual(diagnostics.map(item => item.code), ["repeat.nestedLayout"], type);
    assert.equal(diagnostics[0].line, lineOf(nested, "  - src: ${data.inner}") - 1, type);
  }
});

test("cycle and normal placements do not create a second controlled panel placement", () => {
  const controller = `${elements}\n\n### E-Controller Disclosure\n- panel: L-QuestionBody\n- open when: ready`;
  const externallyPlaced = layout
    .replace("- L-QuestionBody\n", "- E-Controller\n")
    .replace("- L-Interests\n", "- L-Interests\n- L-QuestionBody\n")
    .replace("### L-QuestionBody Question\n- stack", "### L-QuestionBody Question\n- stack\n- repeat:\n  - src: ${data.inner}");
  const ordinaryPlacement = parseMarkVSpec([screenHeader, externallyPlaced, controller, scenarios].join("\n\n"));
  assert.deepEqual(ordinaryPlacement.diagnostics.map(item => item.severity), ["warning"]);
  assert.match(ordinaryPlacement.diagnostics[0].message, /Preview keeps the normal layout display/u);

  const cycle = layout
    .replace("- L-QuestionBody\n", "- E-Controller\n")
    .replace("- E-Answer\n", "- E-Answer\n- E-Controller\n");
  assert.deepEqual(parseMarkVSpec([screenHeader, cycle, controller, scenarios].join("\n\n")).diagnostics, []);

  const incompleteTabs = controller.replace("E-Controller Disclosure\n- panel: L-QuestionBody\n- open when: ready",
    "E-Controller Tabs\n- items:\n  - Draft");
  assert.deepEqual(parseMarkVSpec([screenHeader, cycle, incompleteTabs, scenarios].join("\n\n")).diagnostics, []);
});

test("controller panel lookup stays inside the current Slot and viewport", () => {
  const controller = `${elements}\n\n### E-Controller Disclosure\n- panel: L-QuestionBody\n- open when: ready`;
  const controlledLayout = layout.replace("- L-QuestionBody\n", "- E-Controller\n");
  const scoped = controlledLayout
    .replace("### L-QuestionBody Question", "## Layout: mobile\n\n### L-QuestionBody Question")
    .replace("### L-Interests Interests", "## Slot: interests\n\n### L-Interests Interests")
    .replace("### L-QuestionBody Question\n- stack", "### L-QuestionBody Question\n- stack\n- repeat:\n  - src: ${data.inner}");
  assert.equal(parseMarkVSpec([screenHeader, scoped, controller, scenarios].join("\n\n")).diagnostics
    .some(diagnostic => diagnostic.code === "repeat.nestedLayout"), false);

  const slotHeader = screenHeader.replace("type: screen\n", "type: screen\ntemplate:\n  id: TPL-Frame\n  src: frame.vspec.md\n");
  const acrossSlots = scoped.replace("## Layout: desktop", "## Slot: questions").replace("## Layout: mobile", "## Slot: panel");
  assert.equal(parseMarkVSpec([slotHeader, acrossSlots, controller, scenarios].join("\n\n")).diagnostics
    .some(diagnostic => diagnostic.code === "repeat.nestedLayout"), false);
  const withinSlot = acrossSlots.replace("## Slot: panel\n\n", "");
  assert.equal(parseMarkVSpec([slotHeader, withinSlot, controller, scenarios].join("\n\n")).diagnostics
    .some(diagnostic => diagnostic.code === "repeat.nestedLayout"), true);
});

test("the same template's Slot default inherits repeat validation", () => {
  const templateHeader = screenHeader.replaceAll("SCR-Questionnaire", "TPL-Questionnaire").replace("type: screen", "type: template");
  const slotLayout = layout.replace("- L-QuestionBody\n", "- slot: body\n");
  const defaults = "## Slots\n### body\n- default: L-QuestionBody";
  const templateSource = [templateHeader, slotLayout, defaults, elements, scenarios].join("\n\n");
  assert.deepEqual(parseMarkVSpec(templateSource).diagnostics, []);

  const invalidSelection = templateSource.replace("- multiSelect: true", "- multiSelect: false").replace("- answerId: B", "- answerId: A");
  assert.deepEqual(parseMarkVSpec(invalidSelection).diagnostics.map(item => item.code),
    ["choiceGroup.duplicateOptionId", "choiceGroup.multipleSelected"]);
  const directChoiceDefault = invalidSelection.replace("- default: L-QuestionBody", "- default: E-Answer");
  assert.deepEqual(parseMarkVSpec(directChoiceDefault).diagnostics.map(item => item.code),
    ["choiceGroup.duplicateOptionId", "choiceGroup.multipleSelected"]);

  const nested = templateSource.replace("### L-QuestionBody Question\n- stack", "### L-QuestionBody Question\n- stack\n- repeat:\n  - src: ${data.inner}");
  const nestedDiagnostics = parseMarkVSpec(nested).diagnostics;
  assert.deepEqual(nestedDiagnostics.map(item => item.code), ["repeat.nestedLayout"]);
  assert.equal(nestedDiagnostics[0].line, lineOf(nested, "  - src: ${data.inner}") - 1);

  const otherViewport = nested.replace("### L-QuestionBody Question", "## Layout: mobile\n\n### L-QuestionBody Question");
  assert.ok(parseMarkVSpec(otherViewport).diagnostics.every(item => item.code !== "repeat.nestedLayout"));
  const cycle = templateSource.replace("- E-Answer\n", "- E-Answer\n- slot: body\n");
  assert.deepEqual(parseMarkVSpec(cycle).diagnostics, []);

  const screen = parseMarkVSpec([
    screenHeader.replace("type: screen", "type: screen\ntemplate:\n  id: TPL-Questionnaire\n  src: questionnaire.vspec.md"),
    ["## Slot: body: desktop", "### L-Explicit", "- stack", "- repeat:", "  - src: ${data.slot}", "#### Items", "- E-Explicit"].join("\n"),
    ["## Elements", "### E-Explicit Text", "- text: ${row.prompt}"].join("\n")
  ].join("\n\n"));
  const composed = composeMarkVSpecTemplate(parseMarkVSpec(templateSource), screen);
  assert.deepEqual(composed.diagnostics, []);
  assert.equal(composed.slotContents[0].layoutGroups[0].repeat?.src, "${data.slot}");
});
