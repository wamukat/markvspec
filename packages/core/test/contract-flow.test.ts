import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { decisions, requests, evaluateScreen, parseMarkVSpec, renderMarkVSpecHtml, initialRun } from "../src/index.js";
const source = (name: string) => readFileSync("../../examples/08-contracts/" + name + ".vspec.md", "utf8");
const [start, check, done, catalog] = ["enroll", "review", "receipt", "catalog"].map(name => parseMarkVSpec(source(name)));

test("draft, confirmation, one-time completion, decision and rendered notice", () => {
  const draft = { name: "Example" };
  const next = evaluateScreen(start, { transferCase: "A-Go.P1.next", model: { draft } });
  const handoffs = next.transfer!.handoffs;
  const read = evaluateScreen(check, { transferCase: "A-Go.P1.read", handoffs });
  assert.deepEqual(read.transfer?.model?.draft, draft);
  for (const number of [null, "123"]) {
    const receipt = { number, failed: true, ...(number ? { mail: false, social: false } : {}) };
    const saved = evaluateScreen(check, { transferCase: "A-Go.P1.accepted", handoffs, model: { receipt } });
    const result = evaluateScreen(done, { transferCase: "A-Go.P1.first", handoffs: saved.transfer!.handoffs });
    const expected = number ? "login" : "email";
    assert.deepEqual(result.transfer?.handoffs, {});
    assert.deepEqual(result.results?.showError, { status: "known", value: !number });
    assert.deepEqual(result.display?.[0].result, { status: "known", value: expected });
    const wire = renderMarkVSpecHtml(done, { snapshot: { model: result.transfer?.model }, includeStyles: false });
    assert.ok(wire.includes(">" + expected + "</"));
    assert.equal(evaluateScreen(done, { transferCase: "A-Go.P1.first", handoffs: result.transfer?.handoffs }).status, "invalid");
  }
});

test("one request per navigation, page changes, typed status and expired indirect entry", () => {
  const extended = parseMarkVSpec(source("catalog") + [
    "", "## Business Rules", "", "### R-Restore Restore", "", "#### Inputs", "",
    "- flag: ${entry.restoreInput}", "", "#### Results", "", "- restore: boolean",
    "  - from: ${input.flag}", "- again: boolean", "  - from: ${rule.restore}", ""
  ].join("\n"));
  assert.deepEqual(extended.diagnostics, []);
  for (const status of ["0", "1", ""]) {
    const query = "page=2&restoreInput=true&usageStatus=" + status;
    const report = evaluateScreen(extended, { query, branch: "P1.allowed" });
    assert.equal(report.results?.again.status, "unknown");
    assert.deepEqual(report.initialization?.requests, ["/content"]);
    const params = report.requests![0].params;
    assert.equal("value" in params[0] && params[0].value, 2);
    assert.equal(params[1].status, status ? "send" : "omitted");
    const run = initialRun(catalog, "P1.allowed");
    assert.deepEqual(["display", "partial.render", "update", "display"].flatMap(e => run(e as Parameters<typeof run>[0]).requests), ["/content"]);
  }
  assert.deepEqual(initialRun(catalog, "P1.denied")("display").requests, []);
});

test("changing filters resets page, subsequent pagination uses accepted status without repeating the parent request", () => {
  const child = parseMarkVSpec([
    "---", "id: PRT-Panel", "type: partial", "title: Panel", "---", "", "# PRT-Panel Panel", "",
    "## States", "", "- loaded*", "", "## Layout: desktop", "", "### L-Panel Panel", "", "- stack", "",
    "#### Items", "", "- E-Title", "", "## Elements", "", "### E-Title Text", "", "- text: Results", "",
    "## Events", "", "- partial.render: A-Build", "", "## Actions", "", "### A-Build Build", "",
    "#### From", "- loaded", "", "#### P1: Process Build panel", "", "- server:", "  - Build the requested page",
    "- case: success", "  - stop", ""
  ].join("\n"));
  assert.deepEqual(child.diagnostics, []);
  const builds = child.actions.filter(action => action.triggeredBy === "partial.render");
  assert.equal(builds.length, 1);
  const childRequests = builds.flatMap(action => action.processSteps.flatMap(step =>
    step.details.filter(d => d.key === "request.path" || d.key === "request").map(d => d.value)));
  const initial = evaluateScreen(catalog, { query: "page=3&usageStatus=1", branch: "P1.allowed" });
  const model = initial.input!.model!;
  assert.deepEqual([...(initial.initialization?.requests ?? []), ...childRequests], ["/content"]);
  assert.equal(initial.requests![0].params[0].status, "send");
  function panel(action: string, current: object, selection: object) {
    const step = catalog.actions.find(a => a.id === action)!.processSteps[0];
    const paths = step.details.filter(d => d.key === "request.path").map(d => d.value);
    assert.deepEqual([...paths, ...childRequests], ["/panel"]);
    const projection = requests(catalog, decisions(catalog, { model: { 検索条件: current, selection } }))
      .find(r => r.step === action + ".P1")!;
    assert.ok(projection.ready);
    return Object.fromEntries(projection.params.flatMap(p => "value" in p ? [[p.name, p.value]] : []));
  }
  let current = model.検索条件 as Record<string, unknown>;
  assert.equal(current.ページ番号, 3);
  for (const status of ["0", null, "1"]) {
    const changed = panel("A-Filter", current, { status });
    const expected = status === null ? {} : { usageStatus: status };
    assert.deepEqual(changed, { page: 1, ...expected });
    // The server has accepted this response. Dispatch alone does not change current.
    assert.equal(current.ページ番号, 3);
    current = { ページ番号: changed.page, 利用状態: changed.usageStatus ?? null };
    const paged = panel("A-Page", current, { page: 3 });
    assert.deepEqual(paged, { page: 3, ...expected });
    current = { ...current, ページ番号: paged.page };
  }
});
