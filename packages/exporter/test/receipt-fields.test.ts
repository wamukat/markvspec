import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";
import { load } from "cheerio";
import { exportHandoff } from "../src/index.js";
import { contractIssues } from "./receipt-contracts.js";

test("field checks retain their own messages and applicability conditions", async () => {
  const name = "single-field-validation";
  const entry = name + ".vspec.md";
  const source = readFileSync("../../examples/03-actions/" + entry, "utf8");
  const result = await exportHandoff({ entry, sources: new Map([[entry, source]]) }, "html");
  assert.ok(result.ok, JSON.stringify(result.diagnostics));
  const $ = load(new TextDecoder().decode(result.bytes));
  assert.deepEqual(contractIssues(name, $.html()), []);

  const detail = (key: string) => {
    const cell = $("td").filter((_, node) => $(node).text().trim() === key).next("td");
    assert.equal(cell.length, 1, key);
    return cell;
  };
  const length = detail("length › message");
  const pattern = detail("pattern › message");
  const original = length.text();
  length.text(pattern.text());
  pattern.text(original);
  detail("range › when").text("E-AgeInput.value is absent");

  const issues = contractIssues(name, $.html());
  assert.equal(issues.length, 3, issues.join("\n"));
  for (const field of ["V-UsernameRules length › message", "V-UsernameRules pattern › message", "V-AgeRange range › when"]) {
    assert.ok(issues.some(issue => issue.startsWith(field)), field);
  }
});
