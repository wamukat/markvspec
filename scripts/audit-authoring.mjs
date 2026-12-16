import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import { copyFileSync, existsSync, mkdtempSync, readdirSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { dirname, join, resolve } from "node:path";
import { after, test } from "node:test";

const skill = "skills/markvspec-authoring";
const reference = `${skill}/references/dsl-authoring-reference.md`;
const examples = `${skill}/references/examples`;
const temp = mkdtempSync(join(tmpdir(), "markvspec-authoring-"));
after(() => rmSync(temp, { recursive: true, force: true }));

const read = (path) => readFileSync(path, "utf8").replaceAll("\r\n", "\n");
const lineAt = (text, offset) => text.slice(0, offset).split("\n").length;

function validate(files) {
  const result = spawnSync(process.execPath, ["packages/cli/dist/index.js", "validate", ...files, "--fail-on-warnings"], { encoding: "utf8" });
  if (result.error) throw result.error;
  if (result.status !== 0) throw new Error(result.stdout + result.stderr);
}

// The parser can read a legacy Process bullet under From as a state.
function rejectLegacyProcess({ text, file, line }) {
  const old = /^[ \t]*- Process P\d+:/mu.exec(text);
  if (old) throw new Error(`${file}:${line + lineAt(text, old.index) - 1} legacy Process bullet`);
}

function fences(file) {
  const source = read(file);
  return [...source.matchAll(/^```(?:markdown|yaml)[ \t]*\n([\s\S]*?)^```[ \t]*$/gmu)].map((match) => ({
    file, text: match[1], line: lineAt(source, match.index) + 1
  }));
}

// Map CLI diagnostics in a wrapped example back to the original Markdown.
function checkBlock(block, before = "", after = "") {
  rejectLegacyProcess(block);
  const path = join(temp, `block-${block.line}.vspec.md`);
  writeFileSync(path, before + block.text + after);
  try {
    validate([path]);
  } catch (error) {
    const firstLine = lineAt(before, before.length);
    const count = block.text.trimEnd().split("\n").length;
    const detail = error.message.replaceAll(path + ":", "").replace(/^(\d+) /gmu, (_, line) => {
      const offset = Number(line) - firstLine;
      return offset >= 0 && offset < count ? `${block.file}:${block.line + offset} ` : `context line ${line} `;
    });
    throw new Error(`${block.file}:${block.line} invalid example\n${detail}`);
  }
}

test("strict CLI validation of all authoring examples", () => {
  const files = readdirSync(examples, { recursive: true }).filter((file) => file.endsWith(".vspec.md"));
  assert.ok(files.length, "No authoring examples found");
  const paths = files.map((file) => join(examples, file));
  for (const file of paths) rejectLegacyProcess({ text: read(file), file, line: 1 });
  validate(paths);
});

test("local authoring links resolve", () => {
  for (const file of [`${skill}/SKILL.md`, reference]) {
    const source = read(file);
    for (const match of source.matchAll(/\[[^\]]*\]\(([^)]+)\)/gu)) {
      const target = match[1].split("#")[0];
      if (!target || /^https?:/u.test(target)) continue;
      assert.ok(existsSync(resolve(dirname(file), target)), `${file}:${lineAt(source, match.index)} missing link ${target}`);
    }
  }
});

test("complete AGENTS examples", () => {
  const blocks = fences("AGENTS.md");
  assert.ok(blocks.length, "AGENTS.md: missing complete example");
  for (const block of blocks) checkBlock(block);
});

test("DSL reference fragments in the context of the bundled examples", () => {
  const blocks = fences(reference);
  const take = (prefix, contains = "") => {
    const index = blocks.findIndex(({ text }) => text.startsWith(prefix) && text.includes(contains));
    assert.notEqual(index, -1, `${reference}: missing fragment ${prefix}`);
    return blocks.splice(index, 1)[0];
  };
  const request = read(`${examples}/action-request.vspec.md`);
  const host = read(`${examples}/partial-update.vspec.md`);
  const hello = read(`${examples}/hello-world.vspec.md`);
  function replace(source, start, end, contains) {
    const from = source.indexOf(start);
    const to = source.indexOf(end, from + start.length);
    assert.ok(from >= 0 && to > from, `Missing context for ${start}`);
    checkBlock(take(start, contains), source.slice(0, from), "\n" + source.slice(to));
  }
  replace(request, "## Actions", "### A2:");
  replace(request, "## Preview Scenarios", "## Cross-field Validations", "### submit-error-after-send");
  const basic = read(`${examples}/basic-form.vspec.md`);
  checkBlock(take("## Layout:"), request.slice(0, request.indexOf("## Layout:")),
    "\n" + basic.slice(basic.indexOf("## Actions")).replace("A-SubmitContact", "A-SubmitRequest"));
  copyFileSync(`${examples}/summary.partial.vspec.md`, join(temp, "summary.partial.vspec.md"));
  replace(host, "references:", "---");
  replace(host, "### L2:L-ResultArea", "## Elements");
  checkBlock(take("## Preview Scenarios", "### ready"), hello.replace("- E-Message", "- E-Message\n- E-Notices") +
    "\n### E-Notices List\n\n- source: data\n\n");
  checkBlock(take("- case: business-rule-violation"), request.slice(0, request.indexOf("- case: failure")),
    request.slice(request.indexOf("## Preview Scenarios")) + `
## Business Rules

### R1:R-UniqueEmail Unique email

- description: Email must be unique.
- messages:
  - Duplicate email.

## Error Codes

### ER1:ERR-DUPLICATE Duplicate email

- business rule: R-UniqueEmail
- target: E-EmailInput.error
- message: Duplicate email.
- display: inline
`);
  assert.deepEqual(blocks.map(({ line }) => line), [], `${reference}: untested fragments`);
});

for (const [name, original, invalid] of [
  ["legacy process", "#### P1: Process Send query", "- Process P1: Send query"],
  ["missing reference", "action: A-Search", "action: A-Unknown"],
  ["unsupported display", "message: R-AllowedQuery.messages", "content: Invalid query"]
]) {
  test(`rejects ${name} at its source line`, () => {
    const block = fences("AGENTS.md")[0];
    const index = block.text.indexOf(original);
    assert.notEqual(index, -1, `Update negative case for ${original}`);
    const line = block.line + lineAt(block.text, index) - 1;
    assert.throws(() => checkBlock({ ...block, text: block.text.replace(original, invalid) }),
      (error) => error.message.includes(`AGENTS.md:${line} `));
  });
}

test("bundled screen contracts track the strict integration examples", () => {
  for (const name of ["catalog", "decisions", "preferences"]) {
    assert.equal(read(`${examples}/${name}.vspec.md`), read(`examples/08-contracts/${name}.vspec.md`));
  }
  validate(["examples/08-contracts/*.vspec.md"]);
});
