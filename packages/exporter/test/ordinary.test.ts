import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import test from "node:test";
import { load } from "cheerio";
import { parseMarkVSpec } from "@markvspec/core";
import { renderStandaloneHtmlForFile } from "../src/index.js";
import { ordinaryChanges, ordinaryFacts, sourceIssues } from "./ordinary.js";

function fixture(file: string) {
  const source = readFileSync(file, "utf8");
  const { html } = renderStandaloneHtmlForFile(resolve(file));
  const before = ordinaryFacts(html);
  return { source, before, html };
}

const form = "../../examples/03-actions/form-submit-flow.vspec.md";
const fields = "../../examples/03-actions/single-field-validation.vspec.md";
const shared = "test/fixtures/ordinary/ja/shared.vspec.md";
for (const file of [form, fields, shared, "../../examples/04-real-world-screens/login-basic.vspec.md",
  "../../examples/04-real-world-screens/profile-edit-rich.vspec.md"]) {
  test("ordinary document against manuscript: " + file, () => {
    const { before, source, html } = fixture(file);
    assert.deepEqual(sourceIssues(source, before), []);
    assert.deepEqual(ordinaryChanges(before, ordinaryFacts(html)), { issues: [], review: [] });
  });
}

test("same 200 response and shared controls retain distinct case effects", () => {
  const { before, html, source } = fixture(shared);
  const $ = load(html);
  const card = $(".action-detail").last();
  const payload = card.find("th").filter((_, el) => $(el).text() === "要素").next("td");
  assert.equal(payload.length, 2);
  const first = payload.first().text();
  payload.first().text(payload.last().text());
  payload.last().text(first);
  card.find("td").filter((_, el) => $(el).text() === "処理を停止").first().remove();
  const trigger = $(".action-detail").first().find("dd").filter((_, el) => $(el).text() === "E-Bottom.click");
  assert.equal(trigger.length, 1);
  trigger.remove();
  const after = ordinaryFacts($.html());
  const issues = sourceIssues(source, after);
  for (const path of ["A-Search/trigger", "A-Read/P1/found/display", "A-Read/P1/empty/display", "A-Read/P1/found expected once 処理を停止"]) {
    assert.ok(issues.some(issue => issue.startsWith(path)), issues.join("\n"));
    assert.ok(ordinaryChanges(before, after).issues.some(issue => issue.startsWith(path.split(" ")[0])));
  }
});

test("origin names belong to their own event, including in prior inline output", () => {
  const { html, before, source } = fixture(shared);
  const $ = load(html);
  const card = $(".action-detail").first();
  const labels = card.find("dt").filter((_, el) => $(el).text() === "要素の表示名");
  assert.equal(labels.length, 2);
  const names = labels.next("dd");
  const original = names.first().text();
  names.first().text(names.last().text());
  names.last().text(original);
  const swapped = ordinaryFacts($.html());
  assert.ok(sourceIssues(source, swapped).some(path => path.startsWith("A-Search/trigger ")));
  assert.ok(ordinaryChanges(before, swapped).issues.some(path => path.startsWith("A-Search/trigger ")));
  const dl = card.children("dl");
  dl.children().slice(0, 8).remove();
  dl.prepend("<dt>トリガー</dt><dd>再検索 E-Bottom.click<br>検索 E-Top.click</dd>");
  const inline = ordinaryFacts($.html());
  assert.deepEqual(sourceIssues(source, inline), []);
  assert.deepEqual(inline["A-Search/trigger"], before["A-Search/trigger"]);
  assert.ok(ordinaryChanges(before, inline).issues.some(path => path.startsWith("A-Search/trigger-label ")));
  dl.children("dd").first().html("E-Bottom.click<br>E-Top.click");
  assert.ok(sourceIssues(source, ordinaryFacts($.html())).some(path => path.startsWith("A-Search/trigger ")));
});

test("an existing figure is not an interchangeable destination", () => {
  const { before, html, source } = fixture(form);
  const $ = load(html);
  assert.equal($(".state-comparison").length, 0);
  const anchors = $(".state-view-anchor");
  const missing = anchors.eq(1).attr("id")!;
  anchors.eq(1).attr("id", anchors.eq(2).attr("id")!);
  $(".mm-field-error-message .mm-marker").first().text("R1");
  const cases = $(".action-detail").last().find("table.process-case");
  cases.first().after(cases.first().clone());
  const after = ordinaryFacts($.html());
  const problems = sourceIssues(source, after);
  assert.ok(problems.some(p => p.includes(missing)));
  assert.ok(problems.some(p => p.includes("/error/E-EmailInput.error")));
  assert.ok(problems.some(p => p.includes("P1/cases")));
  const delta = ordinaryChanges(before, after);
  assert.ok(delta.issues.some(p => p.includes("figures")));
  assert.ok(delta.issues.some(p => p.includes("P1/cases")));
});

