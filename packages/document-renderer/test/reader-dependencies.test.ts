import { readFileSync } from "node:fs";
import { previewDesignDocumentRenderer } from "../src/design/document.js";
import assert from "node:assert/strict";
import test from "node:test";
import { embedPartialPreviews, registerPartialPreviews } from "../src/design/partial-preview.js";
import { buildReaderModel, messagesForLocale, readerPartialViews, renderMarkVSpecHtml, type ReaderModel, type ReaderDocument } from "@markvspec/core";
import { renderStaticDesignDocumentHtml, PARTIAL_PREVIEW_MAX_DEPTH as limit } from "../src/index.js";

function page(id: string, refs: [string, string][], order = refs) {
  const header = refs.length ? "references:\n  partials:\n" +
    refs.map(([name, path]) => "    PRT-" + name + ": " + path).join("\n") + "\n" : "";
  return `---
id: ${id}
type: ${id.startsWith("SCR-") ? "screen" : "partial"}
title: Example
locale: en
${header}---

# ${id} Example

## States

- ready*

## Layout: desktop

### L-Root Root

- stack

#### Items

${order.length ? order.map(([name]) => "- L-" + name).join("\n") : "- E-Pick"}
${order.map(([name]) => `
### L-${name} Host

- stack
- partial:
  - id: PRT-${name}

#### Items

- E-Pick
`).join("")}
## Elements

### E-Pick Button

- label: Pick ${id}
- action: A-Pick

## Actions

### A-Pick Pick

#### From
- ready

#### P1: Process Apply
- state: ready
`;
}

function paths(model: ReaderModel) {
  const doc = model.documents.get(model.entry)!;
  const partials = model.partialsFor(model.entry);
  const html = renderStaticDesignDocumentHtml(doc.composed, { partials, documentResult: doc.definition });
  const wire = html.split('class="wireframe-section">')[1].split('class="state-screen-subheading"')[0];
  const expected = readerPartialViews(model, doc.views[0]).map(first => {
    const ids: string[] = [];
    let current = first;
    for (;;) {
      assert.ok(current.visibleInPreview && current.target);
      ids.push(current.ref.id!);
      const next = readerPartialViews(model, current.target);
      if (!next.length) {
        const [button] = current.target.placements.filter(p => p.visibleInPreview);
        assert.equal(model.origin(button.element)?.file, current.file);
        assert.equal(button.triggers[0].fromStateMatches, true);
        return { ids, label: button.element.properties.label };
      }
      assert.equal(current.target.placements.some(p => p.visibleInPreview), false);
      current = next[0];
    }
  });
  const actual = [];
  let ids: string[] = [];
  for (const token of wire.matchAll(/data-mm-partial-id="([^"]+)"|<button [^>]*data-mm-id="E-Pick"[^>]*>([^<]*)<\/button>/gu)) {
    if (token[1]) ids.push(token[1]);
    else {
      actual.push({ ids, label: token[2] });
      ids = [];
    }
  }
  assert.deepEqual(actual, expected);
  return actual;
}

function staticWire(model: ReaderModel, i: number) {
  const doc = model.documents.get(model.entry)!;
  const html = renderStaticDesignDocumentHtml(doc.composed, { partials: model.partialsFor(model.entry), documentResult: doc.definition });
  return html.split('class="wireframe-section">')[i + 1].split('class="state-screen-subheading"')[0];
}

const entry = "main.vspec.md";
test("shared suffixes respect the rendering limit on each path, independent of all three orderings", () => {
  for (const depth of [limit, limit + 1]) {
    const files = new Map<string, string>();
    for (let i = 1; i <= depth; i++) {
      files.set(i + ".md", page("PRT-N" + i, i === depth ? [] : [["N" + (i + 1), "./" + (i + 1) + ".md"]]));
    }
    for (let mask = 0; mask < 8; mask++) {
      const refs: [string, string][] = [["N1", "./1.md"], ["N6", "./6.md"]];
      files.set(entry, page("SCR-Root", mask & 1 ? [...refs].reverse() : refs, mask & 2 ? [...refs].reverse() : refs));
      const result = buildReaderModel({ entry, sources: mask & 4 ? new Map([...files].reverse()) : files });
      if (depth > limit) {
        assert.ok(!result.ok && !("model" in result));
        assert.deepEqual(result.diagnostics.map(d => [d.code, d.sourcePath, d.line]), [["reader.dependency", "10.md", 8]]);
      } else {
        assert.ok(result.ok, JSON.stringify(result.diagnostics));
        assert.equal(result.model.documents.size, limit + 1);
        assert.deepEqual(paths(result.model).map(p => p.ids.length), mask & 2 ? [5, 10] : [10, 5]);
      }
    }
  }
});

