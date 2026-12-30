import assert from "node:assert/strict";
import test from "node:test";
import { parseFragment, serialize, type DefaultTreeAdapterMap } from "parse5";
import {
  composeMarkVSpecTemplate,
  computeMarkVSpecRenderInvalidation,
  parseMarkVSpec,
  renderMarkVSpecHtml
} from "../src/index.js";

const questionScreen = `---
id: SCR-QUESTION-ROWS
type: screen
title: Question rows
---

# SCR-QUESTION-ROWS Question rows

## States

- ready*

## Layout: mobile

### L-Page Page

- stack

#### Items

- L-Questions
- L-SecondPlacement
- L-Interests
- E-Confirm

### L-SecondPlacement Second placement

- stack

#### Items

- L-Questions

### L-Questions Questions

- stack
- repeat:
  - src: \${data.questions}

#### Items

- L-QuestionContent

### L-QuestionContent Question content

- stack

#### Items

- E-Question
- E-Required
- E-Answer

### L-Interests Interests

- stack
- repeat:
  - src: \${data.interests}

#### Items

- E-Interest

## Elements

### E-Question Text

- text: \${row.prompt}

### E-Required Badge

- label: Required
- visible when: \${row.required} = "1"

### E-Answer ChoiceGroup

- multiple when: \${row.multi}
- options:
  - src: \${row.answers}
  - label: caption
  - value: id
  - selected: checked

### E-Interest Checkbox

- label: \${row.name}
- checked: \${row.checked}

### E-Confirm Button

- label: Confirm
`;

function questionRow(prompt: string, required: string, multi: boolean, ids: string[]) {
  const options = ids.map((id, index) => `
          - row:
            - id: ${id}
            - caption: Answer
            - checked: ${multi ? index < 2 : index === 0}`).join("");
  return `
      - row:
        - prompt: ${prompt}
        - required: ${required}
        - multi: ${multi}
${options ? `        - answers:${options}` : "        - answers: []"}`;
}

function scenario(questions: string) {
  return `\n## Preview Scenarios

### rows

- state: ready
- samples:
  - L-Questions:
    - rows:${questions || " []"}
  - L-Interests:
    - rows:
      - row:
        - name: Hiking
        - checked: false
      - row:
        - name: Unknown interest
`;
}

type HtmlNode = DefaultTreeAdapterMap["node"];
type HtmlElement = DefaultTreeAdapterMap["element"];

function nodes(node: HtmlNode, match: (node: HtmlElement) => boolean): HtmlElement[] {
  return [
    ...("attrs" in node && match(node) ? [node] : []),
    ...("childNodes" in node ? node.childNodes.flatMap((child) => nodes(child, match)) : [])
  ];
}

function attr(node: HtmlElement, name: string) {
  return node.attrs.find((attribute) => attribute.name === name)?.value;
}

function renderQuestions(questions: string) {
  const result = parseMarkVSpec(questionScreen + scenario(questions));
  const sampleOverrides = Object.fromEntries((result.previewScenarios[0]?.samples ?? []).map((sample) => [sample.elementId, sample]));
  const html = renderMarkVSpecHtml(result, { includeStyles: false, sampleOverrides });
  return { result, html, dom: parseFragment(html) };
}

test("draws typed repeat rows and owns the radio group independently at each placement", () => {
  const one = questionRow("First", '"1"', false, ["a", "b"]);
  const two = questionRow("Second", "1", false, ["a", "b"]);
  const multi = questionRow("Third", '"0"', true, ["a", "b", "c", "d", "e"]);
  const { html, dom, result } = renderQuestions(one + two + multi);
  assert.deepEqual(result.diagnostics, []);
  const choiceGroups = nodes(dom, node => attr(node, "data-mm-id") === "E-Answer");
  assert.deepEqual(choiceGroups.map((group) => attr(group, "data-mm-choice-mode")), [
    "single", "single", "multiple", "single", "single", "multiple"
  ]);
  assert.equal(new Set(choiceGroups.map((group) => group.parentNode)).size, 6);
  for (const group of choiceGroups) assert.equal(group.parentNode?.nodeName, "form");
  const inputs = (group: HtmlElement) => nodes(group, node => node.tagName === "input");
  const first = choiceGroups[0];
  assert.ok(first);
  assert.deepEqual(inputs(first).map((input) => [attr(input, "type"), attr(input, "value"), attr(input, "checked")]), [
    ["radio", "a", ""], ["radio", "b", undefined]
  ]);
  const group = choiceGroups[2];
  assert.ok(group);
  assert.deepEqual(inputs(group).map((input) => attr(input, "value")), ["a", "b", "c", "d", "e"]);
  assert.equal(inputs(group).filter((input) => attr(input, "checked") !== undefined).length, 2);
  assert.equal(nodes(dom, node => attr(node, "data-mm-id") === "E-Required").length, 2);
  const keys = nodes(dom, node => attr(node, "data-mm-placement") !== undefined)
    .map((node) => attr(node, "data-mm-placement"));
  assert.ok(keys.length > 0);
  assert.equal(new Set(keys).size, keys.length);
  const interests = nodes(dom, node => attr(node, "data-mm-id") === "E-Interest");
  assert.equal(interests.length, 2);
  assert.equal(nodes(interests[0]!, node => node.tagName === "input")[0]?.attrs.some(({ name }) => name === "checked"), false);
  assert.match(serialize(interests[1]!), /selection not evaluated/);
  assert.match(html, /Hiking/);
});

