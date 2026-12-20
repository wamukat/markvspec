import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";
import { load } from "cheerio";
import { exportHandoff } from "../src/index.js";

async function render(path: string, language = "en", edit = (s: string) => s) {
  const entry = "sample.vspec.md";
  const text = readFileSync("../../examples/" + path + ".vspec.md", "utf8").replace("locale: en", "locale: " + language);
  const result = await exportHandoff({ entry, sources: new Map([[entry, edit(text)]]) }, "html");
  assert.ok(result.ok, JSON.stringify(result.diagnostics));
  return load(new TextDecoder().decode(result.bytes));
}

test("a standard view can use a named sample without changing its source", async () => {
  for (const lang of ["ja", "en"]) {
    const $ = await render("02-states/redeem-pass", lang);
    const first = $("table").first().find("tbody tr").first();
    assert.match(first.text(), /PassService\.redeem\(\).*HTTP/u);
    assert.equal(first.find('a[href="#d1-f2"]').length, 1);
    for (const n of [82, 95, 98, 58, 59]) assert.equal(first.find('a[href="#d1-l' + n + '"]').length, 1);
    assert.match(first.text(), lang === "ja" ? /標準図.*表示例 barcode.*例示値 PASS-042.*取得元.*data.barcode/u :
      /Standard view.*Example barcode.*sample PASS-042.*Source.*data.barcode/u);
    assert.doesNotMatch(first.next().text(), /PASS-042/u);
  }
});

test("field steps cite the control constraints separately from validation guards", async () => {
  const $ = await render("03-actions/single-field-validation");
  const table = $("table").first();
  assert.match(table.text(), /min length 3.*pattern.*Initial 18.*Min 13.*Max 120.*Step size 1.*Apply constraint when/u);
  const source = table.find('a[href="#d1-l84"]');
  assert.equal(source.length, 1);
  assert.match(source.closest("tr").text(), /A-CheckFields.*P1.*Check 3\/3.*V-AgeRange/u);
  assert.match($(source.attr("href")!).closest("tr").text(), /step1/iu);
  assert.equal(table.find("tbody tr").last().find('a[href="#d1-f2"]').length, 0);
  const back = $('a[href^="#checks-"]').last();
  assert.equal(table.find(back.attr("href")!).length, 1);
});

test("tab selection specifies a state and stop without declaring a request", async () => {
  const $ = await render("04-real-world-screens/tabs-settings");
  const rows = $("table").first().find("tbody tr");
  assert.equal(rows.length, 2);
  for (const row of rows) assert.match($(row).text(), /No HTTP request or server call specified.*Stop/u);
  assert.match(rows.last().text(), /billing-tab.*Same-state example billing-direct-link/u);
});

test("HTTP arguments and display examples stay scoped to their steps and branches", async () => {
  const $ = await render("04-real-world-screens/login-basic");
  const rows = $("table").first().find("tbody tr");
  assert.match(rows.first().text(), /Display instruction not applied.*Example citing case idle-validation-error/u);
  assert.doesNotMatch(rows.first().text(), /idle-request-error|idle-auth-error/u);
  assert.match(rows.text(), /POST.*\/login.*email.*E-EmailInput.value/u);
});

test("outcomes cite each sample set once without repeating its contents", async () => {
  for (const lang of ["ja", "en"]) {
    const $ = await render("02-states/scenario-samples", lang);
    const index = $("table").first();
    assert.doesNotMatch(index.text(), /Morgan Lee|Sam Carter|Alex Rivera/u);
    const cases = index.find("tbody tr").filter((_, row) => $(row).text().includes("HTTP 200"));
    assert.equal(cases.length, 2);
    for (const n of [150, 157, 191, 199]) assert.equal(cases.find('a[href="#d1-l' + n + '"]').length, 2);
    for (const n of [173, 181]) {
      assert.equal(cases.first().find('a[href="#d1-l' + n + '"]').length, 0);
      assert.equal(cases.last().find('a[href="#d1-l' + n + '"]').length, 1);
    }
    assert.match($("#d1-l181").closest("tr").text(), /Sam Carter/u);
  }
});

test("long and repeated samples retain links to the value in the definition", async () => {
  const long = "PASS-042".repeat(16);
  for (const value of ["PASS-042", long]) {
    const $ = await render("02-states/redeem-pass", "en",
      text => text.replace("PASS-042", value).replace("state: complete", "state: barcode"));
    const index = $("table").first();
    assert.equal(index.text().split(value).length - 1, value === long ? 0 : 1);
    assert.equal(index.find('a[href="#d1-l98"]').length, 2);
    assert.ok($("#d1-l98").closest("tr").text().includes(value));
  }
});