test("one screen cannot silently select between different sources of the same partial ID", () => {
  const refs: [string, string][] = [["Left", "./left.md"], ["Right", "./right.md"]];
  const sources = new Map([
    ["left.md", page("PRT-Left", [["Shared", "./x.md"]])],
    ["right.md", page("PRT-Right", [["Shared", "./y.md"]])],
    ["x.md", page("PRT-Shared", [])], ["y.md", page("PRT-Shared", [])]
  ]);
  for (const order of [refs, [...refs].reverse()]) {
    sources.set(entry, page("SCR-Root", order));
    const r = buildReaderModel({ entry, sources });
    assert.ok(!r.ok);
    assert.deepEqual(r.diagnostics.map(d => d.sourcePath).sort(), ["left.md", "right.md"]);
    for (const d of r.diagnostics) assert.match(d.message, /left.md:8 -> x.md, right.md:8 -> y.md/u);
  }
  sources.set("right.md", page("PRT-Right", [["Shared", "./sub/../x.md"]]));
  const shared = buildReaderModel({ entry, sources });
  assert.ok(shared.ok, JSON.stringify(shared.diagnostics));
  assert.equal(paths(shared.model).length, 2);
});

test("a project does not mix independent screens with the same local partial ID", () => {
  const project = "vspec.project.md";
  const sources = new Map<string, string>();
  for (const side of ["Left", "Right"]) {
    sources.set(side + "/main.md", page("SCR-" + side, [["Shared", "./child.md"]]));
    sources.set(side + "/child.md", page("PRT-Shared", []).replace("Pick PRT-Shared", side));
  }
  for (const order of [["Left", "Right"], ["Right", "Left"]]) {
    sources.set(project, "---\nid: PRJ-Test\ntype: project\ntitle: Test\nscreens:\n" +
      order.map(side => "  - id: SCR-" + side + "\n    path: " + side + "/main.md").join("\n") +
      "\n---\n\n# PRJ-Test Test\n");
    const r = buildReaderModel({ entry: project, sources });
    assert.ok(r.ok, JSON.stringify(r.diagnostics));
    for (const side of order) {
      const screen: ReaderDocument = r.model.documents.get(side + "/main.md")!;
      const [host] = readerPartialViews(r.model, screen.views[0]);
      assert.equal(host.file, side + "/child.md");
      assert.equal(r.model.partialsFor(screen.file).get("PRT-Shared"), r.model.documents.get(host.file)!.composed);
      assert.equal(host.target?.placements[0].element.properties.label, side);
    }
  }
});

test("different files cannot re-enter the same partial ID in a single composition", () => {
  const sources = new Map([
    [entry, page("SCR-Root", [["Branch", "./a.md"]])],
    ["a.md", page("PRT-Branch", [["Branch", "./b.md"]])],
    ["b.md", page("PRT-Branch", [])]
  ]);
  const standalone = buildReaderModel({ entry: "a.md", sources });
  assert.ok(!standalone.ok && standalone.diagnostics.some(d => d.line === 8 && d.message.includes("Circular")));
  const result = buildReaderModel({ entry, sources });
  assert.ok(!result.ok && !("model" in result));
  assert.ok(result.diagnostics.some(d => d.sourcePath === "a.md" && d.line === 8 && d.message.includes("PRT-Branch")));
});

test("an unused declaration cannot overwrite the displayed definition", () => {
  const sources = new Map([
    [entry, page("SCR-Root", [["Left", "./left.md"], ["Right", "./right.md"]])],
    ["left.md", page("PRT-Left", [["Shared", "./x.md"]])],
    ["right.md", page("PRT-Right", [["Shared", "./y.md"]], [])],
    ["x.md", page("PRT-Shared", []).replace("Pick PRT-Shared", "From X")],
    ["y.md", page("PRT-Shared", []).replace("Pick PRT-Shared", "From Y")]
  ]);
  const result = buildReaderModel({ entry, sources });
  assert.ok(result.ok, JSON.stringify(result.diagnostics));
  assert.deepEqual(paths(result.model).map(p => p.label), ["From X", "Pick PRT-Right"]);
  assert.equal(result.model.partialsFor("right.md").size, 0);
});

