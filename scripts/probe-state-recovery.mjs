import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import { pathToFileURL } from "node:url";

// Run from the repository root. Fixture contracts are review inputs, not DSL.
const { parseMarkVSpec, actionTransitionCaseReference } =
  await import(pathToFileURL(resolve("packages/core/dist/index.js")));
const original = readFileSync("examples/02-states/async-loading.vspec.md", "utf8").replaceAll("\r\n", "\n");
function replace(before, after) {
  assert.equal(original.split(before).length, 2, `Expected one occurrence of ${before}`);
  return original.replace(before, after);
}
const missingFailure = original.replace(/- case: failure\n[\s\S]*$/u, "");
assert.notEqual(missingFailure, original);
const noRetry = replace("- fetch-error\n#### P1:", "#### P1:");
const retry = { from: "fetch-error", via: "A-RefreshItems.P1.sent", to: "fetching" };
const failure = { from: "fetching", via: "A-HandleItemsResponse.P1.failure", to: "fetch-error" };
const contract = { retry, failure };
const cases = [
  ["baseline", original, contract, "pass"],
  ["unreachable", replace("- idle*", "- idle*\n- orphan"), contract, "unreachable"],
  ["retry removed", noRetry, contract, "no-retry"],
  ["required failure", missingFailure, contract, "missing-failure"],
  ["unspecified failure", missingFailure, { retry }, "review-failure"],
  ["intentional end", replace("- empty\n- fetch-error\n####", "- fetch-error\n####"),
    { ...contract, terminal: "empty" }, "terminal"],
  ["screen exit", original + "\n- case: leave\n  - navigate: SCR-DETAIL\n", contract, "exit"],
  ["free condition", replace("#### P1: Process Send request",
    "#### P1: Process Send request\n- when: Operator approves the request"), contract, "review-condition"],
  ["unspecified retry", noRetry, { failure }, "review-retry"]
];

function inspect(source, requirements) {
  const { states, actions, diagnostics } = parseMarkVSpec(source);
  assert.deepEqual(diagnostics.filter(d => d.severity === "error" || d.severity === "warning"), []);
  const names = states.map(s => s.name);
  const edges = actions.flatMap(action => action.transitions.map(t => ({
    from: t.from, via: actionTransitionCaseReference(action, t.result), to: t.to,
    line: t.location.line, conditional: action.processSteps.some(p => p.when.length || p.skipWhen.length)
  })));
  const guarded = edges.find(e => e.conditional);
  if (guarded) return ["review-condition", guarded];
  const reached = new Set(states.filter(s => s.initial).map(s => s.name));
  for (const state of reached) {
    for (const edge of edges) {
      if (edge.from === state && names.includes(edge.to)) reached.add(edge.to);
    }
  }
  const orphan = states.find(s => !reached.has(s.name));
  if (orphan) return ["unreachable", { state: orphan.name, line: orphan.location.line }];
  for (const [key, probe] of [["failure", failure], ["retry", retry]]) {
    const expected = requirements[key] ?? probe;
    const found = edges.some(e => e.from === expected.from && e.via === expected.via && e.to === expected.to);
    if (!found) {
      const status = requirements[key] ? (key === "retry" ? "no-retry" : "missing-failure") : "review-" + key;
      return [status, { absent: expected, adjacent: edges.filter(e => e.from === expected.from || e.to === expected.from) }];
    }
  }
  const exit = edges.find(e => !names.includes(e.to));
  if (exit) return ["exit", exit];
  const terminal = names.find(name => !edges.some(e => e.from === name));
  if (terminal) return [terminal === requirements.terminal ? "terminal" : "review-end", edges.find(e => e.to === terminal)];
  return ["pass", { reached: [...reached] }];
}

for (const [name, source, requirements, expected] of cases) {
  const [actual, evidence] = inspect(source, requirements);
  console.log(JSON.stringify({ name, expected, actual, evidence }));
  assert.equal(actual, expected, name);
}
