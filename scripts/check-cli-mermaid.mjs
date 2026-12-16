// Run from the repository root. Requires npm registry access and a Chrome-compatible browser.
import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import { cpSync, readdirSync, mkdirSync, mkdtempSync, readFileSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { pathToFileURL } from "node:url";
import { resolvePdfBrowserCommand } from "@markvspec/exporter";

const temp = mkdtempSync(join(tmpdir(), "markvspec-cli-install-"));
const env = { ...process.env, NODE_PATH: "" };
function run(command, args, cwd = process.cwd()) {
  return execFileSync(command, args, { cwd, env, timeout: 180000, maxBuffer: 16000000, encoding: "utf8" });
}
try {
  run("npm", ["pack", "-w", "@markvspec/cli", "--pack-destination", temp]);
  const [filename] = readdirSync(temp).filter(file => file.endsWith(".tgz"));
  const { version } = JSON.parse(readFileSync("packages/cli/package.json", "utf8"));
  const browser = resolvePdfBrowserCommand(process.platform);
  assert.ok(browser);
  for (const mode of ["fresh", "upgrade"]) {
    const cwd = join(temp, mode);
    mkdirSync(cwd);
    cpSync("examples/02-states/async-loading.vspec.md", join(cwd, "async-loading.vspec.md"));
    const install = target => run("npm", ["install", "--no-audit", "--no-fund", "--prefer-offline", target], cwd);
    const cli = join(cwd, "node_modules/@markvspec/cli/dist/index.js");
    if (mode === "upgrade") {
      install("@markvspec/cli@0.7.1");
      assert.match(run(process.execPath, [cli, "--version"], cwd), /0\.7\.1/u);
    }
    install(join(temp, filename));
    assert.ok(run(process.execPath, [cli, "--version"], cwd).includes(version));
    for (const format of ["html", "pdf"]) {
      run(process.execPath, [cli, "export", format, "async-loading.vspec.md", "--out", "."], cwd);
    }
    const html = join(cwd, "async-loading.html");
    assert.match(readFileSync(html, "utf8"), /window\.mermaid\.initialize/u);
    const dom = run(browser.command, [...browser.args, "--headless=new", "--disable-gpu", "--disable-default-apps",
      "--user-data-dir=" + join(cwd, "profile"), "--virtual-time-budget=5000", "--dump-dom", pathToFileURL(html).href], cwd);
    const svg = dom.match(/class="mermaid-render"[^>]*>\s*(<svg[\s\S]+?<\/svg>)/u)?.[1];
    assert.ok(svg, "Missing rendered state diagram");
    for (const label of ["fetching", "fetch-error", "Handle items response"]) assert.ok(svg.includes(label), label);
    console.log(mode, "state diagram rendered");
  }
} finally {
  rmSync(temp, { recursive: true, force: true, maxRetries: 3 });
}
