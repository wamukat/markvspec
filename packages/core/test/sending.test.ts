import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { evaluateScreen, parseMarkVSpec, requests } from "../src/index.js";

const source = (name: string) => readFileSync("../../examples/08-contracts/" + name + ".vspec.md", "utf8");
const form = source("preferences");
const catalog = source("catalog");
const spec = parseMarkVSpec(form);
const row = (checked: unknown, i: number) => ({ "E-Id": { value: i }, "E-Name": { value: "" }, "E-InterestCheckbox": { checked } });
test("only omit the unchecked row's flag, preserving siblings and indexes", () => {
  assert.deepEqual(spec.diagnostics, []);
  const [group] = requests(spec, undefined, { rows: { interestList: [true, false, true].map(row) } });
  assert.equal(group.ready, true);
  assert.deepEqual(group.params.filter(p => p.status === "send").map(p => [p.name, "value" in p && p.value]), [
    ["interestList[0].attrId", 0], ["interestList[1].attrId", 1], ["interestList[2].attrId", 2],
    ["interestList[0].attrName", ""], ["interestList[1].attrName", ""], ["interestList[2].attrName", ""],
    ["interestList[0].interestFlg", "1"], ["interestList[2].interestFlg", "1"]
  ]);
  assert.equal(requests(spec)[0].ready, false);
  assert.equal(requests(spec, undefined, { rows: { interestList: [row(0, 0)] } })[0].ready, false);
});
test("false skips value access, including missing data, but still checks declarations", () => {
  const changed = form.replace('"1"', 'E-Name.value').replace("    - interestList[].attrName: E-Name.value\n", "");
  for (const checked of [true, false]) {
    const { "E-Name": _, ...controls } = row(checked, 1);
    assert.equal(requests(parseMarkVSpec(changed), undefined, { rows: { interestList: [controls] } })[0].ready, !checked);
  }
  for (const text of [changed.replace("E-Name.value", "E-Bad.value"), form.replace("data.interestList", "data.other"),
    form.replace("      - send", "    - send"), form.replace("      - send", "      - send when: false\n      - send"),
    form.replace('"1"', '${model.absent}')]) {
    assert.ok(parseMarkVSpec(text).diagnostics.some(d => d.severity === "error"));
  }
});
test("explicit nullable query omission and primitive contracts", () => {
  for (const status of ["0", "1", ""]) {
    const request = evaluateScreen(parseMarkVSpec(catalog), { query: "usageStatus=" + status }).requests![0];
    assert.equal(request.ready, true);
    const param = request.params[1];
    assert.equal(param.status, status ? "send" : "omitted");
    if (status) assert.equal("value" in param && param.value, status);
  }
  for (const value of ["null", "false", "0", '""']) {
    const changed = catalog.replace("usageStatus: ${model.検索条件.利用状態}", "usageStatus: " + value).replace("${model.検索条件.利用状態} != null", "true");
    assert.equal(evaluateScreen(parseMarkVSpec(changed), { query: "" }).requests![0].ready, value !== "null");
  }
});

test("unguarded rows still require a unique source and key", () => {
  const plain = form.replace("      - send when: E-InterestCheckbox.checked", "");
  for (const source of [plain.replace("data.interestList", "data.other"),
    plain.replace("  - params:", '  - params:\n    - interestList[0].interestFlg: "0"')]) {
    const parsed = parseMarkVSpec(source);
    assert.ok(parsed.diagnostics.some(d => d.severity === "error"));
    assert.equal(requests(parsed, undefined, { rows: { interestList: [row(true, 0)] } })[0].ready, false);
  }
});

test("compound send guards validate every control and read only necessary same-row values", () => {
  const parse = (guard: string) => parseMarkVSpec(form.replace("E-InterestCheckbox.checked", guard));
  const checked = "E-InterestCheckbox.checked";
  const rows = { interestList: [true, false, true].map(row) };
  for (const guard of [checked + " AND true", "NOT (E-Id.value = 1) AND " + checked, checked + ' AND E-Name.value != "E-Missing.checked"']) {
    const parsed = parse(guard);
    assert.deepEqual(parsed.diagnostics, []);
    const [group] = requests(parsed, undefined, { rows });
    assert.deepEqual(group.params.slice(-3).map(p => p.status), ["send", "omitted", "send"]);
  }
  for (const guard of ["false AND E-Missing.checked", "E-Name.checked OR true", checked + " AND (", "E-Name.invalid AND true"]) {
    assert.ok(parse(guard).diagnostics.some(d => d.severity === "error"), guard);
  }
  const other = parseMarkVSpec(form.replace("E-InterestCheckbox.checked", checked + " AND true")
    .replace(/data\.interestList(?![\s\S]*data\.interestList)/, "data.other"));
  assert.ok(other.diagnostics.some(d => d.severity === "error"));
  const missing = { interestList: [row(undefined, 0)] };
  assert.equal(requests(parse("true OR " + checked), undefined, { rows: missing })[0].ready, true);
  assert.equal(requests(parse("false OR " + checked), undefined, { rows: missing })[0].ready, false);
});
