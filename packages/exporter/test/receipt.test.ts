import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";
import { load } from "cheerio";
import { exportHandoff } from "../src/index.js";
import { changedDescriptions } from "./receipt-prose.js";
import { actionIssues } from "./receipt-actions.js";
import { contractIssues } from "./receipt-contracts.js";
import { viewIssues } from "./receipt-views.js";

const fixtures = [
  ["03-actions", "form-submit-flow", 1],
  ["03-actions", "single-field-validation", 1],
  ["04-real-world-screens", "login-basic", 2],
  ["04-real-world-screens", "profile-edit-rich", 3]
] as const;

for (const [dir, name, clicks] of fixtures) {
  test("recipient contracts: " + name, async () => {
    const entry = name + ".vspec.md";
    const text = readFileSync("../../examples/" + dir + "/" + entry, "utf8");
    const result = await exportHandoff({ entry, sources: new Map([[entry, text]]) }, "html");
    assert.ok(result.ok, JSON.stringify(result.diagnostics));
    const html = new TextDecoder().decode(result.bytes);
    for (const inspect of [actionIssues, contractIssues, viewIssues]) {
      assert.deepEqual(inspect(name, html), [], inspect.name);
    }

    assert.deepEqual(changedDescriptions(text, html), []);

    // A remaining mention in another chapter must not rescue a broken row.
    const $ = load(html);
    const events = $('td[data-label="Preview"]').filter((_, td) => $(td).text().trim() === "click");
    assert.equal(events.length, clicks);
    for (const cell of events) {
      const original = $(cell).html()!;
      for (const bad of ["", "change"]) {
        $(cell).text(bad);
        assert.ok(actionIssues(name, $.html()).some(issue => issue.endsWith(".click (preview only)")));
      }
      $(cell).html(original);
    }

    if (name === "form-submit-flow") {
      assert.ok(actionIssues(name, html.replace("201 created", "2010 created")).includes("A-HandleSubmitResponse.P1.success"));
      const response = $("a").filter((_, x) => $(x).text() === "A-SubmitRequest.P2.response");
      const firstStep = $("main > h4").filter((_, x) => $(x).text().startsWith("P1 ")).first();
      response.attr("href", "#" + firstStep.attr("id"));
      assert.ok(actionIssues(name, $.html()).includes("A-SubmitRequest.P2.response wrong sender"));
      for (const marker of ["V1", "R1"]) {
        const fixture = load(html);
        const label = fixture(".mm-marker-message").filter((_, node) => fixture(node).text() === marker);
        assert.equal(label.length, 1);
        label.remove();
        assert.ok(actionIssues(name, fixture.html()).some(issue => issue.endsWith("message " + marker)));
      }
      const row = $("main > table").first().find("tr").filter((_, el) => $(el).text().includes("409 duplicate email"));
      assert.equal(row.length, 1);
      const cell = row.children().last();
      cell.html(cell.html()!.replace("E-EmailInput.error", "L-MessageArea"));
      assert.ok(actionIssues(name, $.html()).includes("A-HandleSubmitResponse.P1.business-rule-violation"));
    }
    if (name === "login-basic") {
      const prefix = html.replaceAll("SCR-HOME", "SCR-HOME-OLD");
      assert.ok(actionIssues(name, prefix).includes("A-HandleLoginResponse.P1.success"));
      const replaced = html.replace("Ignore any late response", "Process any late response");
      assert.deepEqual(changedDescriptions(text, replaced), ["A2:A-HandleLoginResponse"]);
      const copy = load(html);
      const drawings = copy("main > figure.drawing");
      drawings.eq(5).replaceWith(drawings.first().clone());
      assert.ok(viewIssues(name, copy.html()).some(issue => issue.includes("disabled")));
      const link = $('a[href="#d1-f6"]').filter((_, node) => $(node).text() === "Fig. 1.6").first();
      assert.equal(link.length, 1);
      link.attr("href", "#d1-f1");
      assert.ok(viewIssues(name, $.html()).some(issue => issue.startsWith("Fig. 1.6 wrong destination")));
      const changed = html.replace("Disable when authenticating", "Disable when idle");
      assert.ok(viewIssues(name, changed).includes("E-SignInButton disabled in mobile"));
      // A harmless rewrite of the introduction must not trigger the gates.
      const equivalent = html.replace(/Always start with\s+a blank password\./, "Always leave the password field empty on initial display.");
      assert.ok(equivalent !== html);
      for (const inspect of [actionIssues, contractIssues, viewIssues]) assert.deepEqual(inspect(name, equivalent), []);
    }
    if (name === "single-field-validation") {
      for (const phrase of ["all single-field validation results are invalid", "at least one single-field validation result is invalid"]) {
        const rewritten = html.replace("one or more single-field validation results are invalid", phrase);
        assert.deepEqual(changedDescriptions(text, rewritten), ["A1:A-CheckFields"]);
      }
      const definition = $("main > h4").filter((_, h) => $(h).text().includes("V-UsernameRules")).last();
      definition.nextAll("table").first().attr("hidden", "");
      assert.ok(contractIssues(name, $.html()).includes("V-UsernameRules missing definition"));
      const changed = html.replace("is present", "is absent");
      assert.ok(viewIssues(name, changed).includes("V-AgeRange applicability in process"));
    }
    if (name === "profile-edit-rich") {
      const warning = $(".mm-dialog-body");
      assert.equal(warning.length, 1);
      warning.attr("style", "display:none!important");
      assert.ok(viewIssues(name, $.html()).includes("discard dialog warning"));
      const changed = html.replace(">Keep editing</button>", ">Discard</button>");
      assert.ok(viewIssues(name, changed).some(issue => issue.includes("E-CancelDiscardButton")));
    }
  });
}