test("a shorter revisit discovers further overflow locations, including through a project index", () => {
  const project = "vspec.project.md";
  const sources = new Map([[project, "---\nid: PRJ-Test\ntype: project\ntitle: Test\nscreens:\n" +
    "  - id: SCR-Root\n    path: main.vspec.md\n---\n\n# PRJ-Test Test\n"]]);
  for (let i = 1; i <= 12; i++) {
    sources.set(i + ".md", page("PRT-N" + i, i === 12 ? [] : [["N" + (i + 1), "./" + (i + 1) + ".md"]]));
  }
  const refs: [string, string][] = [["N1", "./1.md"], ["N2", "./2.md"]];
  for (const order of [refs, [...refs].reverse()]) {
    sources.set(entry, page("SCR-Root", order));
    for (const file of [entry, project]) {
      const result = buildReaderModel({ entry: file, sources });
      assert.ok(!result.ok);
      assert.deepEqual(result.diagnostics.map(d => [d.sourcePath, d.line]).sort(), [["10.md", 8], ["11.md", 8]]);
    }
  }
});

test("overflow never masks a second conflict, missing file or mismatched ID on a shorter path", () => {
  const files = new Map<string, string>();
  for (let i = 1; i <= 10; i++) {
    files.set(i + ".md", page("PRT-N" + i, [["N" + (i + 1), "./" + (i + 1) + ".md"]]));
  }
  const refs: [string, string][] = [["N1", "./1.md"], ["N8", "./8.md"], ["N11", "./alternate.md"]];
  files.set("alternate.md", page("PRT-N11", []));
  for (const order of [refs, [...refs].reverse()]) {
    for (const mode of ["conflict", "identity", "missing"]) {
      const sources = new Map(files);
      const declarations = mode === "conflict" ? order : order.filter(([name]) => name !== "N11");
      sources.set(entry, page("SCR-Root", declarations));
      if (mode !== "missing") sources.set("11.md", page(mode === "identity" ? "PRT-Wrong" : "PRT-N11", []));
      const result = buildReaderModel({ entry, sources });
      assert.ok(!result.ok && !("model" in result));
      const atBoundary = result.diagnostics.filter(d => d.sourcePath === "10.md" && d.line === 8);
      assert.ok(atBoundary.some(d => d.message.includes("maximum depth")));
      if (mode === "conflict") {
        const conflicts = result.diagnostics.filter(d => d.message.includes("Conflicting definitions"));
        assert.deepEqual(conflicts.map(d => d.sourcePath).sort(), ["10.md", entry]);
        for (const d of conflicts) {
          assert.match(d.message, /10.md:8 -> 11.md/u);
          assert.match(d.message, /main.vspec.md:(8|10) -> alternate.md/u);
        }
      } else assert.ok(atBoundary.some(d => d.code === "reader." + mode));
    }
  }
});

test("a cyclic entry cannot hide conflicts on independent branches", () => {
  const sources = new Map([
    [entry, page("PRT-Root", [["Root", "./main.vspec.md"], ["Left", "./left.md"], ["Right", "./right.md"]])],
    ["left.md", page("PRT-Left", [["Shared", "./x.md"]])],
    ["right.md", page("PRT-Right", [["Shared", "./y.md"]])],
    ["x.md", page("PRT-Shared", [])], ["y.md", page("PRT-Shared", [])]
  ]);
  const result = buildReaderModel({ entry, sources });
  assert.ok(!result.ok);
  assert.ok(result.diagnostics.some(d => d.sourcePath === entry && d.message.includes("Circular")));
  assert.deepEqual(result.diagnostics.filter(d => d.message.includes("Conflicting definitions"))
    .map(d => d.sourcePath).sort(), ["left.md", "right.md"]);
});

