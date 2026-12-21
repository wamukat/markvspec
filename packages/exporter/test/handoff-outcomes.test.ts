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
    assert.match(first.text(), lang === "ja" ? /サーバー処理.*HTTP指定なし/u : /Server call.*no HTTP request specified/u);
    assert.doesNotMatch(first.text(), /PassService/u);
    assert.match($("#d1-l82").closest("tr").text(), /PassService\.redeem\(\)/u);
    assert.equal(first.find('a[href="#d1-f2"]').length, 1);
    for (const n of [95, 98, 58, 59]) assert.equal(first.find('a[href="#d1-l' + n + '"]').length, 1);
    assert.match(first.text(), lang === "ja" ? /標準図.*表示例 barcode.*例示値 PASS-042.*取得元.*data.barcode/u :
      /Standard view.*Example barcode.*sample PASS-042.*Source.*data.barcode/u);
    assert.doesNotMatch(first.next().text(), /PASS-042/u);
  }
});

test("field steps cite the control constraints separately from validation guards", async () => {
  const $ = await render("03-actions/single-field-validation");
  const index = $("table").first();
  const table = $("#d1-l118").closest("table");
  assert.match(table.text(), /min length 3.*pattern.*Initial 18.*Min 13.*Max 120.*Step size 1.*Apply constraint when/u);
  const source = table.find('a[href="#d1-l84"]');
  assert.equal(source.length, 1);
  assert.match(source.closest("tr").text(), /V-AgeRange.result.*V-AgeRange/u);
  assert.match($(source.attr("href")!).closest("tr").text(), /step1/iu);
  assert.equal(index.find("tbody tr").last().find('a[href="#d1-f2"]').length, 0);
  const back = $('h5 a[href^="#outcome-"]').last();
  assert.equal(index.find(back.attr("href")!).length, 1);
});

test("tab selection specifies a state and stop without declaring a request", async () => {
  const $ = await render("04-real-world-screens/tabs-settings");
  const rows = $("table").first().find("tbody tr");
  assert.equal(rows.length, 2);
  for (const row of rows) assert.match($(row).text(), /No call specified.*Stop/u);
  assert.match(rows.last().text(), /billing-tab.*Same-state example billing-direct-link/u);
});

test("HTTP arguments and display examples stay scoped to their steps and branches", async () => {
  const $ = await render("04-real-world-screens/login-basic");
  const rows = $("table").first().find("tbody tr");
  assert.match(rows.first().text(), /Example citing case idle-validation-error/u);
  assert.doesNotMatch(rows.first().text(), /idle-request-error|idle-auth-error/u);
  assert.doesNotMatch(rows.text(), /POST|E-EmailInput.value/u);
  const call = rows.find("td:nth-child(2)").filter((_, node) => $(node).text().includes("HTTP"));
  assert.equal(call.length, 1);
  assert.match($(call.find("a").first().attr("href")!).nextUntil("h5").text(), /POST.*\/login.*email.*E-EmailInput.value/u);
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

test("each result links back by occurrence, with server arguments only in the step (#2534)", async () => {
  for (const lang of ["ja", "en"]) {
    const $ = await render("06-structured-sections/history-and-errors", lang);
    const index = $("table").first();
    assert.doesNotMatch(index.text(), /E-DisplayNameInput.value|AccountSettingsService.save/u);
    assert.equal(index.find("tbody tr").length, 4);
    for (const row of index.find("tbody tr")) {
      const detail = $($(row).find("td").eq(2).find("a").attr("href")!);
      assert.ok(detail.is("h5"));
      const back = detail.find('a[href^="#outcome-"]');
      assert.equal(back.length, 1);
      assert.equal($(back.attr("href")!).closest("tr")[0], row);
    }
    const step = $(index.find("tbody tr").last().find("td").eq(1).find("a").attr("href")!);
    assert.match(step.nextUntil("h5").text(), /AccountSettingsService.save.*E-DisplayNameInput.value/u);
    const note = lang === "ja" ? "標準図には未適用" : "Not applied to the standard view";
    assert.equal(index.prevAll("p").text().split(lang === "ja" ? note : "Display instructions do not apply").length, 2);
    assert.equal($("figure").first().prev().text().split(note).length, 2);
  }
});
