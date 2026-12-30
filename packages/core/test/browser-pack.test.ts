import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import { cpSync, existsSync, mkdirSync, mkdtempSync, rmSync } from "node:fs";
import { createRequire } from "node:module";
import { join, resolve } from "node:path";
import test from "node:test";
import { fileURLToPath } from "node:url";

test("npm pack includes the browser adapter after a TypeScript-only build", () => {
  const core = fileURLToPath(new URL("../../", import.meta.url));
  // Keep the same depth for ../../tsconfig.base.json and reuse installed dependencies.
  // Never remove dist files from the workspace while other tests are reading them.
  const work = resolve(core, "../../.work");
  mkdirSync(work, { recursive: true });
  const cwd = mkdtempSync(join(work, "core-pack-"));
  try {
    for (const path of ["package.json", "tsconfig.json", "src", "scripts"]) {
      cpSync(join(core, path), join(cwd, path), { recursive: true });
    }
    const tsc = createRequire(import.meta.url).resolve("typescript/bin/tsc");
    execFileSync(process.execPath, [tsc, "-b"], { cwd });
    const adapter = "dist/front-matter.browser.js";
    assert.ok(existsSync(join(cwd, "dist/browser.js")));
    assert.ok(!existsSync(join(cwd, adapter)));

    const npm = process.env.npm_execpath;
    const args = ["pack", "--offline", "--json", "--silent"];
    const result = execFileSync(npm ? process.execPath : "npm", npm ? [npm, ...args] : args, {
      cwd, encoding: "utf8"
    });
    const [pack] = JSON.parse(result) as { files: { path: string }[] }[];
    for (const path of ["dist/browser.js", "dist/front-matter.js", adapter]) {
      assert.ok(pack.files.some(file => file.path === path), path);
    }
  } finally {
    rmSync(cwd, { recursive: true, force: true });
  }
});
