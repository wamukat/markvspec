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
  for (const control of $("figure .control-text")) {
    const row = $(control).closest(".mm-element-wrap").find(".mm-annotation-row").first();
    const key = row.find("button[popovertarget]");
    assert.equal(key.length,1,$(control).attr("data-mm-id"));
    const spec = $(row.find("a").attr("href")!).closest("tr");
    assert.ok(spec.text().includes($(control).attr("data-mm-id")!));
    assert.equal(spec.find("td:first-child a").first().text().split(" ")[0],key.text());
    assert.ok($("#"+key.attr("popovertarget")).text().includes($(control).attr("data-mm-id")!));
  }
  return $;
}

function details($: Awaited<ReturnType<typeof render>>, id:string, index=0) {
  const marker = $('figure [data-mm-id="E-' + id + '"]').eq(index).closest(".mm-element-wrap").find(".mm-annotation-row a");
  return $(marker.attr("href")!).closest("tr").text();
}

test("every toast drawing preserves the complete reference separately from its placeholder", async () => {
  const $ = await render(example("03-actions/toast-feedback"));
  const controls = $('figure [data-mm-id="E-DisplayNameInput"]');
  assert.equal(controls.length,4);
  for (const node of controls) {
    assert.match($(node).text(),/Input · Not evaluated Placeholder Taylor Stone/u);
    assert.match(details($,"DisplayNameInput",controls.index(node)),/Reference E-DisplayNameInput.value.*Placeholder Taylor Stone/u);
  }
});

test("dates, files and each multi-select option are readable without browser UI", async () => {
  const $ = await render(example("04-real-world-screens/profile-edit-rich"));
  for (const node of $("figure.drawing")) {
    const field = (id: string) => $(node).find('[data-mm-id="E-' + id + '"]');
    assert.match(field("StartDate").text(), /Initial value 2026-06-01/u);
    assert.match(field("RequestedDate").text(), /Initial value 2026-06-15/u);
    assert.match(details($,"AvatarUpload"), /File selection unspecifiedHint PNG or JPEG, up to 2 MB\./u);
    assert.deepEqual(field("InterestsSelect").find(".field-option .control-line").toArray().map(n => $(n).text()),
      ["Selected Accessibility", "Selected Analytics", "Not selected Automation", "Not selected Customer support"]);
  }
});

test("distinguish applied scenario samples and unmatched select values", async () => {
  const $ = await render(example("02-states/source-kind-metadata"));
  assert.match($('figure [data-mm-id="E-EmailInput"]').text(), /Example value taylor@example.com/u);
  assert.match(details($,"RoleSelect",-1),
    /Value member.*Not selected MemberNot selected AdministratorSample not applied administrator/u);
});

test("a missing value never selects the first option, and long Japanese samples remain text", async () => {
  const value = "あ安全な値".repeat(40) + "<img src=x onerror=alert(1)>";
  const $ = await render(example("02-states/source-kind-metadata")
    .replace("locale: en","locale: ja").replace("- value: member\n  - kind: data\n  - source: ${data.member.role}\n","")
    .replace("taylor@example.com", value));
  assert.equal($("figure img").length,0);
  assert.equal($('figure [data-mm-id="E-EmailInput"] bdi').first().text(), value);
  assert.match(details($,"RoleSelect",-1), /値の指定なし選択不明候補 Member候補 Administrator/u);
});

test("static controls follow the composed template and embedded partial", async () => {
  const $ = await render(example("05-reuse/profile-page-with-template"), new Map([
    ["template-shell.vspec.md",example("05-reuse/template-shell")],
    ["profile-summary.partial.vspec.md",example("05-reuse/profile-summary.partial").replace("E-ProfileEmail Text","E-ProfileEmail Input")]
  ]));
  assert.match($('figure [data-mm-id="E-LanguageSelect"]').text(),/Initial value English/u);
  assert.match($('figure .mm-partial-preview [data-mm-id="E-ProfileEmail"]').text(),/Sample jane@example.com/u);
});

test("a reference alone leaves choices unresolved, and a missing initial switch differs from false", async () => {
  const profile = example("04-real-world-screens/profile-edit-rich").replace("- initial value: Accessibility, Analytics", "");
  const $ = await render(profile.replace("- initial value: true", ""));
  const choices = $('figure [data-mm-id="E-InterestsSelect"]').first().text();
  assert.match(choices,/Selection unknown.*Option Accessibility/u);
  assert.match(details($,"InterestsSelect"),/Reference \$\{data.interests\}/u);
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
  assert.match(details($,"CheckboxMissing",-1), /Sample not applied true/u);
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

  assert.match(details($,"File",1), /File selection unspecified.*Example value \(not applied to file selection\) File-draft.pdf/u);
  assert.match(details($,"DisplayNameInput",1),/Initial value 24\/12.*Sample not applied 25\/12/u);
  assert.match(details($,"Copy",1),/Reference E-DisplayNameInput.valueResolved value 24\/12/u);
});

test("handoff markers open the corresponding printed row without exposing closed options", async () => {
  const $ = await render(example("03-actions/form-submit-flow"));
  for (const node of $("figure.drawing")) {
    const plan = $(node).find('[data-mm-id="E-PlanSelect"]').parent();
    assert.match(plan.text(), /Select.*Standard/u);
    assert.doesNotMatch(plan.text(), /Enterprise/u);
    const key = plan.find("button[popovertarget]");
    assert.equal(key.text(),"3");
    const details = $("#" + key.attr("popovertarget"));
    assert.match(details.text(),/E-PlanSelect.*Enterprise/u);
    const row = $(plan.find("a").attr("href")!).closest("tr");
    assert.match(row.text(), /E-PlanSelect.*Enterprise/u);
    assert.equal(row.text().includes("disabled"), $(node).find("figcaption").text().includes(" · submitting · "));
  }
});