test("even an over-limit declaration is checked against a file known through another ID", () => {
  const sources = new Map<string, string>();
  for (let i = 1; i <= 10; i++) {
    sources.set(i + ".md", page("PRT-N" + i, i < 10 ? [["N" + (i + 1), "./" + (i + 1) + ".md"]] : [["End", "./leaf.md"]]));
  }
  sources.set("leaf.md", page("PRT-Other", []));
  const refs: [string, string][] = [["N1", "./1.md"], ["Other", "./leaf.md"]];
  for (const order of [refs, [...refs].reverse()]) {
    sources.set(entry, page("SCR-Root", order));
    const r = buildReaderModel({ entry, sources });
    assert.ok(!r.ok);
    assert.deepEqual(r.diagnostics.map(d => [d.sourcePath, d.line, d.code]).sort(),
      [["10.md", 8, "reader.dependency"], ["10.md", 8, "reader.identity"]]);
  }
});

test("embedded buttons follow displayable mappings, defaults and initial states at each host", () => {
  const parent = page("SCR-Root", [["Child", "./child.md"]]).replace("- ready*", "- ready*\n- other");
  const leaf = page("PRT-Child", []).replace("- action: A-Pick", "- action: A-Pick\n- visible when: ready");
  for (const states of ["before+\n- other\n- ready*", "ready\n- before+\n- other", "before+\n- other\n- ready"]) {
    for (const initial of ["", "before", "ready", "other", "missing"]) {
      for (const mapped of ["", "before", "ready", "other", "missing"]) {
        const root = mapped ? parent.replace("id: PRT-Child", "id: PRT-Child\n  - states:\n    - ready: " + mapped) : parent;
        const child = leaf.replace("- ready*", "- " + states)
          .replace("locale: en", "locale: en" + (initial ? '\n"default-state": ' + initial : ""));
        const result = buildReaderModel({ entry, sources: new Map([[entry, root], ["child.md", child]]) });
        assert.ok(result.ok, JSON.stringify(result.diagnostics));
        for (const [state, file, text, key] of [[mapped, entry, root, "ready: "], [initial, "child.md", child, "default-state"]]) {
          if (state !== "before" && state !== "missing") continue;
          const line = text.split("\n").findIndex(row => row.includes(key)) + 1;
          assert.ok(line && result.diagnostics.some(d => d.line === line && d.sourcePath === file &&
            d.severity === "warning" && d.message.includes(state)));
        }
        const m = result.model, doc = m.documents.get(entry)!;
        const html = renderStaticDesignDocumentHtml(doc.composed, { partials: m.partialsFor(entry) });
        const wires = html.split('class="wireframe-section">').slice(1);
        assert.equal(wires.length, 2);
        for (const [i, view] of doc.views.entries()) {
          const expected = [i ? "" : mapped, initial].find(s => s === "other" || s === "ready") ??
            (states.endsWith("other\n- ready") ? "other" : "ready");
          const [host] = readerPartialViews(m, view);
          assert.ok(host.visibleInPreview && host.target);
          assert.equal(host.target.view.stateName, expected);
          assert.equal(host.target.placements[0].triggers[0].visibleInPreview, expected === "ready");
          const wire = wires[i].split('class="state-screen-subheading"')[0];
          assert.equal(wire.includes('data-mm-id="E-Pick"'), expected === "ready");
        }
      }
    }
  }
});

test("a partial with only lifecycle entries cannot silently lose the entire wireframe", () => {
  const child = page("PRT-Child", []).replace("- ready*", "- ready+");
  const result = buildReaderModel({ entry, sources: new Map([
    [entry, page("SCR-Root", [["Child", "./child.md"]])], ["child.md", child]
  ]) });
  assert.ok(!result.ok);
  assert.ok(result.diagnostics.some(d => d.code === "reader.displayState" && d.sourcePath === "child.md" &&
    d.line && child.split("\n")[d.line - 1] === "- ready+"));
});

