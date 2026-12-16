import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { evaluateScreen, parseMarkVSpec, renderMarkVSpecHtml, initialRun } from "../src/index.js";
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
