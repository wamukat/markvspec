import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";
import { composeMarkVSpecTemplate } from "../src/project-loader.js";
import { parseMarkVSpec } from "../src/parser.js";
import { documentDisplayRenderer, renderMarkVSpecHtml } from "../src/renderer.js";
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
  const source = (name: string) => readFileSync("../../examples/05-reuse/" + name + ".vspec.md", "utf8");
  for (const suffix of ["", "\n## Slot: content\n"]) {
    const composed = composeMarkVSpecTemplate(parseMarkVSpec(source("template-shell")),
      parseMarkVSpec(source("default-slot-page") + suffix));
    const empty = readerPlacements(composed)[0].placements.find(p => p.element.id === "E-EmptySlotMessage")!;
    assert.equal(empty.element.documentRole, "template");
    assert.equal(empty.item?.type, "slot");
    assert.equal(empty.visibleInPreview, true);
    assert.match(renderMarkVSpecHtml(composed), /data-mm-id="E-EmptySlotMessage"/u);
  }
});

test("element replacements suppress the original action only at their destination", () => {
  const spec = parseMarkVSpec(readFileSync("../../examples/03-actions/display-effects.vspec.md", "utf8")
    .replace("target: L-MessageArea\n    - element: E-FormBanner", "target: E-SubmitButton\n    - element: E-FormBanner"));
  for (const { view, placements } of readerPlacements(spec)) {
    const options = { state: view.stateName, viewport: view.viewport };
    const html = renderMarkVSpecHtml(spec, {
      ...options, renderDisplay: documentDisplayRenderer(spec, view.displayEffects, options)
    });
    for (const id of ["E-SubmitButton", "E-FormBanner", "E-DeleteDialog", "E-SavedToast", "E-ConfirmDeleteButton"]) {
      const visible = placements.some(p => p.element.id === id && p.visibleInPreview);
      assert.equal(visible, html.includes('data-mm-id="' + id + '"'), view.title + " " + id);
    }
    assert.equal(placements.find(p => p.element.id === "E-SubmitButton")!.triggers[0].visibleInPreview, view.title !== "idle-layout-element");
    if (view.title === "idle-layout-element") assert.equal(view.displayEffects[0].target, "E-SubmitButton");
    if (view.title === "idle-dialog") assert.equal(view.displayEffects[0].element, "E-DeleteDialog");
    if (view.title === "idle-toast") assert.equal(view.displayEffects[0].element, "E-SavedToast");
    if (view.title === "idle-field-error") assert.match(html, /data-mm-field-error-for="E-EmailInput"/u);
  }
});