test("nested partials inherit the resolved viewport and apply their own baseline route", () => {
  const leaf = page("PRT-Leaf", [])
    .replace("## Elements", "## Layout: mobile\n\n### L-Empty Empty\n\n- stack\n\n## Elements")
    .replace("- action: A-Pick", "- action: A-Pick\n- visible when: ${route.hash} = details")
    + "\n## Preview Scenarios\n\n### ready\n\n- route:\n  - hash: summary\n";
  for (const hash of ["details", "summary"]) {
    const sources = new Map([
      [entry, page("SCR-Root", [["Child", "./child.md"]]).replace("desktop", "mobile")],
      ["child.md", page("PRT-Child", [["Leaf", "./leaf.md"]])],
      ["leaf.md", leaf.replace("hash: summary", "hash: " + hash)]
    ]);
    const r = buildReaderModel({ entry, sources });
    assert.ok(r.ok, JSON.stringify(r.diagnostics));
    const m = r.model, doc = m.documents.get(entry)!;
    const [child] = readerPartialViews(m, doc.views[0]);
    const [host] = readerPartialViews(m, child.target!);
    assert.equal(host.target?.view.viewport, "desktop");
    assert.equal(host.target.placements[0].visibleInPreview, hash === "details");
    const html = renderStaticDesignDocumentHtml(doc.composed, { partials: m.partialsFor(entry) });
    const wire = html.split('class="wireframe-section">')[1].split('class="state-screen-subheading"')[0];
    assert.equal(wire.includes('data-mm-id="E-Pick"'), hash === "details");
  }
});

test("overwritten partial declarations and invalid default metadata cannot silently select a child", () => {
  const parent = page("SCR-Root", [["Child", "./child.md"]]);
  const child = page("PRT-Child", []);
  for (const [root, leaf, file, bad] of [
    [parent.replace("id: PRT-Child", "id: PRT-Missing\n- partial:\n  - id: PRT-Child"), child, entry, "- partial:"],
    [parent, child.replace("locale: en", "locale: en\ndefault-state: ready\ndefault state: before"), "child.md", "default state: before"],
    [parent, child.replace("locale: en", "locale: en\ndefault-state: [ready]"), "child.md", "default-state: [ready]"]
  ]) {
    const sources = new Map([[entry, root], ["child.md", leaf]]);
    const r = buildReaderModel({ entry, sources });
    assert.ok(!r.ok && !("model" in r));
    const line = sources.get(file)!.split("\n").lastIndexOf(bad) + 1;
    assert.ok(line && r.diagnostics.some(d => d.sourcePath === file && d.line === line && d.severity === "error"));
  }
});

test("preview replaces every host occurrence without rewriting a nested partial's same-named layout", () => {
  const root = page("SCR-Root", [["A", "./a.md"], ["B", "./b.md"]]).replace("- L-A\n", "- L-A\n- L-A\n")
    .replace("desktop", "mobile");
  const sources = new Map([[entry, root], ["a.md", page("PRT-A", []).replace("L-Root", "L-B").replace("## Layout: desktop",
    "## Layout: desktop\n\n### L-Empty Empty\n\n- stack\n\n## Layout: mobile")], ["b.md", page("PRT-B", [])]]);
  const r = buildReaderModel({ entry, sources });
  assert.ok(r.ok, JSON.stringify(r.diagnostics));
  const result = r.model.documents.get(entry)!.composed;
  registerPartialPreviews(result, new Map(r.model.partialsFor(entry)), new Map());
  const preview = embedPartialPreviews({
    result, html: renderMarkVSpecHtml(result), viewport: undefined, screenState: "ready",
    messagesForResult: () => messagesForLocale("en")
  });
  const expected = ["Pick PRT-A", "Pick PRT-A", "Pick PRT-B"];
  assert.deepEqual(paths(r.model).map(p => p.label), expected);
  assert.deepEqual(Array.from(preview.matchAll(/<button [^>]*>([^<]*)<\/button>/gu), m => m[1]), expected);
});

test("targetless preview overlays retain scenario-dependent controls separately from static placements", () => {
  const text = readFileSync("../../examples/03-actions/display-effects.vspec.md", "utf8")
    .replace("- label: Cancel", "- label: Cancel\n- disabled when: ${route.hash} = locked")
    .replace("### idle-dialog\n\n- state: idle", "### idle-dialog\n\n- state: idle\n- route:\n  - hash: locked");
  const result = buildReaderModel({entry, sources: new Map([[entry, text]])});
  assert.ok(result.ok, JSON.stringify(result.diagnostics));
  const doc = result.model.documents.get(entry)!;
  const preview = previewDesignDocumentRenderer.renderStateScreensSpec(doc.composed, doc.composed, "desktop");
  const all = doc.views.flatMap(v => v.previewOverlays);
  assert.deepEqual(all.map(p => p.element.id).sort(),
    ["E-CancelDeleteButton", "E-ConfirmDeleteButton", "E-DeleteDialog", "E-SavedToast"]);
  for (const p of all) {
    assert.ok(p.visibleInPreview && p.display);
    assert.ok(result.model.origin(p.element));
    assert.ok(preview.includes('data-mm-id="' + p.element.id + '"'));
    assert.ok(!doc.views.some(v => v.placements.some(row => row.element === p.element)));
  }
  const cancel = all.find(p => p.element.id === "E-CancelDeleteButton")!;
  assert.equal(cancel.dialog?.id, "E-DeleteDialog");
  assert.equal(cancel.triggers[0].actionId, "A-CloseDeleteDialog");
  assert.ok(cancel.triggers[0].disabledInPreview);
  assert.match(preview, /<button [^>]*data-mm-id="E-CancelDeleteButton" disabled/u);
});

