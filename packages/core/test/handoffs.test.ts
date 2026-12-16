import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { applyTransfers, parseMarkVSpec, transferDiagnostics } from "../src/index.js";
const source = (name: string) => readFileSync("../../examples/08-contracts/" + name + ".vspec.md", "utf8");
const [enroll, review, receipt] = ["enroll", "review", "receipt"].map(name => parseMarkVSpec(source(name)));
const endpoint = "SCR-REVIEW.A-Go.P1.accepted.completion";
test("only the accepted operation supplies a consumable receipt", () => {
  for (const s of [enroll, review, receipt]) assert.deepEqual(transferDiagnostics(s, [enroll, review, receipt]), []);
  const draft = { name: "Example", session: "opaque" };
  const saved = applyTransfers(enroll, "A-Go.P1.next", { draft });
  assert.deepEqual(applyTransfers(review, "A-Go.P1.read", {}, saved.handoffs).model?.draft, draft);
  const failed = applyTransfers(review, "A-Go.P1.rejected", { draft }, saved.handoffs);
  assert.equal(failed.handoffs?.[endpoint], undefined);
  assert.deepEqual(applyTransfers(enroll, "A-Go.P1.retry", {}, failed.handoffs).model?.draft, draft);
  const result = { number: null, failed: true };
  const ok = applyTransfers(review, "A-Go.P1.accepted", { receipt: result }, saved.handoffs);
  const first = applyTransfers(receipt, "A-Go.P1.first", {}, ok.handoffs);
  assert.deepEqual(first.model?.receipt, result);
  assert.deepEqual(first.handoffs, {});
  assert.equal(applyTransfers(receipt, "A-Go.P1.first", {}, first.handoffs).status, "invalid");
});
test("missing object, missing number, conditional supply and type conflicts", () => {
  const read = (payload: unknown) => applyTransfers(receipt, "A-Go.P1.first", {}, { [endpoint]: payload });
  for (const value of [undefined, {}, { failed: false }, { number: "N", failed: false },
    { number: null, mail: "false", failed: true }]) assert.equal(read(value).status, "invalid");
  assert.equal(read({ number: "N", mail: false, social: false, failed: false }).status, "applied");
  for (const invalid of [source("receipt").replace(".accepted.", ".rejected."), source("receipt").replace("failed: boolean", "failed: string")]) {
    assert(transferDiagnostics(parseMarkVSpec(invalid), [review]).some(d => d.severity === "error" && d.line));
  }
  const external = parseMarkVSpec(source("review").replace("name: string", "name: string\n    - extra: string"));
  assert(transferDiagnostics(external, [enroll]).some(d => d.severity === "info"));
});

test("defined no-op branches preserve current data and pending publications", () => {
  for (const [spec, name] of [[receipt, "redisplay"], [review, "back"]] as const) {
    const model = { current: true }, handoffs = { pending: true };
    assert.deepEqual(applyTransfers(spec, "A-Go.P1." + name, model, handoffs), { status: "applied", model, handoffs });
    assert.equal(applyTransfers(spec, "A-Go.P1.typo").status, "invalid");
  }
});
