// Run from the repository root. Requires npm registry access and a Chrome-compatible browser.
import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import { cpSync, readdirSync, mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { pathToFileURL } from "node:url";
import { resolvePdfBrowserCommand } from "@markvspec/exporter";

// Measure the installed CLI's rendered SVG, including wrapped labels.
// Run in the browser because the source alone cannot detect collisions.
function measureLabels() {
  const observer = new MutationObserver(() => {
    const svg = document.querySelector(".state-flow-section .mermaid-render svg");
    if (!svg) return;
    observer.disconnect();
    const boxes = Array.from(svg.querySelectorAll("g.edgeLabel"), label => label.textContent.trim() && label.getBoundingClientRect()).filter(box => box && box.width && box.height);
    const visible = boxes.every(box => box.width > 0 && box.height > 0);
    const overlap = boxes.some((a, index) => boxes.slice(index + 1).some(b =>
      a.left < b.right && b.left < a.right && a.top < b.bottom && b.top < a.bottom
    ));
    document.body.dataset.edgeLabels = visible && !overlap ? String(boxes.length) : "collision or hidden";
  });
  observer.observe(document.body, { childList: true, subtree: true });
}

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
    const source = readFileSync(html, "utf8");
    assert.match(source, /window\.mermaid\.initialize/u);
    const probe = join(cwd, "measure.html");
    writeFileSync(probe, source.replace(/<\/body>\s*<\/html>\s*$/iu, () =>
      `<script>(${measureLabels.toString()})();</script></body></html>`
    ));
    const dom = run(browser.command, [...browser.args, "--headless=new", "--disable-gpu", "--disable-default-apps",
      "--user-data-dir=" + join(cwd, "profile"), "--virtual-time-budget=5000", "--dump-dom", pathToFileURL(probe).href], cwd);
    assert.ok(dom.includes('data-edge-labels="11"'), "Expected eleven visible, non-overlapping transition labels");
    const svg = dom.match(/class="mermaid-render"[^>]*>\s*(<svg[\s\S]+?<\/svg>)/u)?.[1];
    assert.ok(svg, "Missing rendered state diagram");
    for (const label of ["fetching", "fetch-error", "A2 / success"]) assert.ok(svg.includes(label), label);
    console.log(mode, "state diagram rendered");
  }
} finally {
  rmSync(temp, { recursive: true, force: true, maxRetries: 3 });
}