test("a hidden dialog or toast leaves no overlay that can obscure the wireframe", () => {
  const text = readFileSync("../../examples/03-actions/display-effects.vspec.md", "utf8")
    .replace("- title: Delete draft?", "- title: Delete draft?\n- hidden when: ${route.hash} = locked")
    .replace("- message: Draft saved.", "- message: Draft saved.\n- hidden when: idle")
    .replace("### idle-dialog\n\n- state: idle", "### idle-dialog\n\n- state: idle\n- route:\n  - hash: locked");
  const result = buildReaderModel({ entry, sources: new Map([[entry, text]]) });
  assert.ok(result.ok, JSON.stringify(result.diagnostics));
  const doc = result.model.documents.get(entry)!;
  const overlays = doc.views.flatMap(v => v.previewOverlays);
  assert.equal(overlays.length, 4);
  assert.ok(overlays.every(p => !p.visibleInPreview && p.triggers.every(t => !t.visibleInPreview)));
  const preview = previewDesignDocumentRenderer.renderStateScreensSpec(doc.composed, doc.composed, "desktop");
  assert.doesNotMatch(preview, /data-mm-display-(modal|toast|toast-region)=/u);
});

test("design displays preserve each host restriction and distinguish field errors from replacements", () => {
  const source = readFileSync("../../examples/03-actions/display-effects.vspec.md", "utf8")
    .replace("- L-Form\n", "- L-Form\n- L-Form\n")
    .replace("- E-SaveButton\n", "- E-SaveButton\n- E-SaveButton\n");
  for (const target of ["L-MessageArea", "E-SaveButton", "E-EmailInput.error", "E-EmailInput"]) {
    for (const payload of ["E-CancelDeleteButton", "L-Page"]) {
      for (const restriction of ["", "\n- disabled when: idle", "\n- hidden when: idle"]) {
        const text = source.replace("- stack", "- stack" + restriction)
          .replace("target: L-MessageArea\n    - element: E-FormBanner", "target: " + target + "\n    - element: " + payload);
        const r = buildReaderModel({ entry, sources: new Map([[entry, text]]) });
        assert.ok(r.ok, JSON.stringify(r.diagnostics));
        const doc = r.model.documents.get(entry)!;
        const i = doc.views.findIndex(v => v.view.title === "idle-layout-element");
        const view = doc.views[i].documentPreview;
        const preview = previewDesignDocumentRenderer.renderStateScreensSpec(doc.composed, doc.composed, "desktop");
        const wire = preview.split('class="wireframe-section">')[i + 1].split("</section>\n")[0];
        const visible = view.placements.filter(p => p.visibleInPreview);
        const actual = Array.from(wire.matchAll(/ data-mm-id="(E-[^"]+)"/gu), m => m[1]);
        assert.deepEqual(visible.map(p => p.element.id), actual);
        const html = staticWire(r.model, i);
        assert.deepEqual(Array.from(html.matchAll(/ data-mm-id="(E-[^"]+)"/gu), m => m[1]), actual);
        assert.deepEqual(Array.from(html.matchAll(/<button [^>]*data-mm-id="(E-[^"]+)"[^>]* disabled/gu), m => m[1]),
          visible.filter(p => p.element.type === "Button" && p.disabledInPreview).map(p => p.element.id));
        if (payload === "E-CancelDeleteButton") {
          const buttons = visible.filter(p => p.element.id === payload);
          assert.equal(buttons.length, restriction.includes("hidden") ? 0 : target.startsWith("L-") ? 1 : 2);
          for (const button of buttons) {
            assert.equal(button.display?.target, target);
            assert.equal(button.triggers[0].disabledInPreview, restriction.includes("disabled"));
            assert.equal(wire.includes('data-mm-id="E-CancelDeleteButton" disabled'), restriction.includes("disabled"));
          }
        }
      }
    }
  }
});

test("a dialog action replacement keeps its parent's restriction separate from its own disabled flag", () => {
  const text = readFileSync("../../examples/03-actions/display-effects.vspec.md", "utf8")
    .replace("- stack", "- stack\n- disabled when: idle")
    .replace("- E-Title\n", "- E-Title\n- E-DeleteDialog\n")
    .replace("target: L-MessageArea\n    - element: E-FormBanner", "target: E-CancelDeleteButton\n    - element: E-SubmitButton");
  const result = buildReaderModel({ entry, sources: new Map([[entry, text]]) });
  assert.ok(result.ok, JSON.stringify(result.diagnostics));
  const doc = result.model.documents.get(entry)!;
  const i = doc.views.findIndex(v => v.view.title === "idle-layout-element");
  const buttons = doc.views[i].documentPreview.placements.filter(p => p.visibleInPreview && p.element.id === "E-SubmitButton");
  assert.deepEqual(buttons.map(b => [b.dialog?.id, b.parentDisabled, b.triggers[0].disabledInPreview]),
    [["E-DeleteDialog", true, false], [undefined, true, true]]);
  const preview = previewDesignDocumentRenderer.renderStateScreensSpec(doc.composed, doc.composed, "desktop");
  const wire = preview.split('class="wireframe-section">')[i + 1].split("</section>\n")[0];
  assert.deepEqual(Array.from(wire.matchAll(/<button [^>]*data-mm-id="E-SubmitButton"([^>]*)>/gu), m => m[1]), ["", " disabled"]);
});

test("an explicit partial refresh keeps the host's mapping instead of falling back to the child default", () => {
  const read = (name: string) => readFileSync("../../examples/05-reuse/" + name, "utf8");
  const entry = "profile-page-with-template.vspec.md", child = "profile-summary.partial.vspec.md", template = "template-shell.vspec.md";
  const text = read(entry).replace("idle: loaded", "idle: fetch-error") +
    "\n## Preview Scenarios\n\n### refreshed\n\n- state: idle\n- cases:\n  - A-HandleProfileSummaryResponse.P1.success\n";
  const result = buildReaderModel({ entry, sources: new Map([[entry, text], [child, read(child)], [template, read(template)]]) });
  assert.ok(result.ok, JSON.stringify(result.diagnostics));
  const doc = result.model.documents.get(entry)!;
  registerPartialPreviews(doc.composed, new Map(result.model.partialsFor(entry)), new Map());
  const i = doc.views.findIndex(v => v.view.title === "refreshed");
  const view = doc.views[i].documentPreview;
  assert.equal(view.view.displayEffects[0].partial, "PRT-PROFILE-SUMMARY");
  assert.equal(readerPartialViews(result.model, view)[0].state?.name, "fetch-error");
  const preview = previewDesignDocumentRenderer.renderStateScreensSpec(doc.composed, doc.composed, "desktop");
  const wire = preview.split('class="wireframe-section">')[i + 1].split("</section>\n")[0];
  assert.match(wire, /data-mm-id="E-ProfileError"/u);
});

test("a display replaces only the original hosts, including when its payload contains the same host", () => {
  const child = "panel.partial.vspec.md";
  const parent = page("SCR-TEST", [["Panel", child]])
    .replace("- L-Panel\n", "- L-Panel\n- E-Pick\n- L-Panel\n")
    .replace("- state: ready", `- case: copy
  - display:
    - target: E-Pick
    - element: L-Panel
  - stop
- case: replace
  - display:
    - target: L-Panel
    - element: E-Pick
  - stop
- case: self
  - display:
    - target: L-Panel
    - element: L-Panel
  - stop`);
  for (const [cases, count] of [[["copy"], 3], [["self"], 2], [["copy", "replace"], 1], [["replace", "copy"], 1]] as const) {
    const text = parent + "\n## Preview Scenarios\n\n### moved\n\n- state: ready\n- cases:\n" +
      cases.map(name => "  - A-Pick.P1." + name + "\n").join("");
    const result = buildReaderModel({ entry, sources: new Map([[entry, text], [child, page("PRT-Panel", [])]]) });
    assert.ok(result.ok, JSON.stringify(result.diagnostics));
    const doc = result.model.documents.get(entry)!;
    registerPartialPreviews(doc.composed, new Map(result.model.partialsFor(entry)), new Map());
    const i = doc.views.findIndex(v => v.view.title === "moved");
    const hosts = readerPartialViews(result.model, doc.views[i].documentPreview).filter(h => h.visibleInPreview);
    assert.equal(hosts.length, count);
    assert.equal(readerPartialViews(result.model, doc.views[i]).filter(h => h.visibleInPreview).length, count);
    const html = staticWire(result.model, i);
    assert.equal(html.match(/Pick PRT-Panel/gu)?.length, count);
    assert.equal(staticWire(result.model, 0).match(/Pick PRT-Panel/gu)?.length, 2);
    assert.doesNotMatch(html, /Layout cycle skipped/u);
    for (const host of hosts) assert.equal(host.target?.placements[0].triggers[0].fromStateMatches, true);
    const preview = previewDesignDocumentRenderer.renderStateScreensSpec(doc.composed, doc.composed, "desktop");
    const wire = preview.split('class="wireframe-section">')[i + 1].split("</section>\n")[0];
    assert.equal(wire.match(/data-mm-partial-id="PRT-Panel"/gu)?.length, count);
    assert.equal(wire.match(/Pick PRT-Panel/gu)?.length, count);
  }
});

test("display fragments resolve partial hosts and their descendants inside the template slot", () => {
  const read = (name: string) => readFileSync("../../examples/05-reuse/" + name, "utf8");
  const entry = "profile-page-with-template.vspec.md", child = "profile-summary.partial.vspec.md", template = "template-shell.vspec.md";
  for (const target of ["L-ProfileSummaryHost", "E-MemberIdText"]) {
    for (const payload of ["L-ProfileSummaryHost", "L-Wrapper"]) {
      const text = read(entry).replace("idle: loaded", "idle: fetch-error")
        .replace("- L-ProfileSummaryHost\n", "- L-Wrapper\n- L-Wrapper\n")
        .replace("### L2:", "### L-Wrapper Summary\n\n- stack\n\n#### Items\n\n- L-ProfileSummaryHost\n\n### L2:")
        .replace("target: L-ProfileSummaryHost\n    - partial: PRT-PROFILE-SUMMARY", "target: " + target + "\n    - element: " + payload) +
        "\n## Preview Scenarios\n\n### refreshed\n\n- state: idle\n- cases:\n  - A-HandleProfileSummaryResponse.P1.success\n";
      const result = buildReaderModel({ entry, sources: new Map([[entry, text], [child, read(child)], [template, read(template)]]) });
      assert.ok(result.ok, JSON.stringify(result.diagnostics));
      const doc = result.model.documents.get(entry)!;
      registerPartialPreviews(doc.composed, new Map(result.model.partialsFor(entry)), new Map());
      const i = doc.views.findIndex(v => v.view.title === "refreshed");
      const hosts = readerPartialViews(result.model, doc.views[i].documentPreview).filter(h => h.visibleInPreview);
      const expected = target === "L-ProfileSummaryHost" ? 2 : 3;
      assert.equal(hosts.length, expected);
      assert.ok(hosts.every(h => h.state?.name === "fetch-error"));
      const html = staticWire(result.model, i);
      assert.equal(html.match(/data-mm-id="E-ProfileError"/gu)?.length, expected);
      assert.doesNotMatch(html, /Layout cycle skipped/u);
      assert.equal(html.includes('data-mm-id="E-MemberIdText"'), target !== "E-MemberIdText");
      for (const host of hosts) {
        const node = host.path.at(-1)!;
        assert.equal(result.model.origin(node.layout)?.file, entry);
        assert.equal(result.model.origin(node.layout)?.occurrence.line, node.layout.location.line);
        if (node.fragment) assert.equal(node.fragment.target, target);
      }
      const preview = previewDesignDocumentRenderer.renderStateScreensSpec(doc.composed, doc.composed, "desktop");
      const wire = preview.split('class="wireframe-section">')[i + 1].split("</section>\n")[0];
      assert.equal(wire.match(/data-mm-id="E-ProfileError"/gu)?.length, expected);
    }
  }
});
