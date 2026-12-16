import assert from "node:assert/strict";
import { mkdirSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { performance } from "node:perf_hooks";

// Synthetic text-edit experiment only. No DSL reference resolution is implied.
const output = process.argv[2];
if (!output) throw new Error("Pass an unused output directory");
mkdirSync(output);
const ids = Array.from({length: 48}, (_, i) => i + 1);
const exceptions = new Set(ids.filter(n => n % 4 === 0));
const timing = ["On field exit", "Before submission"];
const failure = ["Keep input and stop", "Focus first error and stop"];
const special = ["Open picker and stop", "Open lookup and stop"];
const ref = "See R-Valid";

function generate(shared) {
  return [
    "---", "id: SCR-BATCH", "type: screen", "title: Batch", "locale: en", "---",
    "# SCR-BATCH Batch", "", "## States", "- idle*", "",
    "## Layout: desktop", "### L-Page Batch", "- stack", "#### Items",
    ...ids.map(n => '- "Code ' + n + '": E-Code' + n),
    "", "## Elements",
    ...ids.map(n => "### E-Code" + n + " Input\n- label: Code " + n + "\n"),
    "## Validations",
    ...ids.map(n => [
      "### V-Code" + n + " Required code " + n, "- target: E-Code" + n,
      "- check: " + (shared ? ref : timing[0]),
      "- description: " + (exceptions.has(n) ? special[0] : shared ? ref : failure[0]),
      "- message: Enter code " + n + ".", ""
    ].join("\n")),
    ...(shared ? ["## Business Rules", "### R-Valid Required codes",
      "- description: On field exit. Keep input and stop unless overridden locally.", ""] : []),
    "## Notes", "Previous behavior: On field exit. Keep input and stop.", ""
  ].join("\n");
}

function edit(source, mode) {
  const replaceIn = (id, old, next) => {
    const start = source.indexOf("### " + id + " ");
    assert(start >= 0);
    const end = source.indexOf("\n\n", start);
    assert(end > start);
    source = source.slice(0, start) + source.slice(start, end).replace(old, next) + source.slice(end);
  };
  if (mode === "full") {
    for (const n of ids) {
      replaceIn("V-Code" + n, ...timing);
      if (!exceptions.has(n)) replaceIn("V-Code" + n, ...failure);
    }
  } else if (mode === "bulk") {
    const [before, rest] = source.split("## Validations\n");
    const [rows, after] = rest.split("## Notes\n");
    source = before + "## Validations\n" + rows
      .replace(/^- check: On field exit$/gm, "- check: " + timing[1])
      .replace(/^- description: Keep input and stop$/gm, "- description: " + failure[1])
      + "## Notes\n" + after;
  } else {
    replaceIn("R-Valid", ...timing);
    replaceIn("R-Valid", ...failure);
  }
  replaceIn("V-Code48", ...special);
  return source;
}

function review(source) {
  const rule = source.match(/^### R-Valid .*\n- description: (.+)$/m)?.[1];
  const rows = source.split("## Validations\n")[1].split("\n## ")[0].trim().split("\n\n");
  assert.equal(rows.length, 48);
  let unresolved = 0, damaged = 0, missing = 0;
  for (const [index, row] of rows.entries()) {
    const n = index + 1;
    const [heading, target, check, description, message] = row.split("\n");
    assert.equal(heading, "### V-Code" + n + " Required code " + n);
    assert.equal(target, "- target: E-Code" + n);
    assert.equal(message, "- message: Enter code " + n + ".");
    if (row.includes(ref)) unresolved++;
    const value = (line, key, expected) => {
      if (line === "- " + key + ": " + ref) return rule?.includes(expected);
      return line === "- " + key + ": " + expected;
    };
    if (!value(check, "check", "Before submission")) missing++;
    if (n % 4 === 0) {
      if (description !== "- description: " + (n === 48 ? "Open lookup and stop" : "Open picker and stop")) damaged++;
    } else if (!value(description, "description", "Focus first error and stop")) missing++;
  }
  assert(source.endsWith("Previous behavior: On field exit. Keep input and stop.\n"));
  return { damaged, missing, rowsNeedingRule: unresolved };
}

const median = fn => {
  const samples = [];
  for (let i = 0; i < 32; i++) {
    const start = performance.now();
    for (let j = 0; j < 100; j++) fn();
    if (i) samples.push((performance.now() - start) * 10);
  }
  return samples.sort((a, b) => a - b)[15].toFixed(2);
};

for (const mode of ["full", "bulk", "rule"]) {
  const before = generate(mode === "rule");
  const after = edit(before, mode);
  const result = review(after);
  assert.equal(result.damaged + result.missing, 0);
  assert.equal(result.rowsNeedingRule, mode === "rule" ? 48 : 0);
  assert.equal(review(after.replace(special[0], failure[1])).damaged, 1);
  if (mode === "rule") assert.equal(review(after.replace("### R-Valid", "### R-Other")).missing, 84);
  if (mode === "bulk") assert.equal(after, edit(before, "full"));
  const dir = join(output, mode);
  mkdirSync(dir);
  for (const [name, text] of Object.entries({ before, after })) {
    writeFileSync(join(dir, name + ".vspec.md"), text);
  }
  console.log(mode, result, {editUs: median(() => edit(before, mode)), reviewUs: median(() => review(after))});
}