test("panel conditions keep their own source and distinguish an absent hash from a scenario value", () => {
  const source = example("tabs-settings");
  for (const { view, placements } of readerPlacements(parseMarkVSpec(source))) {
    const panel = placements.find(p => p.element.id === "E-BillingHeading")!.path.at(-1)!;
    const hash = panel.controllerConditions!.find(c => c.expression.includes("route.hash"))!;
    assert.ok(source.split("\n")[hash.line - 1].includes(hash.expression));
    assert.equal(hash.unevaluated, view.scenarioRoute?.length ? undefined : "missing-value");
    assert.equal(hash.matched, view.scenarioRoute?.length ? true : undefined);
  }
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
    assert.equal(view.placements.some(p => p.element.id === "E-FormBanner"), false);
    assert.equal(view.view.displayEffects.length, 2);
    assert.ok(view.placements.some(p => p.replacedBy?.target === "L-Page"));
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

test("wireframe parity across target types, duplicate placements, hidden and disabled ancestors", () => {
  const source = readFileSync("../../examples/03-actions/display-effects.vspec.md", "utf8");
  for (const target of ["L-Page", "L-Form", "L-MessageArea", "E-SubmitButton", "E-EmailInput"]) {
    for (const payload of ["E-FormBanner", "E-DeleteDialog", "E-SavedToast", "E-SaveButton"]) {
      for (const restriction of ["", "\n- hidden when: idle", "\n- disabled when: idle"]) {
        const spec = parseMarkVSpec(source.replace("- L-Form\n", "- L-Form\n- L-Form\n")
          .replace("- gap: sm", "- gap: sm" + restriction)
          .replace("target: L-MessageArea\n    - element: E-FormBanner", "target: " + target + "\n    - element: " + payload));
        const screen = readerPlacements(spec).find(v => v.view.title === "idle-layout-element")!;
        const html = renderMarkVSpecHtml(spec, {
          state: "idle", viewport: "desktop", includeStyles: false,
          renderDisplay: documentDisplayRenderer(spec, screen.view.displayEffects, { state: "idle", viewport: "desktop" })
        });
        const actual = screen.placements.filter(p => p.visibleInPreview);
        const expected = Array.from(html.matchAll(/ data-mm-id="(E-[^"]+)"/gu), m => m[1]);
        assert.deepEqual(actual.map(p => p.element.id), expected, [target, payload, restriction].join(" "));
        assert.deepEqual(actual.filter(p => p.element.type === "Button" && p.disabledInPreview).map(p => p.element.id),
          Array.from(html.matchAll(/<button [^>]*data-mm-id="(E-[^"]+)"[^>]* disabled/gu), m => m[1]));
      }
    }
  }
});

test("nested tabs preserve the inner binding without claiming a button absent from the wireframe", () => {
  const text = example("tabs-settings").replace("- E-ProfileEmail\n", "- E-ProfileEmail\n- E-Inner\n")
    .replace("## Elements", `### L-Inner Inner

- stack

#### Items

- E-Test

## Elements

### E-Inner Tabs

- items:
  - Inside
    - panel: L-Inner

### E-Test Button

- label: Test
- action: A-SelectBillingTab
`);
  const spec = parseMarkVSpec(text);
  const html = renderMarkVSpecHtml(spec, { state: "profile-tab" });
  assert.match(html, /data-mm-id="E-Inner"/u);
  assert.doesNotMatch(html, /data-mm-id="E-Test"/u);
  const button = readerPlacements(spec)[0].placements.find(p => p.element.id === "E-Test")!;
  assert.equal(button.visibleInPreview, false);
  assert.equal(button.triggers[0].actionId, "A-SelectBillingTab");
  assert.equal(button.triggers[0].visibleInPreview, false);
  assert.equal(button.path.at(-1)?.controller?.id, "E-Inner");
});

test("a self-replacement uses the destination viewport and still stops real cycles inside the fragment", () => {
  const source = readFileSync("../../examples/03-actions/display-effects.vspec.md", "utf8");
  const desktop = source.slice(source.indexOf("## Layout:"), source.indexOf("## Elements"))
    .trimEnd() + "\n\n#### Items\n\n- E-SaveButton\n- L-MessageArea\n\n";
  const mobile = desktop.replace("desktop", "mobile").replace("- E-SaveButton\n- L-MessageArea", "- E-DeleteButton\n- L-MessageArea");
  const spec = parseMarkVSpec(source.replace(/## Layout:[\s\S]*?## Elements/u, desktop + mobile + "## Elements")
    .replace("    - element: E-FormBanner", "    - element: L-MessageArea"));
  const screens = readerPlacements(spec).filter(v => v.view.title === "idle-layout-element");
  assert.equal(screens.length, 2);
  for (const { view, placements } of screens) {
    const options = { viewport: view.viewport, state: view.stateName };
    const html = renderMarkVSpecHtml(spec, {
      ...options, renderDisplay: documentDisplayRenderer(spec, view.displayEffects, options)
    });
    const id = view.viewport === "mobile" ? "E-DeleteButton" : "E-SaveButton";
    assert.deepEqual(placements.filter(p => p.visibleInPreview && p.display).map(p => p.element.id), [id]);
    assert.deepEqual(Array.from(html.matchAll(/ data-mm-id="(E-[^"]+)"/gu), m => m[1]),
      placements.filter(p => p.visibleInPreview).map(p => p.element.id));
    assert.equal(html.match(/Layout cycle skipped: L-MessageArea/gu)?.length, 1);
  }
});
