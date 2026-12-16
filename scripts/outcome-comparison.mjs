// Rehearsal only. The tables are transcribed evidence, not a new authoring format.
// All symbols belong to the same synthetic snapshot of one cancellation flow.
import assert from "node:assert/strict";
import { performance } from "node:perf_hooks";

const revision = "booking-r1";
const screen = "SCR-BOOKING";
const action = "A-Cancel";
const processId = "P1";

// Action case, effect, expected value, linked rule, implementation branch, test
// symbol. All navigations represent a redirect without arguments. Display checks
// compare the error target, not the message. A null link means untraced evidence.
const cases = [
  ["accepted", "navigate", "/bookings", "R-List", "ok", "ok_redirect"],
  ["archived", "navigate", "/archive", "R-Archive", "old", "old_redirect"],
  ["queued", "navigate", "/queue", "R-Queue", null, "queued_redirect"],
  ["cancelled", "state", "done", "R-Done", "done", "final_state"],
  ["pending", "state", "waiting", "R-Wait", "pending", "pending_state"],
  ["expired", "state", "idle", "R-Expired", null, "expired_state"],
  ["invalid", "display.target", "E-Code.error", "R-Code", "invalid", "invalid_error"],
  ["locked", "display.target", "E-Date.error", "R-Lock", "locked", "locked_error"],
  ["denied", "display.target", "E-Name.error", "R-Name", null, "denied_error"]
];

// An object is verified evidence for a single property. A string is an
// unresolved note, even if it contains the requested value.
const rules = {
  "R-List": { navigate: "/archive" },
  "R-Archive": "return to history",
  "R-Queue": { navigate: "/queue" },
  "R-Done": { state: "done" },
  "R-Wait": { state: "idle" },
  "R-Expired": "reset if possible",
  "R-Code": "show the issue near E-Code.error",
  "R-Lock": { "display.target": "E-Date.error" },
  "R-Name": { "display.target": "E-Code.error" }
};
const branches = {
  ok: { navigate: "/bookings" },
  old: { navigate: "/bookings" },
  done: { state: "waiting" },
  pending: { state: "waiting" },
  invalid: { "display.target": "E-Code.error" },
  locked: { "display.target": "E-Name.error" }
};
const tests = {
  ok_redirect: { status: 302 },
  old_redirect: { navigate: "/archive" },
  queued_redirect: { navigate: "/bookings" },
  final_state: { status: 200 },
  pending_state: { state: "done" },
  expired_state: { state: "idle" },
  invalid_error: { "display.target": "E-Name.error" },
  locked_error: { status: 403 },
  denied_error: { "display.target": "E-Name.error" }
};

function compare(expected, effect, table, symbol) {
  if (symbol === null) return ["hold", "untraced branch"];
  assert.ok(Object.hasOwn(table, symbol), "unknown evidence symbol " + symbol);
  const record = table[symbol];
  if (typeof record === "string") return ["hold", "prose: " + record];
  if (!Object.hasOwn(record, effect)) return ["hold", "only status " + record.status];
  const actual = record[effect];
  return [expected === actual ? "match" : "conflict", actual];
}

const sources = [["rules", rules], ["branches", branches], ["tests", tests]];
function review() {
  return cases.flatMap(([name, effect, expected, ...links]) =>
    sources.map(([source, table], i) => {
      const [result, evidence] = compare(expected, effect, table, links[i]);
      return {
        revision, screen, action, process: processId, case: name, effect,
        expected, source: "cases." + name, against: source,
        symbol: links[i], result, evidence
      };
    })
  );
}

const start = performance.now();
const rows = review();
const elapsed = performance.now() - start;

// Frozen manual classifications, in case order and then rules / branches / tests.
const baseline = ["X=H", "HX=", "=HX", "=XH", "X=X", "HH=", "H=X", "=XH", "XH="];
const marks = { match: "=", conflict: "X", hold: "H" };
assert.equal(rows.map(row => marks[row.result]).join(""), baseline.join(""));

if (process.argv.includes("--json")) {
  console.log(JSON.stringify(rows, null, 2));
} else {
  console.log({ revision, screen, action, process: processId, comparisonMs: elapsed });
  console.table(rows.map(({ case: name, effect, against, symbol, expected, evidence, result }) =>
    ({ case: name, effect, against, symbol, expected, evidence, result })
  ));
}
