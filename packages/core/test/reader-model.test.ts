import { documentDisplayRenderer } from "../src/renderer.js";
import assert from "node:assert/strict";
import { readFileSync, readdirSync } from "node:fs";
import test from "node:test";
import { buildReaderModel, readerPartialViews, parseMarkVSpec, renderMarkVSpecHtml, scenarioRouteValues, type ReaderModel } from "../src/index.js";

function examples() {
  return new Map(readdirSync("../../examples", { recursive: true, encoding: "utf8" })
    .filter(file => /vspec(?:\.project)?\.md$/u.test(file)).map(file =>
      [file.replaceAll("\\", "/"), readFileSync("../../examples/" + file, "utf8")]));
}

function build(entry: string, sources: Map<string, string>): ReaderModel {
  const result = buildReaderModel({ entry, sources });
  assert.ok(result.ok, JSON.stringify(result.diagnostics));
  return result.model;
}

test("all examples preserve every source line and resolve repeated uses to definitions in their own file", () => {
  const sources = examples();
  for (const entry of sources.keys()) {
    const model = build(entry, sources);
    for (const [file, doc] of model.documents) {
      assert.deepEqual(doc.source.lines.map(l => l.raw), sources.get(file)!.split(/\r?\n/u));
      for (const v of doc.views) {
        const { view } = v;
        const options = {
          state: view.stateName, viewport: view.viewport, includeStyles: false, templatePreview: view.templatePreview,
          modelValues: view.modelValues, viewValues: view.viewValues, routeValues: scenarioRouteValues(view.scenarioRoute),
          sampleOverrides: Object.fromEntries(view.scenarioSamples.map((sample) => [sample.elementId, sample])),
          renderPartial: (ref: { id?: string }) => ref.id ? "<b>partial</b>" : undefined
        };
        const html = renderMarkVSpecHtml(doc.composed, {
          ...options, renderDisplay: documentDisplayRenderer(doc.composed, view.displayEffects, options)
        });
        const ids = Array.from(html.matchAll(/ data-mm-id="(E-[^"]+)"/gu), m => m[1]);
        assert.deepEqual(v.placements.filter(p => p.visibleInPreview).map(p => p.element.id),
          ids, file + " " + view.stateViewTitle);
        for (const p of v.placements) {
          for (const node of [p.element, ...p.path.map(a => a.layout)]) {
            const origin = model.origin(node);
            assert.ok(origin, entry + " " + node.id);
            assert.ok(origin.occurrence.raw.includes(node.id), origin.occurrence.raw);
            assert.equal(origin.occurrence.line, node.location.line);
            assert.equal(origin.file, node.documentRole === "template" ? doc.template : file);
            assert.ok(model.records(origin.file, node.location.line).includes(node));
          }
        }
      }
    }
  }
});

test("slot, template, host mapping and effect reference retain separate source identities", () => {
  const entry = "05-reuse/profile-page-with-template.vspec.md";
  const sources = examples();
  const model = build(entry, sources);
  const doc = model.documents.get(entry)!;
  assert.equal(model.documents.size, 3);
  const hosts = doc.views.flatMap(v => readerPartialViews(model, v));
  assert.deepEqual(hosts.map(h => h.target?.view.stateName), ["loaded", "fetching", "fetch-error"]);
  assert.equal(new Set(hosts.map(h => h.file)).size, 1);
  assert.deepEqual(model.uses.map(u => u.kind), ["template", "partial", "display"]);
  assert.ok(model.uses[2].from.occurrence.raw.includes("PRT-PROFILE-SUMMARY"));
  const reversed = build(entry, new Map([...sources].reverse()));
  assert.deepEqual(reversed.uses, model.uses);
  assert.deepEqual([...reversed.documents.keys()], [...model.documents.keys()]);
});

test("project registrations and actual composition edges are separate", () => {
  const sources = examples();
  const entry = "07-project-documents/account-project.vspec.project.md";
  const model = build(entry, sources);
  assert.equal(model.index?.project.screens.length, 2);
  assert.equal(model.uses.filter(u => u.kind === "registration").length, 3);
  assert.equal(model.uses.filter(u => u.kind === "template").length, 2);
  assert.equal(model.documents.size, 4);
});

