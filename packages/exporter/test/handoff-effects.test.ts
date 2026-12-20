import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";
import { load } from "cheerio";
import { exportHandoff } from "../src/index.js";

const example = (name: string) => readFileSync("../../examples/" + name + ".vspec.md","utf8");
const login = example("04-real-world-screens/login-basic");
const display = example("03-actions/display-effects");
const hidden = (text: string) => text.replace("Message area\n\n- stack","Message area\n\n- stack\n- hidden when: idle");
const multiple = display
  .replace("V-EmailRequired.messages\n  - stop","R-EmailMustBeUnique.messages\n  - continue\n\n#### P2: Process Check duplicate")
  .replace("A-Submit.P1.duplicate","A-Submit.P1.invalid\n  - A-Submit.P2.duplicate")
  .replace("A-Submit.P1.missing-form-data","A-Submit.P2.missing-form-data");

async function render(text: string, sources = new Map<string,string>()) {
  const entry = "sample.vspec.md";
  const result = await exportHandoff({ entry, sources: sources.set(entry,text) },"html");
  assert.ok(result.ok,JSON.stringify(result.diagnostics));
  const $ = load(new TextDecoder().decode(result.bytes));
  assert.equal($("[data-mm-display-index]").length,0);
  return $;
}

test("a permanent banner elsewhere cannot verify an insertion into a hidden layout", async () => {
  const $ = await render(hidden(login).replace("- E-LeadText","- E-LeadText\n- E-AuthErrorBanner"));
  const mobile = $("figure").eq(3);
  assert.equal(mobile.find('[data-mm-id="E-AuthErrorBanner"]').length,1);
  assert.equal(mobile.find('[data-mm-id="L-MessageArea"]').length,0);
  assert.match(mobile.prev().find(".warn").text(),/Position and content not verified/u);
  assert.equal($("figure").eq(9).prev().find(".warn").length,0);
});

test("the same message at a field verifies only that occurrence", async () => {
  const $ = await render(hidden(multiple));
  const view = $("figure").eq(2);
  assert.equal(view.find('[data-mm-field-error-for="E-EmailInput"]').length,1);
  assert.equal(view.prev().find(".warn").length,1);
  assert.match(view.prev().html()!,/L-MessageArea[^]*?class="warn"/u);
});

test("the last replacement wins even when the commands use identical payloads", async () => {
  const $ = await render(multiple.replace("target: E-EmailInput.error","target: L-MessageArea"));
  const view = $("figure").eq(2);
  assert.equal(view.find(".mm-display-message").length,1);
  assert.equal(view.prev().find(".warn").length,1);
  assert.match(view.prev().html()!,/class="warn"[^]*?Display instruction/u);
});

test("visible login, field, message, element, dialog and toast effects are verified", async () => {
  for (const text of [login,display,multiple]) {
    const $ = await render(text);
    assert.equal($("figure").prev().find(".warn").length,0);
  }
});

test("a partial cannot verify an insertion in its parent by reusing the same IDs", async () => {
  const text = hidden(login)
    .replace("locale: en","locale: en\nreferences:\n  partials:\n    PRT-PROFILE-SUMMARY: ./child.vspec.md")
    .replace("- E-LeadText","- E-LeadText\n- L-Host")
    .replace("### L2:L-LoginForm","### L9:L-Host Host\n\n- stack\n- partial:\n  - id: PRT-PROFILE-SUMMARY\n\n### L2:L-LoginForm");
  const child = example("05-reuse/profile-summary.partial")
    .replaceAll("E-ProfileName","E-AuthErrorBanner").replaceAll("L-ProfileSummary","L-MessageArea");
  const $ = await render(text,new Map([["child.vspec.md",child]]));
  const view = $("figure").eq(3);
  assert.ok(view.find('[data-mm-partial-id] [data-mm-id="L-MessageArea"] [data-mm-id="E-AuthErrorBanner"]').length);
  assert.equal(view.prev().find(".warn").length,1);
});

test("display notes quote the inserted text, while definitions retain their own values (#8052)", async () => {
  const original = "The email address or password is incorrect.";
  const sample = "Too many attempts. Try again later.";
  for (const language of ["ja","en"]) {
    const $ = await render(login.replace("locale: en","locale: " + language)
      .replace("### idle-auth-error\n\n- state: idle", "$&\n- samples:\n  - E-AuthErrorBanner: " + sample));
    for (const index of [3,9]) {
      const figure = $("figure").eq(index);
      const note = figure.prev();
      const actual = figure.find('[data-mm-id="L-MessageArea"] [role=status]').text();
      assert.equal(actual,sample);
      assert.ok(note.text().includes(language === "ja" ? "図の文言「" + actual + "」" : "Shown “" + actual + "”"));
      assert.ok(!note.text().includes(original));
      const row = figure.nextAll("table").first().find("tr").filter((_,r) => $(r).text().includes("E-AuthErrorBanner"));
      assert.equal(row.length,1);
      assert.ok(!row.text().includes(original));
      const definition = $(row.find("a").first().attr("href")!);
      assert.ok(definition.nextAll("table").first().text().includes(original));
      assert.ok(!definition.nextAll("table").first().text().includes(sample));
      assert.ok(!$("figure").eq(index - 3).prev().text().includes(sample));
    }
  }
});

test("a caption is not the inserted text, and overlay actions are not dialog or toast messages", async () => {
  const $ = await render(display.replace("6:E-FormBanner Banner","$&\n\n- label: Accepted")
    .replace("10:E-SavedToast Toast","$&\n\n- label: Draft"));
  const views = $("figure");
  assert.match(views.eq(3).prev().text(),/Shown “Check the highlighted fields before submitting\.”/u);
  assert.doesNotMatch(views.eq(3).prev().text(),/Accepted/u);
  assert.match(views.eq(4).prev().text(),/Shown “Delete draft\?” \/ “This targetless dialog .*layout\.”$/u);
  const dialogRows = views.eq(4).nextAll("table").first().find("td:first-child");
  assert.ok(dialogRows.toArray().some(cell => $(cell).text().endsWith("E-CancelDeleteButtonCancel")));
  assert.match(views.eq(5).prev().text(),/Shown “Draft saved\.”$/u);
  assert.match(views.eq(1).prev().text(),/Shown “Email is required\.”/u);
  const errorRow = views.eq(1).nextAll("table").first().find("tr").filter((_,row) => $(row).text().includes("E-EmailInput"));
  assert.equal(errorRow.length,1);
  assert.match(errorRow.text(),/L-Form/u);
  assert.match(views.eq(2).prev().text(),/Shown “This email address is already registered\.”/u);
  assert.doesNotMatch(views.first().prev().text(),/Shown “/u);
});

test("unapplied commands cannot borrow text from an identical visible message", async () => {
  const $ = await render(hidden(multiple));
  const note = $("figure").eq(2).prev().text();
  assert.equal(note.match(/Shown “/gu)?.length,1);
  assert.match(note,/L-MessageArea ← R-EmailMustBeUnique.messages Position and content not verified/u);
});