test("password values stay masked in the drawing, its table and its popover", async () => {
  const $ = await render(example("03-actions/form-submit-flow")
    .replace("- placeholder: user@example.com", "- type: password\n- initial value: sensitive"));
  assert.doesNotMatch($("figure,.field-panel").text(),/sensitive/u);
  assert.doesNotMatch(details($,"EmailInput"),/sensitive/u);
  assert.match(details($,"EmailInput"),/Masked/u);
});

test("empty, literal dash and omitted choices have different representations", async () => {
  const original = example("03-actions/form-submit-flow");
  const empty = await render(original.replace("initial value: Standard",'initial value: ""'));
  assert.match(details(empty,"PlanSelect"),/Initial value Empty string/u);
  const dash = await render(original.replaceAll("Standard", "-"));
  assert.match(details(dash,"PlanSelect"),/Selected -/u);
  const none = await render(original.replace(/- initial value: Standard[^#]*/u,""));
  assert.match(details(none,"PlanSelect"),/Value unspecifiedNo options listed/u);
});


test("two placements lead to distinct rows and panels for the same definition", async () => {
  const $ = await render(example("03-actions/form-submit-flow")
    .replace('- "Email": E-EmailInput', '$&\n- "Email2": E-EmailInput'));
  const keys = $("figure").first().find(".mm-element-wrap-input .field-open");
  assert.deepEqual(keys.toArray().map(k => $(k).text()),["2·1","2·2"]);
  assert.notEqual(keys.first().attr("popovertarget"),keys.last().attr("popovertarget"));
});

test("declared and scenario samples never replace an unresolved display reference", async () => {
  const source = example("08-contracts/decisions") + `

## Preview Scenarios

### example

- state: editing
- samples:
  - E-Name: From scenario
`;
  const $ = await render(source);
  assert.equal($("figure.drawing").length,3);
  for (const fig of $("figure.drawing")) {
    const control = $(fig).find('[data-mm-id="E-Name"]');
    assert.match(control.text(),/Not evaluated/u);
    assert.doesNotMatch(control.text(),/Example only|From scenario/u);
    const wrap = control.closest(".mm-element-wrap");
    const panel = $("#" + wrap.find(".field-open").attr("popovertarget"));
    const row = $(wrap.find("a").attr("href")!).closest("tr");
    for (const item of [panel,row]) {
      assert.match(item.text(), /Declared sample not applied Example only/u);
      assert.equal(item.text().includes("From scenario"),$(fig).text().includes("Example example"));
    }
  }
  const secret = await render(source.replace("- sample: Example only","- type: password\n- sample: Example only"));
  assert.doesNotMatch(secret("figure,.field-panel").text(),/Example only|From scenario/u);
  assert.doesNotMatch(details(secret,"Name"),/Example only/u);
});

test("handoff illustrates repeat choices and row selection with separate static details", async () => {
  const $ = await render(example("08-contracts/repeated-questions"));
  assert.equal($("figure form").length, 0);
  const figure = (name: string) => $("figure.drawing").filter((_, node) =>
    $(node).find("figcaption").text().includes("Example " + name)).first();
  const groups = (name: string) => figure(name).find('[data-mm-id="E-Answer"]');
  const mixed = groups("questions-mixed");
  assert.equal(mixed.length, 2);
  assert.equal(mixed.eq(0).find(".field-option-radio").length, 2);
  assert.equal(mixed.eq(1).find(".field-option").length, 5);
  assert.equal(mixed.eq(1).find(".field-check.on").length, 2);
  assert.deepEqual(mixed.eq(1).find(".field-option").filter((_, node) => $(node).text().includes("Library"))
    .toArray().map(node => $(node).find(".field-check").hasClass("on")), [false, true]);
  const spec = (control: typeof mixed) => $(control.closest(".mm-element-wrap").find(".mm-annotation-row a").attr("href")!).closest("tr").text();
  assert.match(spec(mixed.eq(0)), /Single selection.*multiple when.*multiSelect.*Option ID A/u);
  assert.match(spec(mixed.eq(1)), /Multiple selection.*options\.src.*answerOptions.*Option ID C/u);
  const unknown = groups("unknown-values");
  assert.match(unknown.eq(0).text(), /Selection mode not evaluated.*Selection not evaluated Reading.*Not selected Walking/u);
  assert.equal(unknown.eq(0).find(".field-check").length, 0);
  assert.match(unknown.eq(1).text(), /Single selection.*No options/u);
  const interests = figure("unknown-values").find('[data-mm-id="E-InterestCheckbox"]');
  assert.match(interests.eq(0).text(), /Gardening.*Selection not evaluated/u);
  assert.match(interests.eq(1).text(), /Photography.*Not selected/u);
  assert.match(spec(interests.eq(0)), /checked.*row\.selected.*Selection not evaluated/u);
  assert.match(figure("unspecified-lists").text(), /rows not supplied/u);
  assert.equal(groups("none").length, 0);

  const ja = await render(example("08-contracts/repeated-questions-ja"));
  assert.equal(ja("figure form").length, 0);
  assert.match(ja('figure [data-mm-id="E-Answer"]').text(), /複数選択.*選択方式は未評価/us);
  assert.match(ja("figure").text(), /選択状態は未評価/u);
});