const transfer = readFileSync("../../design/2512/automatic/transfer.vspec.md.txt", "utf8");
test("same-name outcomes retain independent effects and locations without changing legacy parsing", () => {
  const entry = "page.vspec.md";
  const source = transfer.replaceAll("A-Receive", "A-Reply")
    .replace("- case: failure", "- case: business-rule-violation");
  const legacy = parseMarkVSpec(source);
  assert.equal(legacy.actions[1].processSteps[0].outcomes.length, 2);
  const model = build(entry, new Map([[entry, source]]));
  const doc = model.documents.get(entry)!;
  assert.equal(doc.actions[1].id, "A-Reply");
  assert.equal(doc.cases[0].status, "ambiguous");
  assert.equal(doc.views.find(v => v.view.scenario)!.view.sourceStateId, undefined);
  assert.equal(doc.views.find(v => v.view.scenario)!.view.scenarioMode, undefined);
  assert.deepEqual(doc.cases[0].candidates.map(c => c.to), ["overlap", "unavailable"]);
  assert.deepEqual(doc.views.find(v => v.view.scenario)?.view.displayEffects, []);
  assert.equal(doc.composed.previewScenarios[0].cases.length, 1);
  const check = buildReaderModel({entry, sources: new Map([[entry, source]])});
  assert.ok(check.diagnostics.some(d => d.code === "reader.ambiguousCase" && d.line === doc.cases[0].reference.location.line));
  const [, first, second] = doc.actions[1].steps[0].branches;
  assert.equal(first.outcome.to, "overlap");
  assert.equal(second.outcome.to, "unavailable");
  assert.equal(second.explicitDisplay, undefined);
  assert.equal(first.explicitDisplay?.messageOwners[0].id, "R-NoOverlap");
  assert.notEqual(model.origin(first.outcome)?.occurrence.line, model.origin(second.outcome)?.occurrence.line);
  assert.equal(model.origin(first.outcome.response!)?.occurrence.raw.trim(), "- response: 409 譲渡先の予約と重複");
  assert.equal(doc.definition.screen.description, undefined);
  assert.deepEqual(parseMarkVSpec(source), legacy);
});

test("no implicit search, no partial output on missing, conflicting, wrong or circular sources", () => {
  const entry = "05-reuse/profile-page-with-template.vspec.md";
  const sources = examples();
  const file = "05-reuse/profile-summary.partial.vspec.md";
  const text = sources.get(file)!;
  sources.delete(file);
  sources.set("unrelated/" + file, text);
  const check = (code: string) => {
    const result = buildReaderModel({ entry, sources });
    assert.ok(!result.ok && !("model" in result));
    assert.ok(result.diagnostics.some(d => d.code === code && d.sourcePath && d.line), JSON.stringify(result.diagnostics));
  };
  check("reader.missing");
  sources.set(file, text.replaceAll("PRT-PROFILE-SUMMARY", "PRT-Other"));
  check("reader.identity");
  sources.set(file, text.replace("locale: en", "locale: en\nreferences:\n  partials:\n    PRT-Cycle: ./profile-page-with-template.vspec.md"));
  check("reader.dependency");
  sources.set(entry, transfer.replace("  - state: pending", "  - state: pending\n  - state: invalid"));
  check("reader.overwrittenEffect");
});

test("an unmarked initial state retains the warning and distinguishes fallback from author intent", () => {
  const result = buildReaderModel({ entry: "a", sources: new Map([["a", transfer.replace("editing*", "editing")]]) });
  assert.ok(result.ok);
  assert.ok(result.diagnostics.some(d => d.severity === "warning" && d.sourcePath === "a"));
  const doc = result.model.documents.get("a")!;
  assert.ok(!doc.definition.states.some(s => s.initial));
  assert.equal(doc.views[0].view.stateName, "editing");
});

test("two uses of an empty partial host keep both incoming edges and inherited restrictions", () => {
  const entry = "05-reuse/profile-page-with-template.vspec.md";
  const sources = examples();
  sources.set(entry, sources.get(entry)!.replace("- L-ProfileSummaryHost", "- L-ProfileSummaryHost\n- L-ProfileSummaryHost")
    .replace("- gap: md", "- gap: md\n- disabled when: fetching"));
  const model = build(entry, sources);
  const view = model.documents.get(entry)!.views.find(v => v.view.stateName === "fetching")!;
  const hosts = readerPartialViews(model, view);
  assert.equal(hosts.length, 2);
  assert.equal(hosts[0].target, hosts[1].target);
  assert.notEqual(hosts[0].path.at(-1)?.item?.location.line, hosts[1].path.at(-1)?.item?.location.line);
  assert.ok(hosts.every(h => h.visibleInPreview && h.disabledInPreview));
});

