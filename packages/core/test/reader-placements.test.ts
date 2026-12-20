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
