import assert from "node:assert/strict";
import test from "node:test";
import { readFileSync } from "node:fs";
import { composeMarkVSpecTemplate, parseMarkVSpec, readScreenData, renderMarkVSpecHtml } from "../src/index.js";

const source = readFileSync("../../examples/06-structured-sections/screen-data.vspec.md", "utf8");
const block = source.slice(source.indexOf("#### Data"), source.indexOf("#### From"));
const declarations = block.slice("#### Data".length).trim();

test("moving Data keeps the typed model paths independent of declaration site", () => {
  const inline = parseMarkVSpec(source);
  const moved = parseMarkVSpec(source.replace(block, "") + "\n" + declarations);
  for (const result of [inline, moved]) {
    assert.deepEqual(result.diagnostics, []);
    assert.deepEqual(result.dataReferences?.map(r => [r.path, r.type]), [
      ["登録入力.mailAddressPc", "string"], ["登録入力.consent", "boolean"]
    ]);
    assert.equal(result.dataReferences?.[0].definitionLine, result.screenData?.find(d => d.name === "登録入力")?.fields[0].line);
  }
  const completed = parseMarkVSpec(source.replace("登録入力.mailAddressPc}", "完了情報.number}"));
  assert.equal(completed.dataReferences?.[0].type, "integer");
  assert.equal(inline.screenData?.[0].actionId, "A-Send");
  assert.equal(moved.screenData?.[1].actionId, undefined);
  assert.deepEqual(inline.actions[0].processSteps.map(step => step.marker), ["P1"]);
});

test("declarations do not supply data or turn missing values into null or false", () => {
  const path = "完了情報.number";
  assert.deepEqual(readScreenData(path), { status: "unknown" });
  assert.deepEqual(readScreenData(path, { 完了情報: {} }), { status: "missing" });
  for (const value of [null, 0, false, ""]) {
    assert.deepEqual(readScreenData(path, { 完了情報: { number: value } }), { status: "supplied", value });
  }
  assert.equal(readScreenData("constructor", {}).status, "missing");
});

test("duplicate, unknown and unsupported declarations point at the offending line", () => {
  for (const [text, offending] of [
    [source + "\n" + declarations, "- 登録入力: object"],
    [source.replace(block, ""), "    - email:"],
    [source.replace("mailAddressPc}", "typo}"), "    - email:"],
    [source.replace("  - fields:", "  - optional: true\n  - fields:"), "  - optional:"],
    [source.replace("number: integer", "number: float"), "    - number:"]
  ]) {
    const line = text.slice(0, text.lastIndexOf(offending)).split("\n").length;
    assert(parseMarkVSpec(text).diagnostics.some(d => d.severity === "error" && d.line === line), offending);
  }
});

test("composition never fills an undeclared model path from another document", () => {
  const template = parseMarkVSpec(source.replaceAll("SCR-REGISTRATION", "TPL-HEADER").replace("type: screen", "type: template"));
  const screen = parseMarkVSpec(source.replace(block, ""));
  const composed = composeMarkVSpecTemplate(template, screen);
  assert.deepEqual(composed.dataReferences?.filter(r => r.path.endsWith("consent")).map(r => [r.documentId, r.type]),
    [["TPL-HEADER", "boolean"], ["SCR-REGISTRATION", undefined]]);
});

test("template visibility cannot read a same-named screen value", () => {
  const template = parseMarkVSpec(source.replaceAll("SCR-REGISTRATION", "TPL-HEADER")
    .replace("type: screen", "type: template")
    .replace("- label: Submit", "- label: TemplateOnly\n- visible when: ${model.登録入力.consent}"));
  const composed = composeMarkVSpecTemplate(template, parseMarkVSpec(source.replaceAll("E-Send", "E-Other")));
  assert.doesNotMatch(renderMarkVSpecHtml(composed, { modelValues: { "model.登録入力.consent": true } }), /TemplateOnly/);
  assert.match(renderMarkVSpecHtml(composed, { modelValues: { "template:model.登録入力.consent": true } }), /TemplateOnly/);
});

test("request parameter names do not inherit element or rule exceptions", () => {
  const text = source.replace("email:", "src:").replace("consent: ${", "description: ${")
    .replace("mailAddressPc}", "bad}").replace("consent}", "missing}")
    .replace("## Screen Data", "### Section Notes\n\n- ${model.notes}\n\n## Screen Data")
    + "\n### Section Notes\n\n- This list is prose.\n";
  const parsed = parseMarkVSpec(text);
  assert.deepEqual(parsed.dataReferences?.map(ref => ref.path), ["登録入力.bad", "登録入力.missing"]);
  assert.equal(parsed.diagnostics.length, 2);
  assert(parsed.diagnostics.every(d => d.message.includes("Unknown Screen Data reference")));
});