test("variants targeting a state retain declaration order and a cycle blocks generation", () => {
  const source = transfer.replace(/### overlapping-reservation[\s\S]*?## Field Validations/u,
    "### A\n\n- state: overlap\n- before: overlap\n\n### B\n\n- state: overlap\n- before: overlap\n\n## Field Validations");
  const model = build("a", new Map([["a", source]]));
  const names = model.documents.get("a")!.views.filter(v => v.view.stateName === "overlap").map(v => v.view.title);
  assert.deepEqual(names, ["A", "B", "overlap"]);
  const cycle = source.replace("before: overlap", "before: B").replace("before: overlap", "before: A");
  assert.equal(buildReaderModel({entry:"a", sources: new Map([["a", cycle]])}).ok, false);
});

test("a late branch source is validated and restricts the same transition as an early source", () => {
  const late = transfer.replace("  - state: pending", "  - state: pending\n  - from: invalid");
  const early = transfer.replace("  - state: pending", "  - from: invalid\n  - state: pending");
  for (const source of [late, early]) {
    const doc = build("a", new Map([["a", source]])).documents.get("a")!;
    assert.deepEqual(doc.actions[0].steps[1].branches[0].transitions.map(t => t.from), ["invalid"]);
    assert.equal(doc.actions[0].steps[0].receives[0].validations[0].id, "V-Member");
    const bad = source.replace("  - from: invalid", "  - from: nonexistent");
    const result = buildReaderModel({ entry: "a", sources: new Map([["a", bad]]) });
    assert.equal(result.ok, false);
  }
});

