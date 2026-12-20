import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";
import { composeMarkVSpecTemplate } from "../src/project-loader.js";
import { parseMarkVSpec } from "../src/parser.js";
import { readerPlacements } from "../src/reader-placements.js";

const example = (name: string) => readFileSync("../../examples/04-real-world-screens/" + name + ".vspec.md", "utf8");

test("nested and direct controls inherit the actual viewport parent independently of child evaluation (#2501)", () => {
  const source = example("login-basic").replace("- label: Sign in", "- label: Sign in\n- disabled when: offline check");
  const views = readerPlacements(parseMarkVSpec(source));
  assert.ok(views.some(v => v.view.scenario));
  for (const viewport of ["desktop", "mobile"]) {
    const button = (state: string) => views.find(v => v.view.viewport === viewport && v.view.stateName === state && !v.view.scenario)!
      .placements.find(p => p.element.id === "E-SignInButton")!;
    const pending = button("authenticating");
    assert.equal(pending.visibleInPreview, true);
    assert.equal(pending.disabledInPreview, true);
    assert.equal(button("idle").disabledInPreview, false);
    assert.equal(pending.path.some(a => a.layout.id === "L-DesktopActions"), viewport === "desktop");
    const parent = pending.path.find(a => a.disabledInPreview)!;
    assert.equal(parent.layout.id, "L-LoginForm");
    assert.equal(parent.layout.viewport, viewport);
    assert.equal(source.split("\n")[parent.conditions[0].line - 1], "- disabled when: authenticating");
    assert.equal(pending.conditions[0].unevaluated, "unstructured");
    assert.equal(pending.conditions[0].matched, undefined);
    assert.equal(parent.conditions[0].matched, true);
    assert.equal(pending.triggers[0].fromStateMatches, false);
    assert.equal(button("idle").triggers[0].fromStateMatches, true);
  }
});

test("shared action keeps distinct same-label origins, hidden placements and declaration lines (#2499)", () => {
  const source = `---
id: SCR-APPLY
type: screen
title: Apply
---

# SCR-APPLY Apply

## States

- ready*
- failed

## Layout: desktop

### L-Page Page

- stack

#### Items

- E-Send
- E-Retry

## Elements

### E-Send Button

- label: Apply
- visible when: ready
- action: A-Send

### E-Retry Button

- label: Apply
- visible when: failed
- disabled when: \${view.locked}
- action: A-Send

## Actions

### A-Send Apply

#### From
- ready
- failed

#### P1: Process Send
- case: failure
  - state: failed
`;
  const views = readerPlacements(parseMarkVSpec(source));
  assert.equal(views.length, 2);
  for (const { view, placements } of views) {
    assert.equal(placements.length, 2);
    const origins = placements.filter(p => p.triggers.some(t => t.visibleInPreview));
    assert.deepEqual(origins.map(p => p.element.id), [view.stateName === "failed" ? "E-Retry" : "E-Send"]);
    assert.equal(placements[1].conditions[1].unevaluated, "missing-value");
    for (const p of placements) {
      assert.equal(p.triggers[0].actionId, "A-Send");
      assert.equal(source.split("\n")[p.triggers[0].line - 1], "- action: A-Send");
      assert.equal(source.split("\n")[p.item!.location.line - 1], "- " + p.element.id);
      assert.equal(p.triggers[0].fromStateMatches, true);
      assert.equal(p.triggers[0].explicitEvent, undefined);
      assert.equal(p.triggers[0].previewEvent, "click");
    }
  }
});

test("closed and disabled menu items retain their own source and availability", () => {
  const views = readerPlacements(parseMarkVSpec(example("action-menu")));
  const trigger = (state: string) => views.find(v => v.view.stateName === state)!.placements
    .flatMap(p => p.triggers).find(t => t.actionId === "A-DisableAccount")!;
  assert.equal(trigger("menu-closed").visibleInPreview, false);
  assert.equal(trigger("menu-open").disabledInPreview, false);
  assert.equal(trigger("menu-open-locked").visibleInPreview, true);
  assert.equal(trigger("menu-open-locked").disabledInPreview, true);
});

