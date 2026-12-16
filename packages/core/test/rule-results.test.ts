import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { composeMarkVSpecTemplate, parseMarkVSpec } from "../src/index.js";

const source = readFileSync("../../examples/06-structured-sections/rule-results.vspec.md", "utf8");
const batch = source.slice(source.indexOf("- each:"), source.indexOf("- 確認可能:"));
const individual = `- 性別区分: enum(required, optional, hidden)
  - from: \${model.profile.genderCode}
- 会員名区分: enum(required, optional, hidden)
  - from: \${model.profile.nameCode}
`;

test("each expands by explicit name and input, independently of order and rule ID", () => {
  for (const text of [source, source.replace(batch, individual).replace("R-Fields", "R-Renamed")]) {
    const parsed = parseMarkVSpec(text);
    assert.deepEqual(parsed.diagnostics, []);
    const items = parsed.rules[0].results!;
    assert.equal(items.length, 3);
    for (const [name, key] of [["性別区分", "genderCode"], ["会員名区分", "nameCode"]]) {
      const entry = items.find(r => r.name === name)!;
      assert.equal(entry.from, "${model.profile." + key + "}");
      assert.deepEqual(entry.values, ["required", "optional", "hidden"]);
      assert.equal(entry.status, "unevaluated");
    }
    assert.equal(items[2].type, "boolean");
    assert.match(items[2].from, /reviewer/);
    assert.deepEqual(parsed.ruleReferences?.map(ref => ref.section), ["Layout", "Elements", "Actions", "Validations"]);
    assert(parsed.ruleReferences?.every(ref => ref.ruleId === parsed.rules[0].id && ref.definitionLine));
  }
});

test("batch, individual and cross-rule name collisions are errors at the second declaration", () => {
  for (const prefix of ["", "### R-Other Other policy\n\n#### Results\n\n"]) {
    const text = source + "\n" + prefix + individual;
    const parsed = parseMarkVSpec(text);
    const duplicates = parsed.diagnostics.filter(d => d.message.includes("Duplicate rule result"));
    assert.equal(duplicates.length, 2);
    assert.equal(duplicates[0].line, text.slice(0, text.lastIndexOf("- 性別区分")).split("\n").length);
  }
  const collision = parseMarkVSpec(source.replace("性別区分: $", "会員名区分: $"));
  assert(collision.diagnostics.some(d => d.message.includes("Duplicate rule result")));
});

test("rejects missing bindings, invalid types and unresolved references", () => {
  for (const invalid of [
    source.replace("enum(required, optional, hidden)", "enum(visible, visible)"),
    source.replace("boolean", "string"),
    source.replace("${model.profile.genderCode}", ""),
    source.replace("${rule.確認可能}", "${rule.unknown}"),
    source.replace(batch, "- each: boolean\n")
  ]) assert(parseMarkVSpec(invalid).diagnostics.some(d => d.code === "ruleResult.invalid"), invalid);
});

test("template results never resolve a missing screen definition", () => {
  const template = parseMarkVSpec(source.replaceAll("SCR-PREFERENCES", "TPL-BASE").replace("type: screen", "type: template"));
  const composed = composeMarkVSpecTemplate(template, parseMarkVSpec(source.replace(batch, "")));
  const refs = composed.ruleReferences?.filter(r => r.name === "性別区分");
  assert.deepEqual(refs?.map(r => [r.documentId, r.ruleId]), [["TPL-BASE", "R-Fields"], ["SCR-PREFERENCES", undefined]]);
});

test("Markdown emphasis never aliases result names, enum members or model paths", () => {
  for (const doc of [source, source.replace(batch, individual)]) {
    const text = doc.replaceAll("会員名区分", "_ready_").replaceAll("性別区分", "ready")
      .replaceAll("= required", "= _ok_")
      .replaceAll("nameCode", "_code_").replaceAll("required, optional", "_ok_, ok");
    const result = parseMarkVSpec(text);
    assert.deepEqual(result.diagnostics, []);
    const entry = result.rules[0].results?.find(r => r.name === "_ready_");
    assert.equal(entry?.from, "${model.profile._code_}");
    assert.deepEqual(entry?.values, ["_ok_", "ok", "hidden"]);
    assert.equal(result.ruleReferences?.[0].name, "_ready_");
    assert.equal(result.validations[0].properties.when, "${rule._ready_} = _ok_");
    const missing = parseMarkVSpec(text.replace("_ready_:", "other:"));
    assert(missing.diagnostics.some(d => d.message.includes("Unknown rule result: rule._ready_")));
  }
});
