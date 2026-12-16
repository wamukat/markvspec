import assert from "node:assert/strict";
import { mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import test from "node:test";
import { renderStandaloneHtmlForFile, validateMarkVSpecFiles } from "../src/index.js";

const shell = `---
id: TPL-SHELL
type: template
title: Shell
x-owner: portal
---

# TPL-SHELL Shell

## Layout: desktop

### L-Shell Shell
- stack

#### Items
- slot: content

## Slots
### content Content
`;

function consumer(id: string, slot = "content"): string {
  return `---
id: SCR-${id}
type: screen
title: ${id}
template:
  id: TPL-SHELL
  src: ./shell.vspec.md
---

# SCR-${id} ${id}

## Slot: ${slot}
### L-Body Body
- stack
`;
}

test("standalone template diagnostics retain the definition path and are counted once per batch", (t) => {
  const dir = mkdtempSync(join(tmpdir(), "markvspec-template-origin-"));
  t.after(() => rmSync(dir, { recursive: true, force: true }));
  const template = join(dir, "shell.vspec.md");
  const screens = ["A", "B"].map((id) => join(dir, id + ".vspec.md"));
  writeFileSync(template, shell);
  for (const screen of screens) {
    writeFileSync(screen, consumer("EXAMPLE"));
    const { diagnostics, html } = renderStandaloneHtmlForFile(screen);
    assert.deepEqual(diagnostics.map(d => [d.sourcePath, d.line, d.severity]), [[template, 5, "info"]]);
    assert.equal(html.split("shell.vspec.md:5").length, 2);
    assert(!html.includes(dir));
    const single = validateMarkVSpecFiles([screen]);
    assert.equal(single.files[0]?.diagnostics[0]?.sourcePath, template);
    assert.equal(single.files[0]?.diagnostics.length, 1);
  }
  for (const inputs of [screens, [dir]]) {
    const result = validateMarkVSpecFiles(inputs, { failOnWarnings: true });
    assert.equal(result.exitCode, 0);
    assert.equal(result.files.flatMap(file => file.diagnostics).length, 1);
  }
  writeFileSync(template, shell.replace("- stack", "- stack\n- unsupported text\n- unsupported text"));
  writeFileSync(join(dir, "other.vspec.md"), shell.replace("- stack", "- stack\n- unsupported text"));
  const warnings = validateMarkVSpecFiles([dir], { failOnWarnings: true });
  assert.equal(warnings.warningCount, 3);
  assert.equal(warnings.exitCode, 1);
  assert.equal(validateMarkVSpecFiles([dir]).exitCode, 0);
  for (const screen of screens) writeFileSync(screen, consumer("EXAMPLE", "missing"));
  const errors = validateMarkVSpecFiles(screens);
  assert.equal(errors.exitCode, 1);
  for (const file of errors.files) {
    assert(file.diagnostics.some(d => d.message.includes("defines slot missing")));
  }
});
