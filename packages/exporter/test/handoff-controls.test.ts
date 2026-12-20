import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";
import { parseMarkVSpec, renderMarkVSpecHtml } from "@markvspec/core";
import { load } from "cheerio";
import { exportHandoff } from "../src/index.js";

const example = (path: string) => readFileSync("../../examples/" + path + ".vspec.md", "utf8");

async function render(text: string, sources = new Map<string,string>()) {
  const entry = "screen.vspec.md";
  const result = await exportHandoff({entry, sources: sources.set(entry,text)}, "html");
  assert.ok(result.ok, JSON.stringify(result.diagnostics));
  const $ = load(new TextDecoder().decode(result.bytes));
  assert.equal($("figure input,figure select,figure textarea").length, 0);
  return $;
}

test("every toast drawing preserves the complete reference separately from its placeholder", async () => {
  const $ = await render(example("03-actions/toast-feedback"));
  const controls = $('figure [data-mm-id="E-DisplayNameInput"]');
  assert.equal(controls.length,4);
  for (const node of controls) {
    assert.deepEqual($(node).children().toArray().map(n => $(n).text()),
      ["Reference E-DisplayNameInput.value", "Placeholder Taylor Stone"]);
  }
});

test("dates, files and each multi-select option are readable without browser UI", async () => {
  const $ = await render(example("04-real-world-screens/profile-edit-rich"));
  for (const node of $("figure.drawing")) {
    const field = (id: string) => $(node).find('[data-mm-id="E-' + id + '"]');
    assert.match(field("StartDate").text(), /Initial value 2026-06-01/u);
    assert.match(field("RequestedDate").text(), /Initial value 2026-06-15/u);
    assert.match(field("AvatarUpload").text(), /File selection unspecifiedHint PNG or JPEG, up to 2 MB\./u);
    assert.deepEqual(field("InterestsSelect").children().slice(-4).toArray().map(n => $(n).text()),
      ["Selected Accessibility", "Selected Analytics", "Not selected Automation", "Not selected Customer support"]);
  }
});

test("distinguish applied scenario samples and unmatched select values", async () => {
  const $ = await render(example("02-states/source-kind-metadata"));
  assert.match($('figure [data-mm-id="E-EmailInput"]').text(), /Example value taylor@example.com/u);
  assert.match($('figure [data-mm-id="E-RoleSelect"]').text(),
    /Value memberNot selected MemberNot selected AdministratorSample not applied administrator/u);
});

test("a missing value never selects the first option, and long Japanese samples remain text", async () => {
  const value = "あ安全な値".repeat(40) + "<img src=x onerror=alert(1)>";
  const $ = await render(example("02-states/source-kind-metadata")
    .replace("locale: en","locale: ja").replace("- value: member\n  - kind: data\n  - source: ${data.member.role}\n","")
    .replace("taylor@example.com", value));
  assert.equal($("figure img").length,0);
  assert.equal($('figure [data-mm-id="E-EmailInput"] bdi').first().text(), value);
  assert.match($('figure [data-mm-id="E-RoleSelect"]').text(), /値の指定なし候補 Member候補 Administrator/u);
});

test("static controls follow the composed template and embedded partial", async () => {
  const $ = await render(example("05-reuse/profile-page-with-template"), new Map([
    ["template-shell.vspec.md",example("05-reuse/template-shell")],
    ["profile-summary.partial.vspec.md",example("05-reuse/profile-summary.partial").replace("E-ProfileEmail Text","E-ProfileEmail Input")]
  ]));
  assert.match($('figure [data-mm-id="E-LanguageSelect"]').text(),/Selected English/u);
  assert.match($('figure .mm-partial-preview [data-mm-id="E-ProfileEmail"]').text(),/Sample jane@example.com/u);
});

test("a reference alone leaves choices unresolved, and a missing initial switch differs from false", async () => {
  const profile = example("04-real-world-screens/profile-edit-rich").replace("- initial value: Accessibility, Analytics", "");
  const $ = await render(profile.replace("- initial value: true", ""));
  const choices = $('figure [data-mm-id="E-InterestsSelect"]').first().text();
  assert.match(choices,/Reference \$\{data.interests\}Option Accessibility/u);
  assert.doesNotMatch(choices,/selected/iu);
  assert.match($('figure [data-mm-id="E-EmailSwitch"]').text(),/Initial selection unspecified/u);
  const off = await render(profile.replace("- initial value: true", "- initial value: false"));
  assert.match(off('figure [data-mm-id="E-EmailSwitch"]').text(),/Not selected/u);
});

test("checkbox and switch declarations take priority over initial state, not their submitted value or sample", async () => {
  const variants = [
    ["Bare", "- checked", true],
    ["True", "- checked: true\n- initial value: false", true],
    ["False", "- checked: false\n- initial value: true", false],
    ["Fallback", "- initial value: true", true],
    ["Missing", "", undefined]
  ] as const;
  const controls = ["Checkbox", "Switch"].flatMap(type => variants.map(([suffix, declaration, expected]) =>
    ({id: "E-" + type + suffix, type, declaration, expected})));
  const text = `---
id: SCR-CHOICES
type: screen
title: Choices
locale: en
---

# SCR-CHOICES Choices

## States

- idle*

## Layout: desktop

### L-Choices Choices

- stack

#### Items

${controls.map(c => "- " + c.id).join("\n")}

## Elements

${controls.map(c => "### " + c.id + " " + c.type + "\n\n- label: Flag\n- value: true\n" + c.declaration).join("\n\n")}

## Preview Scenarios

### draft

- state: idle
- samples:
  - E-CheckboxMissing: true
  - E-SwitchTrue: false
`;
  const $ = await render(text);
  const preview = load(renderMarkVSpecHtml(parseMarkVSpec(text)));
  assert.equal($("figure.drawing").length,2);
  for (const {id,expected} of controls) {
    const selector = '[data-mm-id="' + id + '"]';
    assert.equal(preview(selector + ' input').is("[checked]"), expected === true, id);
    for (const figure of $("figure.drawing")) {
      const lines = $(figure).find(selector + ' b').toArray().map(node => $(node).text());
      assert.ok(lines.includes(expected === undefined ? "Initial selection unspecified" : expected ? "Selected" : "Not selected"),id);
    }
  }
  assert.match($('figure [data-mm-id="E-CheckboxMissing"]').last().text(), /Sample not applied true/u);
});

test("file samples are not selections, and a copied initial value is a resolved reference", async () => {
  const text = example("03-actions/toast-feedback")
    .replace("- E-SaveButton\n", "- E-SaveButton\n- E-File\n- E-Copy\n")
    .replace("- value: E-DisplayNameInput.value", "- initial value: 24/12")
    .replace("## Elements", `## Elements

### E-File FileInput

- label: Upload
- hint: Attach PDF

### E-Copy Input

- source: element
- value: E-DisplayNameInput.value`)
    .replace("### idle-saved-toast\n\n- state: idle", `### idle-saved-toast

- state: idle
- samples:
  - E-File: File-draft.pdf
  - E-DisplayNameInput: 25/12`);
  const $ = await render(text);
  const view = $("figure.drawing").eq(1);
  assert.match(view.find('[data-mm-id="E-File"]').text(), /File selection unspecifiedExample value \(not applied to file selection\) File-draft.pdf/u);
  assert.match(view.find('[data-mm-id="E-DisplayNameInput"]').text(),/Initial value 24\/12.*Sample not applied 25\/12/u);
  assert.match(view.find('[data-mm-id="E-Copy"]').text(),/Reference E-DisplayNameInput.valueResolved value 24\/12/u);
});