test("inline YAML, shadowed dependencies, template diagnostics and repeated state mappings", () => {
  const sources = examples();
  const entry = "05-reuse/profile-page-with-template.vspec.md";
  const template = "05-reuse/template-shell.vspec.md";
  const original = sources.get(entry)!;
  sources.set(entry, original.replace(/template:\n  id: .*\n  src: .*/u,
    "template: {id: TPL-MYPAGE-SHELL, src: ./template-shell.vspec.md}"));
  const model = build(entry, sources);
  assert.match(model.uses[0].from.occurrence.raw, /^template: \{/);
  sources.set(entry, original.replace("  src:", "  src: wrong.vspec.md\n  src:"));
  assert.ok(buildReaderModel({entry, sources}).diagnostics.some(d => d.code === "reader.duplicateKey"));
  sources.set(entry, original.replace("- idle: loaded", "- idle: fetching\n    - idle: loaded"));
  assert.ok(buildReaderModel({entry, sources}).diagnostics.some(d => d.code === "reader.overwrittenEffect"));
  sources.set(entry, original);
  sources.set(template, sources.get(template)!.replace("- default: E-EmptySlotMessage", "- default: E-Nothing"));
  const invalid = buildReaderModel({entry, sources});
  assert.ok(invalid.diagnostics.some(d => d.sourcePath === template && d.line &&
    sources.get(template)!.split("\n")[d.line - 1].includes("E-Nothing")));
});

test("every occurrence is classified, including source-only prose, comments and metadata", () => {
  const text = transfer + "\n<!-- private -->\n";
  const model = build("a", new Map([["a", text]]));
  assert.equal(model.coverage.length, text.split("\n").length);
  assert.equal(model.coverage.find(l => l.occurrence.raw.includes("メール"))?.disposition, "supplement");
  assert.equal(model.coverage.find(l => l.occurrence.raw.includes("private"))?.disposition, "comment");
  assert.ok(model.coverage.filter(l => l.disposition === "linked").every(l => l.records.length > 0));
});

test("a project index never claims the line of a referenced template", () => {
  const sources = examples();
  const entry = "07-project-documents/vspec.project.md";
  const template = "07-project-documents/templates/account-shell.vspec.md";
  sources.set(entry, sources.get("07-project-documents/account-project.vspec.project.md")!
    .replace("screens:", "screens: # comment")
    .replace(/templates:\n  - id: .*\n    path: .*/u, "templates: [{id: TPL-ACCOUNT-SHELL, path: templates/account-shell.vspec.md}]"));
  const model = build(entry, sources);
  const registrations = model.uses.filter(u => u.kind === "registration");
  assert.equal(registrations.length, 3);
  const missing = new Map(sources);
  missing.delete(registrations[1].to);
  const failed = buildReaderModel({ entry, sources: missing });
  assert.ok(!failed.ok && failed.diagnostics.every(d => d.sourcePath !== entry || d.line !== 1));
  for (const use of registrations) assert.ok(use.from.occurrence.raw.includes("path:"));
  sources.set(template, sources.get(template)!.replace("- slot: content", "- slot: abc"));
  const bad = buildReaderModel({entry, sources});
  const diagnostics = bad.diagnostics.filter(d => d.message.includes("renders slot abc"));
  assert.ok(diagnostics.length && diagnostics.every(d => d.sourcePath === template));
});

test("reject merged requests, groups and update targets instead of picking one value", () => {
  for (const source of [
    transfer.replace("- request:", "- request:\n  - method: DELETE\n  - path: /other\n- request:"),
    transfer.replace("- request:", "- parallel: alpha\n- group: beta\n- request:"),
    transfer.replace("  - method: POST", "  - method: GET\n  - method: POST"),
    transfer.replace("  - state: pending", "  - state: pending\n  - update:\n    - target: L-Page\n    - target: L-Form")
  ]) {
    const result = buildReaderModel({ entry: "a", sources: new Map([["a", source]]) });
    assert.ok(!result.ok && result.diagnostics.some(d => d.code === "reader.overwrittenEffect"));
  }
});

test("a second slot for the same name and viewport cannot mask its sibling", () => {
  const sources = examples();
  const entry = "05-reuse/profile-page-with-template.vspec.md";
  sources.set(entry, sources.get(entry)! + "\n## Slot: content\n\n### L-Extra Other\n\n- stack\n\n#### Items\n\n- E-MemberIdText\n");
  const bad = buildReaderModel({entry, sources});
  assert.ok(!bad.ok && bad.diagnostics.some(d => d.code === "reader.ambiguousSlot"));
});

test("slot contracts and local layouts cannot silently discard same-name declarations", () => {
  const entry = "05-reuse/profile-page-with-template.vspec.md";
  const template = "05-reuse/template-shell.vspec.md";
  for (const file of [entry, template]) {
    const sources = examples();
    const text = sources.get(file)!;
    sources.set(file, file === entry
      ? text.replace("### L2:L-ProfileSummaryHost", "### L-ProfileSummaryHost Other\n\n- stack\n\n#### Items\n\n- E-MemberIdText\n\n### L2:L-ProfileSummaryHost")
      : text.replace("### content Main content", "### content Extra\n\n- default: E-Brand\n\n### content Main content"));
    const bad = buildReaderModel({entry, sources});
    assert.ok(!bad.ok && bad.diagnostics.some(d => d.sourcePath === file && d.code === "reader.ambiguousSlot"));
  }
});

test("replacing a partial hides only its content at the affected host, with the original path retained", () => {
  const entry = "05-reuse/profile-page-with-template.vspec.md";
  const sources = examples();
  sources.set(entry, sources.get(entry)!
    .replace("- L-ProfileSummaryHost\n", "- L-ProfileSummaryHost\n- L-OtherHost\n")
    .replace("## Elements", "### L-OtherHost Other\n\n- stack\n- partial:\n  - id: PRT-PROFILE-SUMMARY\n\n## Elements")
    .replace("partial: PRT-PROFILE-SUMMARY", "element: E-Notice")
    .replace("## Actions", "### E-Notice Banner\n\n- text: Updated\n\n## Actions") +
    "\n## Preview Scenarios\n\n### fresh\n\n- state: idle\n- cases:\n  - A-HandleProfileSummaryResponse.P1.success\n");
  const model = build(entry, sources);
  const doc = model.documents.get(entry)!;
  for (const fresh of [true, false]) {
    const v = doc.views.find(v => v.view.stateName === "idle" && !!v.view.scenario === fresh)!;
    const hosts = readerPartialViews(model, v);
    const html = renderMarkVSpecHtml(doc.composed, {
      state: "idle", viewport: v.view.viewport, renderPartial: () => "<b>PARTIAL</b>",
      layoutDisplayElements: new Map(v.view.displayEffects.map(d => [d.target!, d.element!]))
    });
    assert.equal(hosts.length, 2);
    assert.deepEqual(hosts.map(h => h.visibleInPreview), [!fresh, true]);
    assert.equal(hosts[0].replacedBy?.element, fresh ? "E-Notice" : undefined);
    assert.equal(hosts[0].path.at(-1)?.visibleInPreview, true);
    assert.equal(hosts.filter(h => h.visibleInPreview).length, html.split("<b>PARTIAL</b>").length - 1);
    assert.equal(html.includes('data-mm-id="E-Notice"'), fresh);
    assert.equal(v.placements.some(p => p.visibleInPreview && p.display?.element === "E-Notice"), fresh);
  }
});

test("a resolved partial suppresses fallback Items and nested actions without losing their source", () => {
  const entry = "05-reuse/profile-page-with-template.vspec.md";
  for (const nested of [false, true]) {
    const sources = examples();
    const wrapper = nested ? "- L-Fallback\n\n### L-Fallback Controls\n\n- stack\n\n#### Items\n\n" : "";
    sources.set(entry, sources.get(entry)!.replace("- E-RefreshProfileButton\n", "")
      .replace("## Elements", "#### Items\n\n" + wrapper + "- E-RefreshProfileButton\n\n## Elements"));
    const model = build(entry, sources);
    const doc = model.documents.get(entry)!;
    for (const screen of doc.views) {
      const [host] = readerPartialViews(model, screen);
      assert.ok(host.visibleInPreview);
      const options = { state: screen.view.stateName, viewport: screen.view.viewport };
      const html = renderMarkVSpecHtml(doc.composed, {
        ...options, renderPartial: () => renderMarkVSpecHtml(model.documents.get(host.file)!.composed,
          { state: host.state?.name, viewport: screen.view.viewport, includeStyles: false })
      });
      assert.match(html, /data-mm-id="E-ProfileName"/u);
      assert.doesNotMatch(html, /data-mm-id="E-RefreshProfileButton"/u);
      assert.match(renderMarkVSpecHtml(doc.composed, options), /data-mm-id="E-RefreshProfileButton"/u);
      const button = screen.placements.find(p => p.element.id === "E-RefreshProfileButton")!;
      assert.equal(button.visibleInPreview, false);
      assert.equal(button.triggers[0].visibleInPreview, false);
      assert.equal(button.triggers[0].actionId, "A-RefreshProfile");
      assert.equal(model.origin(button.item!)!.file, entry);
    }
  }
});

test("a scenario has a source only when its selected branches identify one state", () => {
  const entry = "page.vspec.md";
  const ref = "  - A-Receive.P1.business-rule-violation";
  for (const states of ["pending\n- overlap", "overlap\n- pending"]) {
    for (const from of ["pending", "overlap", undefined]) {
      const source = transfer.replace("#### From\n- pending", "#### From\n- " + states)
        .replace("  - response: 409", (from ? "  - from: " + from + "\n" : "") + "  - response: 409");
      const doc = build(entry, new Map([[entry, source]])).documents.get(entry)!;
      const view = doc.views.find(v => v.view.scenario)!.view;
      assert.equal(view.sourceStateId, from);
      assert.equal(view.displayStateId, "overlap");
      assert.equal(view.scenarioMode, !from ? undefined : from === "pending" ? "state-override" : "overlap");
      assert.equal(view.displayEffects.length, 1);
      assert.deepEqual(doc.actions[1].steps[0].branches[1].transitions.map(t => t.from),
        from ? [from] : states.split("\n- "));
    }
  }
  for (const extra of ["A-Transfer.P2.sent", "A-Receive.P1.failure"]) {
    const source = transfer.replace(ref, ref + "\n  - " + extra);
    const doc = build(entry, new Map([[entry, source]])).documents.get(entry)!;
    const view = doc.views.find(v => v.view.scenario)!.view;
    assert.equal(view.sourceStateId, extra.includes("Receive") ? "pending" : undefined);
    assert.equal(view.displayEffects.length, 1);
  }
});
