import assert from "node:assert/strict";
import { readFileSync, readdirSync } from "node:fs";
import test from "node:test";
import { buildReaderModel, readerPartialViews, parseMarkVSpec, type ReaderModel } from "../src/index.js";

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
  const hosts = doc.views.flatMap(v => readerPartialViews(model, doc, v));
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