test("renders precise row numbers alongside strings and unevaluated samples", () => {
  const prompts = [
    "9007199254740991", "9007199254740992", "9007199254740993", "-9007199254740993",
    "9007199254740993.25", '"009007199254740993"', "A question", "false"
  ];
  const rows = prompts.map(prompt => questionRow(prompt, '"0"', false, []));
  rows.push(questionRow("[]", '"0"', false, []));
  rows.push(questionRow("Missing", '"0"', false, []).replace("        - prompt: Missing\n", ""));
  const { dom } = renderQuestions(rows.join(""));
  const displayed = nodes(dom, node => attr(node, "data-mm-id") === "E-Question").map(node => serialize(node));
  const expected = [
    "9007199254740991", "9007199254740992", "9007199254740993", "-9007199254740993",
    "9007199254740993.25", "009007199254740993", "A question", "false",
    "[value not evaluated]", "[value not evaluated]"
  ];
  assert.deepEqual(displayed, [...expected, ...expected]);
});

test("redraws after reducing, reordering or clearing rows and distinguishes zero rows from no sample", () => {
  const one = questionRow("First", '"1"', false, ["a"]);
  const two = questionRow("Second", '"0"', false, []);
  const before = renderQuestions(one + two).html;
  assert.equal((before.match(/>First</gu) ?? []).length, 2);
  const after = renderQuestions(two + one).html;
  assert.ok(after.indexOf(">Second<") < after.indexOf(">First<"));
  const fewer = renderQuestions(two).html;
  assert.doesNotMatch(fewer, />First<|type="radio"|>Answer</);
  const empty = renderQuestions("").html;
  assert.doesNotMatch(empty, /data-mm-id="L-Questions"|data-mm-id="E-Answer"|rows not supplied/);
  assert.match(empty, />Confirm<\/button>/);
  const unsampled = renderMarkVSpecHtml(parseMarkVSpec(questionScreen), { includeStyles: false });
  assert.match(unsampled, /Questions \[rows not supplied\]/);
  assert.doesNotMatch(unsampled, /data-mm-id="E-Answer"/);

  const invalidation = computeMarkVSpecRenderInvalidation(questionScreen + scenario(one + two), questionScreen + scenario(two));
  assert.equal(invalidation.requiresFullRender, true);
  const labelUpdate = computeMarkVSpecRenderInvalidation(questionScreen, questionScreen.replace("label: Confirm", "label: Review"));
  assert.equal(labelUpdate.requiresFullRender, true);
});

test("shows known candidates without choosing a selection mode when multi is absent", () => {
  const question = questionRow('""', '"1"', false, ["a"]).replace("        - multi: false\n", "");
  const { html } = renderQuestions(question);
  assert.match(html, /data-mm-choice-mode="unknown"/);
  assert.match(html, /selection mode not evaluated/);
  assert.match(html, /Answer <span[^>]+>Selected/);
  assert.match(html, /data-mm-id="E-Question"><\/span>/);
  assert.doesNotMatch(html, /type="radio"/);
});

test("resolves a template repeat and a viewport-specific slot repeat in their own samples", () => {
  const templateSource = questionScreen
    .replaceAll("SCR-QUESTION-ROWS", "TPL-QUESTION-ROWS")
    .replace("type: screen", "type: template")
    .replace("- L-SecondPlacement\n- L-Interests\n- E-Confirm", "- slot: content")
    .replace(/### L-SecondPlacement[\s\S]*?(?=### L-Questions)/u, "")
    .replace(/### L-Interests[\s\S]*?(?=## Elements)/u, "## Slots\n\n### content Content\n\n")
    .replace(/### E-Interest[\s\S]*$/u, "");
  const hostSource = `---
id: SCR-REPEAT-SLOT
type: screen
title: Repeat slot
template:
  id: TPL-QUESTION-ROWS
  src: template.vspec.md
---

# SCR-REPEAT-SLOT Repeat slot

## Slot: content: mobile

### L-SlotQuestions Mobile slot questions

- stack
- repeat:
  - src: \${data.slotQuestions}

#### Items

- E-SlotQuestion

## Slot: content: desktop

### L-SlotQuestions Desktop slot questions

- stack

#### Items

- E-Desktop

## Elements

### E-SlotQuestion Text

- text: \${row.prompt}

### E-Desktop Text

- text: Desktop only
`;
  const template = parseMarkVSpec(templateSource + scenario(questionRow("Template row", '"0"', false, ["a"]))
    .replace(/  - L-Interests:[\s\S]*$/u, ""));
  const screen = parseMarkVSpec(hostSource);
  const composed = composeMarkVSpecTemplate(template, screen);
  const templateSample = template.previewScenarios[0]?.samples[0];
  assert.ok(templateSample);
  const screenSample = { ...templateSample, elementId: "L-SlotQuestions", rows: templateSample.rows && {
    ...templateSample.rows,
    rows: templateSample.rows.rows.map((row) => ({ ...row, values: { ...row.values, prompt: "Slot row" } }))
  }};
  const html = renderMarkVSpecHtml(composed, { includeStyles: false, viewport: "mobile",
    sampleOverrides: { [screenSample.elementId]: screenSample },
    templatePreview: { state: "ready", stateNames: new Set(["ready"]), sampleOverrides: { [templateSample.elementId]: templateSample } }
  });
  assert.match(html, />Template row<.*>Slot row</u);
  assert.match(html, /data-mm-render-key="slot-content:content:mobile:L-SlotQuestions" data-mm-placement="\d+"/u);
  assert.doesNotMatch(html, /Desktop only/);
});
