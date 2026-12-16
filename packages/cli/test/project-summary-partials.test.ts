import assert from "node:assert/strict";
import { cpSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import test from "node:test";
import { main } from "../src/index.js";

test("project summaries check partial state maps once at their source without changing screen counts", async (t) => {
  const root = mkdtempSync(join(tmpdir(), "markvspec-summary-partials-"));
  t.after(() => rmSync(root, { recursive: true, force: true }));
  cpSync(new URL("../../../exporter/test/fixtures/partial-host", import.meta.url), root, { recursive: true });
  const child = join(root, "children/list.vspec.md");
  writeFileSync(child, readFileSync(child, "utf8").replace("- loaded*", "- loaded*\n- load-error"));
  const shell = join(root, "shell.vspec.md");
  writeFileSync(shell, readFileSync(shell, "utf8").replace("title: Shell", "title: Shell\nx-owner: shared"));
  const screen = join(root, "screen.vspec.md");
  const parent = readFileSync(screen, "utf8")
    .replace("- fallback", "- error")
    .replace("    - content-empty: empty", "    - content-empty: empty\n    - error: error");
  const line = parent.split("\n").indexOf("    - error: error") + 1;
  const index = join(root, "demo.vspec.project.md");
  writeFileSync(index, `---
id: PRJ-DEMO
type: project
title: Demo
templates:
  - id: TPL-SHELL
    path: shell.vspec.md
screens:
  - id: SCR-PARENT
    path: screen.vspec.md
  - id: SCR-SECOND
    path: second.vspec.md
---

# PRJ-DEMO Demo
`);
  const out = join(root, "out");
  const report = () => readFileSync(join(out, "project-summary.md"), "utf8");
  const warning = "Layout L-Content references missing partial state error in PRT-LIST.";
  function writeParents(source: string) {
    writeFileSync(screen, source);
    writeFileSync(join(root, "second.vspec.md"), source.replaceAll("SCR-PARENT", "SCR-SECOND"));
  }

  for (const input of [root, join(root, "**/*.vspec.md"), index]) {
    const args = ["export", "project-summary", input, "--out", out];
    writeParents(parent);
    assert.equal(await main(args), 0);
    assert.equal(await main([...args, "--fail-on-warnings"]), 1);
    const md = report();
    assert.equal(md.split(warning).length - 1, 2);
    for (const file of ["screen.vspec.md", "second.vspec.md"]) {
      assert(md.includes(`| ${file} | ${line} | warning | ${warning} |`));
    }
    assert.equal(md.match(/0 errors \/ 0 warnings \/ 0 info/gu)?.length, 2);
    assert.equal(md.match(/x-owner/gu)?.length, 1);

    writeParents(parent.replace("error: error", "error: load-error"));
    assert.equal(await main([...args, "--fail-on-warnings"]), 0);
    assert.doesNotMatch(report(), /missing partial state/u);
  }

  const originalShell = readFileSync(shell, "utf8");
  const sharedShell = originalShell
    .replace("title: Shell", "title: Shell\nreferences:\n  partials:\n    PRT-LIST: ./children/list.vspec.md")
    .replace("## Layout", "## States\n\n- error*\n\n## Layout")
    .replace("- stack", "- stack\n- partial:\n  - id: PRT-LIST\n  - states:\n    - error: error");
  writeFileSync(shell, sharedShell);
  assert.equal(await main(["export", "project-summary", index, "--out", out]), 0);
  const shellLine = sharedShell.split("\n").indexOf("    - error: error") + 1;
  assert(report().includes(`| shell.vspec.md | ${shellLine} | warning | ${warning.replace("L-Content", "L-Shell")} |`));
  assert.equal(report().match(/missing partial state/gu)?.length, 1);

  writeFileSync(shell, originalShell);
  writeParents(parent);
  rmSync(child);
  assert.equal(await main(["export", "project-summary", index, "--out", out]), 1);
  assert.match(report(), /Partial reference PRT-LIST file not found/u);
  assert.doesNotMatch(report(), /missing partial state/u);
});
