import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { evaluateScreen, initialRun, parseMarkVSpec } from "../src/index.js";
const source = readFileSync("../../examples/08-contracts/catalog.vspec.md", "utf8");
const spec = parseMarkVSpec(source);
test("one additional request per accepted and displayed route", () => {
  assert.deepEqual(spec.diagnostics, []);
  const run = initialRun(spec, "P1.allowed");
  assert.deepEqual(run("display").requests, ["/content"]);
  for (const event of ["update", "partial.render", "display"] as const) assert.deepEqual(run(event).requests, []);
  assert.deepEqual(initialRun(spec, "P1.allowed")("display").requests, ["/content"]);
  const discarded = initialRun(spec, "P1.allowed");
  discarded("discard");
  assert.deepEqual(discarded("display").requests, []);
  assert.deepEqual(initialRun(spec, "P1.denied")("display").requests, []);
  assert.equal(evaluateScreen(spec, { query: "page=", branch: "P1.allowed" }).status, "invalid");
});
test("invalid boundaries, stale receives and expired entry references fail", () => {
  const link = "after initial display: A-Content";
  for (const s of [
    ...["stop", "continue", "navigate: /next", link, "description: later"].map(t => source.replace(link, link + "\n  - " + t)),
    source.replace(link, "after initial display: A-Missing"),
    source.replace("#### From\n- loading", "#### From\n- loaded"),
    source.replace("type: screen", "type: partial"),
    source.replace("A-Content.P1.response", "A-Prepare.P1.response"),
    source.replace("page: ${model.検索条件.ページ番号}", "page: ${entry.restoreInput}")
  ]) assert(parseMarkVSpec(s).diagnostics.some(d => d.severity === "error"), s);
});

test("single stage initialization and unrelated updates need no boundary", () => {
  const server = source.slice(0, source.indexOf("### A-Content")).replace("  - after initial display: A-Content", "  - stop")
    + source.slice(source.indexOf("## Screen Data"));
  const serverOnly = parseMarkVSpec(server);
  assert.deepEqual(serverOnly.diagnostics, []);
  assert.deepEqual(initialRun(serverOnly)("display").requests, []);
  const request = source.slice(0, source.indexOf("### A-Prepare")).replace("page.load: A-Prepare", "page.load: A-Content")
    + source.slice(source.indexOf("### A-Content")).replace("#### From\n- loading", "#### From\n- before-load")
      .replace("- case: sent", "- case: sent\n  - state: loading");
  const requestOnly = parseMarkVSpec(request);
  assert.deepEqual(requestOnly.diagnostics, []);
  assert.deepEqual(initialRun(requestOnly)("display").requests, ["/content"]);
  const child = parseMarkVSpec(readFileSync("../../examples/05-reuse/profile-summary.partial.vspec.md", "utf8"));
  assert.deepEqual(initialRun(child)("partial.render").requests, []);
  assert.equal(initialRun(spec)("display").status, "unknown");
});

test("mixed page.load requires a boundary but server responses remain valid without one", () => {
  const mixed = source.replace("  - after initial display: A-Content", "  - stop")
    .replace("### A-Content Load content\n\n#### From\n- loading\n\n#### P1:", "#### P2:");
  const invalid = parseMarkVSpec(mixed);
  assert(invalid.diagnostics.some(d => d.code === "initial.invalid"));
  assert.deepEqual(initialRun(invalid, "P1.denied")("display").requests, []);
  const parallel = readFileSync("../../examples/03-actions/parallel-initial-load.vspec.md", "utf8")
    .replace("## Events", "## Entry Points\n\n### POST /search\n\n- params:\n  - q:\n    - type: string\n\n## Events");
  assert(!parseMarkVSpec(parallel).diagnostics.some(d => d.code === "initial.invalid"));
});