test("conditions belong to a specific validation and constraints to one figure", () => {
  const { before, html, source } = fixture(fields);
  const $ = load(html);
  $(".validation-section code").filter((_, n) => $(n).text() === "range").closest("li").text("range: element, when: E-AgeInput.value is absent");
  const figure = $(".state-screen-section").first();
  const cell = figure.find("li").filter((_, n) => $(n).text() === "max length: 40").first();
  cell.text(cell.text().replace("40", "4"));
  const after = ordinaryFacts($.html());
  assert.ok(ordinaryChanges(before, after).issues.some(p => p.includes("/input/E-UsernameInput")));
  const issues = sourceIssues(source, after);
  assert.ok(issues.some(p => p.includes("V-AgeRange")), issues.join("\n"));
  assert.equal(issues.filter(p => p.includes("/input/E-UsernameInput")).length, 1);
});

test("decorations are neutral and prose equivalence needs a reader", () => {
  const { before, html } = fixture(form);
  const $ = load(html);
  $(".action-detail h3").wrapInner("<em></em>");
  $(".action-detail dt").filter((_, n) => $(n).text() === "Start state").text("From");
  assert.deepEqual(ordinaryChanges(before, ordinaryFacts($.html())), { issues: [], review: [] });
  $(".action-detail .entity-overview p").first().text((_, text) => text.replace("Ignore further", "Disregard additional"));
  const delta = ordinaryChanges(before, ordinaryFacts($.html()));
  assert.equal(delta.review.length, 1);
  assert.deepEqual(delta.issues, []);
});

test("parallel receivers remain independent of their order and of the inferred first trigger", () => {
  const { before, source } = fixture("../../examples/03-actions/parallel-initial-load.vspec.md");
  const key = "A-HandleInitialLoadResponse/P1/details";
  assert.deepEqual(before[key], ["response: A-InitialLoad.P1.response", "response: A-InitialLoad.P2.response"]);
  assert.deepEqual(sourceIssues(source, before), []);
  const action = "A-HandleInitialLoadResponse";
  assert.deepEqual(before[action + "/source"], ["A-InitialLoad.P1.response", "A-InitialLoad.P2.response"]);
  assert.equal(before[action + "/trigger"], undefined);
  const incomplete = { ...before, [action + "/source"]: ["A-InitialLoad.P1.response"] };
  assert.ok(sourceIssues(source, incomplete).some(issue => issue.startsWith(action + "/source")));
  const altered = structuredClone(before);
  altered[key].reverse();
  assert.deepEqual(ordinaryChanges(before, altered).issues.map(p => p.split(" ")[0]), [key]);
  altered[key].pop();
  assert.ok(sourceIssues(source, altered).some(p => p.includes("expected once response: A-InitialLoad.P1.response")));
});

test("malformed bullets are separate source probes, never invented effects (#2562)", () => {
  const source = readFileSync(shared, "utf8");
  const correct = "- display:\n    - target: L-Results\n    - element: E-Found";
  for (const malformed of ["- display: 検索結果を表示", "- display:\n    - target: L-Results\n      element: E-Found",
    "- update:\n      element: E-Found"]) {
    const cases = parseMarkVSpec(source.replace(correct, malformed)).actions[1].processSteps[0].outcomes;
    assert.equal(cases[0].display?.element, undefined);
    assert.equal(cases[1].display?.element, "E-Empty");
  }
});

test("an explanation must exist, but semantic differences require a reader", () => {
  const { before, source, html } = fixture(form);
  const $ = load(html);
  const paragraph = $(".action-detail .entity-overview p").first();
  const original = paragraph.text();
  for (const wording of ["Disregard additional", "Accept further"]) {
    paragraph.text(original.replace("Ignore further", wording));
    const candidate = ordinaryFacts($.html());
    const review: string[] = [];
    assert.deepEqual(sourceIssues(source, candidate, review), []);
    assert.equal(review.length, 1);
    assert.match(review[0], /A-SubmitRequest\/prose/);
    assert.equal(ordinaryChanges(before, candidate).review.length, 1);
  }
  paragraph.remove();
  assert.ok(sourceIssues(source, ordinaryFacts($.html())).some(issue => issue.startsWith("A-SubmitRequest/prose")));
});

test("check numbers, optionality and state IDs as complete values in the original location", () => {
  const { source, html } = fixture(fields);
  const $ = load(html);
  const age = $(".state-screen-section").first().find('a[data-mm-ref-id="E-AgeInput"]').first().closest("tr");
  age.find("li").filter((_, n) => $(n).text() === "max: 120").text("max: 1200");
  age.children().eq(2).text("yes");
  $(".process-case td .mm-doc-label-state").first().text("idleX");
  const issues = sourceIssues(source, ordinaryFacts($.html()));
  for (const value of ["max: 120", "Required=no", "set state idle"]) {
    assert.ok(issues.some(issue => issue.endsWith(value)), issues.join("\n"));
  }
});