test("presentation panels retain the disabled layout path even though they have no visible marker", () => {
  const spec = parseMarkVSpec(readFileSync("../../examples/02-states/presentation-panel.vspec.md", "utf8"));
  const field = readerPlacements(spec).find(v => v.view.stateName === "saving")!.placements
    .find(p => p.element.id === "E-FirstNameInput")!;
  assert.deepEqual(field.path.map(x => x.layout.id), ["L-Page", "L-ProfileForm", "P-NameFields"]);
  assert.ok(field.visibleInPreview && field.disabledInPreview);
});

test("slot defaults are placed at the template slot with their original declaration", () => {
  const source = (name: string) => parseMarkVSpec(readFileSync("../../examples/05-reuse/" + name + ".vspec.md", "utf8"));
  const composed = composeMarkVSpecTemplate(source("template-shell"), source("default-slot-page"));
  const empty = readerPlacements(composed)[0].placements.find(p => p.element.id === "E-EmptySlotMessage")!;
  assert.equal(empty.element.documentRole, "template");
  assert.equal(empty.item?.type, "slot");
  assert.equal(empty.visibleInPreview, true);
});

test("scenario replacements preserve original placements without advertising replaced triggers", () => {
  const text = readFileSync("../../examples/03-actions/display-effects.vspec.md", "utf8")
    .replace("target: L-MessageArea\n    - element: E-FormBanner", "target: E-SubmitButton\n    - element: E-FormBanner");
  const views = readerPlacements(parseMarkVSpec(text));
  const uses = (title: string) => views.find(v => v.view.title === title)!.placements;
  const before = uses("idle-field-error").find(p => p.element.id === "E-SubmitButton")!;
  assert.ok(before.visibleInPreview);
  const after = uses("idle-layout-element");
  const original = after.find(p => p.element.id === "E-SubmitButton")!;
  assert.equal(original.triggers[0].visibleInPreview, false);
  const replacement = after.find(p => p.element.id === "E-FormBanner")!;
  assert.equal(replacement.display?.target, "E-SubmitButton");
  assert.equal(original.replacedBy, replacement.display);
  assert.equal(replacement.visibleInPreview, true);
  const dialog = uses("idle-dialog").filter(p => p.display?.element === "E-DeleteDialog");
  assert.deepEqual(dialog.map(p => p.element.id), ["E-DeleteDialog", "E-CancelDeleteButton", "E-ConfirmDeleteButton"]);
});

test("tab selection is by occurrence, and normally placed panels appear only at the declared placement", () => {
  const same = example("tabs-settings").replace("  - Billing\n", "  - Profile\n");
  for (const { view, placements } of readerPlacements(parseMarkVSpec(same))) {
    if (view.scenario) continue;
    const headings = placements.filter(p => p.element.id.endsWith("Heading") && p.visibleInPreview);
    assert.deepEqual(headings.map(p => p.element.id), [view.stateName === "profile-tab" ? "E-ProfileHeading" : "E-BillingHeading"]);
  }
  const both = same.replace("- E-SettingsTabs\n", "- E-SettingsTabs\n- L-ProfilePanel\n");
  for (const { placements } of readerPlacements(parseMarkVSpec(both))) {
    const headings = placements.filter(p => p.element.id === "E-ProfileHeading");
    assert.equal(headings.length, 1);
    assert.equal(headings[0].path.at(-1)?.controller, undefined);
  }
});

