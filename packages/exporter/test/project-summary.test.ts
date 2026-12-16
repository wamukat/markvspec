import assert from "node:assert/strict";
import { mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { dirname, join, resolve } from "node:path";
import test, { type TestContext } from "node:test";
import { exportMarkVSpecProjectSummary } from "../src/index.js";

function workspace(t: TestContext) {
  const root = mkdtempSync(join(tmpdir(), "markvspec-summary-"));
  t.after(() => rmSync(root, { recursive: true, force: true }));
  const output = join(root, "generated", "reports");
  return {
    root, output,
    write(file: string, source: string) {
      const path = join(root, file);
      mkdirSync(dirname(path), { recursive: true });
      writeFileSync(path, source);
      return path;
    },
    report(input = root) {
      const result = exportMarkVSpecProjectSummary(input, output);
      return readFileSync(result.outputPath, "utf8");
    }
  };
}

function screen(id: string, route: string, target: string): string {
  return `---
id: SCR-${id}
type: screen
title: ${id}
route: ${route}
status: draft
---

# SCR-${id} ${id}

Example | screen

## States
- idle*

## Actions
### A-Next Next
#### From
- idle
#### P1: Process Navigate
- navigate: ${target}

## History
### v1
- date: 2026-01-01
- author: First
### v2
- date: 2026-02-01
- author: Last
`;
}

test("project summary discovery excludes generated documents and reports invalid files", (t) => {
  const { root, write, report } = workspace(t);
  for (const dir of ["build", "dist", "out", "output", ".git", "node_modules", "generated/reports"]) {
    write(dir + "/ignored.vspec.md", screen("IGNORED", "/ignored", "/"));
  }
  write("ignored.vspec.project.md", "invalid index");
  write("a.vspec.md", screen("A", "/a", "/b?p=2#top"));
  write("nested/b.vspec.md", screen("B", "/b", "https://example.org"));
  write("nested/c.vspec.md", screen("A", "/a", "SCR-UNKNOWN"));
  write("malformed.vspec.md", "---\ntype: [\n---\n");
  const md = report();
  assert.equal(report(join(root, "**/*.vspec.md")), md);
  assert.match(md, /## Screens \(3\)/u);
  assert.doesNotMatch(md, /IGNORED|invalid index/u);
  assert(md.includes("SCR-A | A | /a | draft | a.vspec.md | Example \\| screen | 2026-02-01 | Last | v2 | A-Next Next"));
  assert(md.includes("screen | SCR-B | /b?p=2#top"));
  assert(md.includes("external | https://example.org"));
  assert(md.includes("missing-screen | SCR-UNKNOWN"));
  assert.match(md, /Duplicate screen ID SCR-A/u);
  assert.match(md, /Duplicate route \/a/u);
  assert.match(md, /malformed\.vspec\.md: Invalid YAML/u);
});

test("manual summary preserves listed order and missing file diagnostics", (t) => {
  const { write, report } = workspace(t);
  for (const id of ["A", "B", "C"]) write(`${id}.vspec.md`, screen(id, "/" + id, "/B"));
  const index = write("site.vspec.project.md", `---
id: PRJ-SITE
type: project
title: Site
screens:
  - id: SCR-B
    path: B.vspec.md
  - id: SCR-A
    path: A.vspec.md
  - id: SCR-MISSING
    path: missing.vspec.md
---

# PRJ-SITE Site
`);
  const md = report(index);
  assert.match(md, /## Screens \(2\)/u);
  assert(md.indexOf("SCR-B | B") < md.indexOf("SCR-A | A"));
  assert.doesNotMatch(md, /SCR-C/u);
  assert.match(md, /SCR-MISSING file not found: missing\.vspec\.md/u);
});

test("screen summary excludes templates and partials from the primary count", (t) => {
  const { report } = workspace(t);
  const input = resolve("../../examples/07-project-documents");
  const md = report(input);
  assert.equal(report(join(input, "account-project.vspec.project.md")), md);
  assert.match(md, /Screens \(2\)/u);
  assert.match(md, /template \| TPL-ACCOUNT-SHELL/u);
  assert.match(md, /partial \| PRT-ACCOUNT-SUMMARY/u);
});

test("summaries report a shared template definition once and preserve per-screen composition errors", (t) => {
  const { write, report } = workspace(t);
  write("shell.vspec.md", `---
id: TPL-SHELL
type: template
title: Shell
x-owner: shared
---

# TPL-SHELL Shell

## Layout: desktop
### L-Shell Shell
- stack
#### Items
- slot: content

## Slots
### content Content
`);
  for (const id of ["A", "B"]) {
    write(`${id}.vspec.md`, `---
id: SCR-${id}
type: screen
title: ${id}
template:
  id: TPL-SHELL
  src: ./shell.vspec.md
---

# SCR-${id} ${id}

## Slot: missing
### L-Main Main
- stack
`);
  }
  const index = write("app.vspec.project.md", `---
id: PRJ-APP
type: project
title: App
templates:
  - id: TPL-SHELL
    path: shell.vspec.md
screens:
  - id: SCR-A
    path: A.vspec.md
  - id: SCR-B
    path: B.vspec.md
---
# PRJ-APP App`);
  for (const md of [report(), report(index)]) {
    assert.equal(md.match(/x-owner/gu)?.length, 1);
    assert.match(md, /shell\.vspec\.md \| 5 \| info \| .*x-owner/u);
    assert.match(md, /A\.vspec\.md \| .*error \| .*defines slot missing/u);
    assert.match(md, /B\.vspec\.md \| .*error \| .*defines slot missing/u);
  }
});