test("all rich inputs keep their own initial values and multiple-file option", () => {
  const { source, html } = fixture("../../examples/04-real-world-screens/profile-edit-rich.vspec.md");
  const $ = load(html);
  const table = $(".state-screen-section").first().find("table").first();
  const controls = ["E-BioTextarea", "E-InterestsSelect", "E-NotificationChannels", "E-VisibilityRadio", "E-EmailSwitch"];
  for (const id of controls) {
    table.find('[data-mm-ref-id="' + id + '"]').closest("tr").children().eq(3).append("X");
  }
  table.find("li").filter((_, n) => $(n).text() === "multiple").remove();
  const issues = sourceIssues(source, ordinaryFacts($.html()));
  for (const id of [...controls, "E-EvidenceFile"]) {
    assert.ok(issues.some(issue => issue.includes("/input/" + id)), issues.join("\n"));
  }
});

test("response wording needs review, while missing, duplicate or altered codes are structural", () => {
  const { before, source } = fixture(form);
  const key = "A-HandleSubmitResponse/P1/failure/case-response";
  for (const wording of [
    "4xx other than 409, or 5xx", "5xx or any 4xx excluding 409", "4xx including 409, or 5xx",
    "non-409 4xx, or 5xx", "4XX except 409, or 5XX", "5Xx and non-409 4xX"
  ]) {
    const candidate = { ...before, [key]: [wording] };
    const review: string[] = [];
    assert.deepEqual(sourceIssues(source, candidate, review), []);
    assert.equal(review.length, 1);
    assert.ok(review[0].startsWith(key));
    const changes = ordinaryChanges(before, candidate);
    assert.deepEqual(changes.issues, []);
    assert.equal(changes.review.length, 1);
  }
  for (const values of [[], [""], [...before[key], ...before[key]], ["4xx or 5xx"],
    ["4xx except 4090, or 5xx"], ["4xx except 409, or 3xx"], ["non-408 4XX or 5XX"],
    ["non-409 4XXX, or 5xx"], ["4xx except 409X, or 5xx"]]) {
    const candidate = { ...before, [key]: values };
    assert.ok(sourceIssues(source, candidate).some(gap => gap.startsWith(key)));
    const changes = ordinaryChanges(before, candidate);
    assert.equal(changes.issues.length, 1);
    assert.deepEqual(changes.review, []);
  }
});

test("response references are distinct from the case's free text and the step's receiver", () => {
  const { before, source, html } = fixture(shared);
  const key = "A-Read/P1/found/case-response";
  const original = "A-Search.P1.response";
  const spec = source.replace("response: 200 OK", "response: " + original);
  const baseline = ordinaryFacts(html.replace("応答条件</span> <span class=\"case-condition\">200 OK", "応答条件</span> <span class=\"case-condition\">" + original));
  assert.deepEqual(sourceIssues(spec, baseline), []);
  assert.deepEqual(before[key], ["200 OK"]);
  for (const value of ["A-Search.P2.response", "A-Search.P1.responseX", "A-Other.P1.response", "A-search.P1.response"]) {
    const candidate = { ...baseline, [key]: [value] };
    assert.ok(sourceIssues(spec, candidate).some(gap => gap.startsWith(key)));
    assert.equal(ordinaryChanges(baseline, candidate).issues.length, 1);
  }
});

test("the declared server call and parameter ownership must be visible", () => {
  const { html, source } = fixture(form);
  const $ = load(html);
  const call = $(".process-params").first().closest("li").prev();
  assert.equal(call.text(), "server: SubscriptionService.create()");
  call.text("SubscriptionService.create()");
  const issues = sourceIssues(source, ordinaryFacts($.html()));
  assert.ok(issues.some(issue => issue.includes("expected once server: SubscriptionService.create()")));
  assert.ok(issues.some(issue => issue.includes("expected once server.params.email:")));
});

test("scenario references and input values must stay in their own view and field", () => {
  const { html, before, source } = fixture(form);
  const $ = load(html);
  const cases = $(".scenario-cases code");
  cases.eq(1).text(cases.eq(2).text());
  const after = ordinaryFacts($.html());
  assert.ok(sourceIssues(source, after).some(item => item.includes("idle-submit-error/cases")));
  assert.ok(ordinaryChanges(before, after).issues.some(item => item.includes("idle-submit-error/cases")));

  const profile = fixture("../../examples/04-real-world-screens/profile-edit-rich.vspec.md");
  const changed = ordinaryFacts(profile.html.replace("${data.availabilityStart}", "${data.reviewDate}"));
  assert.ok(sourceIssues(profile.source, changed).some(item => item.includes("/E-StartDate/input")));
});