test("one scenario effect reaches both occurrences of the same target; static dialogs also own button placements", () => {
  const text = readFileSync("../../examples/03-actions/display-effects.vspec.md", "utf8")
    .replace("- L-MessageArea\n", "- L-MessageArea\n- L-MessageArea\n- E-DeleteDialog\n");
  const views = readerPlacements(parseMarkVSpec(text));
  const inserted = views.find(v => v.view.title === "idle-layout-element")!.placements
    .filter(p => p.element.id === "E-FormBanner" && p.visibleInPreview);
  assert.equal(inserted.length, 2);
  assert.notEqual(inserted[0].path.at(-1)?.item?.location.line, inserted[1].path.at(-1)?.item?.location.line);
  const controls = views.find(v => !v.view.scenario)!.placements.filter(p =>
    p.triggers.some(t => t.actionId === "A-CloseDeleteDialog" && t.visibleInPreview));
  assert.deepEqual(controls.map(p => p.element.id), ["E-CancelDeleteButton", "E-ConfirmDeleteButton"]);
});

test("empty partial hosts keep every insertion path even under a hidden or disabled parent", () => {
  const read = (name: string) => readFileSync("../../examples/05-reuse/" + name + ".vspec.md", "utf8");
  const screen = parseMarkVSpec(read("profile-page-with-template")
    .replace("- L-ProfileSummaryHost\n", "- L-ProfileSummaryHost\n- L-Extra\n")
    .replace("### L2:L-ProfileSummaryHost", `### L-Extra Extra

- stack
- hidden when: idle
- disabled when: fetching

#### Items

- L-ProfileSummaryHost

### L2:L-ProfileSummaryHost`));
  const composed = composeMarkVSpecTemplate(parseMarkVSpec(read("template-shell")), screen);
  const views = readerPlacements(composed);
  const idle = views.find(v => v.view.stateName === "idle")!;
  assert.deepEqual(idle.hosts.map(h => h.at(-1)?.visibleInPreview), [true, false]);
  const fetching = views.find(v => v.view.stateName === "fetching")!;
  assert.deepEqual(fetching.hosts.map(h => h.some(p => p.disabledInPreview)), [false, true]);
});

test("replacing a parent clears earlier child payloads and prevents later use of removed targets", () => {
  const source = readFileSync("../../examples/03-actions/display-effects.vspec.md", "utf8")
    .replace("- element: E-SavedToast", "- target: L-Page\n    - element: E-SaveButton");
  for (const order of [
    ["A-Submit.P1.missing-form-data", "A-SaveDraft.P1.saved"],
    ["A-SaveDraft.P1.saved", "A-Submit.P1.missing-form-data"]
  ]) {
    const text = source.replace("  - A-Submit.P1.missing-form-data", order.map(c => "  - " + c).join("\n"));
    const view = readerPlacements(parseMarkVSpec(text)).find(v => v.view.title === "idle-layout-element")!;
    assert.deepEqual(view.placements.filter(p => p.visibleInPreview).map(p => p.element.id), ["E-SaveButton"]);
    const banner = view.placements.find(p => p.element.id === "E-FormBanner");
    if (order[0].includes("Submit")) assert.equal(banner?.replacedBy?.target, "L-Page");
    else assert.equal(banner, undefined);
  }
});

test("accordion labels and detached dialog controls reflect the actual preview, retaining parent conditions", () => {
  const same = example("accordion-disclosure").replace("  - Saved filters\n", "  - Advanced filters\n");
  const first = readerPlacements(parseMarkVSpec(same))[0];
  assert.ok(first.placements.some(p => p.element.id === "E-SavedFilterName" && p.visibleInPreview));
  const text = readFileSync("../../examples/03-actions/display-effects.vspec.md", "utf8")
    .replace("- stack", "- stack\n- disabled when: idle")
    .replace("- L-MessageArea\n", "- L-MessageArea\n- E-DeleteDialog\n");
  const buttons = readerPlacements(parseMarkVSpec(text)).find(v => !v.view.scenario)!.placements.filter(p => p.dialog);
  assert.equal(buttons.length, 2);
  assert.ok(buttons.every(p => p.parentDisabled && !p.disabledInPreview && p.visibleInPreview));
});
