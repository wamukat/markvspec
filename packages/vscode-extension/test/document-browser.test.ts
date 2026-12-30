import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import { mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { createRequire } from "node:module";
import { tmpdir } from "node:os";
import { join } from "node:path";
import test, { type TestContext } from "node:test";
import { pathToFileURL } from "node:url";
import { parseMarkVSpec } from "@markvspec/core";
import { renderPdfSource, renderStandaloneHtmlForFile, resolvePdfBrowserCommands } from "@markvspec/exporter";
import { renderMermaidStateDiagram, stateFlowLabelLayoutScript } from "@markvspec/document-renderer";
import { renderPreviewHtml, renderStandaloneHtml } from "../src/extension.js";

// A frame avoids Chrome's minimum window width. Run each probe inside the real
// standalone document so it exercises production CSS and initialization.
function checkDocument(t: TestContext, example: string, probe: () => void, webview = false) {
  const source = readFileSync("../../examples/" + example + ".vspec.md", "utf8");
  const result = parseMarkVSpec(source);
  const html = webview
    ? renderPreviewHtml(result, {} as Parameters<typeof renderPreviewHtml>[1],
      { layout: true, element: true, action: true }, undefined)
      .replace("<head>", `<head><script>
        const jumpMessages = window.sourceJumps = [];
        window.acquireVsCodeApi = () => ({
          postMessage(message) { if (message.command === "jumpToSource") jumpMessages.push(message); },
          getState() {},
          setState() {}
        });
      </script>`)
    : renderStandaloneHtml(result, undefined);
  checkDocumentHtml(t, html, "(" + probe.toString() + ")()");
}

function checkDocumentHtml(t: TestContext, html: string, probe: string) {
  const dir = mkdtempSync(join(tmpdir(), "markvspec-document-"));
  try {
    const path = join(dir, "test.html");
    const nonce = /<script nonce="([^"]+)">/u.exec(html)?.[1];
    const script = `addEventListener("load", async () => {
      try { await (${probe}); parent.postMessage("pass", "*"); }
      catch (error) { parent.postMessage(String(error), "*"); }
    })`;
    writeFileSync(join(dir, "document.html"), html.replace(/<\/body>\s*<\/html>\s*$/u, () =>
      `<script${nonce ? ' nonce="' + nonce + '"' : ""}>${script}</script></body></html>`));
    writeFileSync(path, `<body><script>onmessage = e => document.body.textContent = e.data</script>
      <iframe width="390" height="844" src="document.html"></iframe>`);
    for (const browser of resolvePdfBrowserCommands(process.platform)) {
      const result = spawnSync(browser.command, [...browser.args, "--headless=new", "--disable-gpu",
        "--user-data-dir=" + join(dir, "profile"), "--virtual-time-budget=5000", "--dump-dom", pathToFileURL(path).href],
      { encoding: "utf8", timeout: 90000 });
      if ((result.error as NodeJS.ErrnoException)?.code === "ENOENT") continue;
      assert.equal(result.status, 0, result.error?.message ?? result.stderr);
      assert.match(result.stdout, /<body>pass<\/body>/);
      return;
    }
    t.skip("Requires a Chrome-compatible browser");
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
}

test("supersession links keep the pointer on the process reference until the source jump", t => {
  checkDocument(t, "03-actions/request-supersession", () => {
    const jumps: { sourceAnchor: string; startLine: string }[] = Reflect.get(window, "sourceJumps");
    for (const [origin, target, line] of [
      ["A-Filter", "A-HandleListResponse", "189"],
      ["A-HandleListResponse", "A-Filter", "146"]
    ]) {
      const link = document.querySelector<HTMLElement>(
        `#process-${origin}-P1 ~ .request-supersession [data-mm-source-id="${target}.P1"]`)!;
      if (link.matches("a, [href]") || link.tabIndex !== 0 || link.getAttribute("role") !== "link")
        throw Error("Webview process link must be focusable and have no fragment destination");
      const label = link.querySelector(".process-card-meta")!;
      if (getComputedStyle(label).whiteSpace !== "nowrap")
        throw Error("Process source line should wrap as a unit");
      const dispatch = (type: string) => label.dispatchEvent(new MouseEvent(type, { bubbles: true, cancelable: true }));
      const before = jumps.length;
      dispatch("click");
      dispatch("click");
      if (jumps.length !== before)
        throw Error("First click navigates before the double-click");
      dispatch("dblclick");
      link.dispatchEvent(new KeyboardEvent("keydown", { key: "Enter", bubbles: true, cancelable: true }));
      const messages = jumps.slice(before);
      if (messages.length !== 2 || !messages.every(message => message.sourceAnchor === `process:${target}.P1` && message.startLine === line))
        throw Error("Wrong source destination: " + JSON.stringify(messages));
    }
  }, true);
});

test("state flow lays out overlapping labels with a legacy SVG screen matrix", t => {
  const html = `<!doctype html><html><body>
    <div class="state-flow-section"><div class="mermaid-render">
      <svg width="240" height="160" viewBox="0 0 120 80"><g>
        <g class="edgeLabel"><rect x="40" y="35" width="40" height="10"/></g>
        <g class="edgeLabel"><rect x="40" y="35" width="40" height="10"/></g>
      </g></svg>
    </div></div>
    <script>${stateFlowLabelLayoutScript()}; window.layoutFixture = layoutStateFlowLabels;</script>
  </body></html>`;
  const probe = () => {
    const output = document.querySelector<HTMLElement>(".mermaid-render")!;
    const svg = output.querySelector("svg")!;
    const screenMatrix = svg.getScreenCTM()!;
    const { a, b, c, d, e, f } = screenMatrix.inverse();
    // Simulate a legacy inverse independently of the browser running the test.
    Object.defineProperty(screenMatrix, "inverse", { value: () => ({ a, b, c, d, e, f }) });
    svg.getScreenCTM = () => screenMatrix;
    const labels = svg.querySelectorAll<SVGGElement>(".edgeLabel");
    function overlap() {
      const first = labels[0].getBoundingClientRect();
      const second = labels[1].getBoundingClientRect();
      return first.left < second.right && second.left < first.right
        && first.top < second.bottom && second.top < first.bottom;
    }
    if (!overlap()) throw Error("Fixture labels must initially overlap");
    (Reflect.get(window, "layoutFixture") as (output: HTMLElement) => void)(output);
    if (overlap()) throw Error("Layout left the fixture labels overlapping");
  };
  checkDocumentHtml(t, html, "(" + probe.toString() + ")()");
});

test("state flow keeps a displaced label clear of another route and connects it to its own", t => {
  const html = `<!doctype html><html><body>
    <div class="state-flow-section"><div class="mermaid-render">
      <svg width="240" height="200" viewBox="0 0 120 100">
        <g class="edgePaths">
          <path data-id="response" d="M60,42 V58" stroke="red"/>
          <path data-id="self-loop" d="M0,50 H120" stroke="red"/>
        </g>
        <g class="edgeLabels">
          <g class="edgeLabel"><rect data-id="response" x="40" y="45" width="40" height="10"/></g>
        </g>
      </svg>
    </div></div>
    <script>${stateFlowLabelLayoutScript()}; window.layoutFixture = layoutStateFlowLabels;</script>
  </body></html>`;
  const probe = () => {
    const output = document.querySelector<HTMLElement>(".mermaid-render")!;
    (Reflect.get(window, "layoutFixture") as (output: HTMLElement) => void)(output);
    const label = output.querySelector(".edgeLabel")!.getBoundingClientRect();
    const other = output.querySelector('[data-id="self-loop"]')!.getBoundingClientRect();
    if (label.left < other.right && label.right > other.left && label.top < other.top && label.bottom > other.top) {
      throw Error("Response label covers the other route");
    }
    const leader = output.querySelector<SVGLineElement>('line[data-state-flow-leader-for="response"]');
    const anchorY = leader?.y1.baseVal.value ?? 0;
    if (!leader || leader.x1.baseVal.value !== 60 || anchorY < 42 || anchorY > 58 || Math.abs(anchorY - 50) <= 3) {
      throw Error("Response label lost its connection to its own route");
    }
  };
  checkDocumentHtml(t, html, "(" + probe.toString() + ")()");
});

async function checkStateFlowLabels(
  expected: string[], failures: string[], target: "html" | "webview" | "pdf", login: boolean
) {
  const selector = ".state-flow-section .mermaid-render svg";
  async function waitForDiagram() {
    for (let attempt = 0; attempt < 100; attempt++) {
      const svg = document.querySelector<SVGSVGElement>(selector);
      if (svg) return svg;
      await new Promise(resolve => setTimeout(resolve, 25));
    }
    throw Error("State flow did not render");
  }
  function verify(svg: SVGSVGElement) {
    if (login) {
      const nodes = Array.from(svg.querySelectorAll("g.node"));
      const idle = nodes.find(node => node.textContent?.includes("idle"))!.getBoundingClientRect();
      const authenticating = nodes.find(node => node.textContent?.includes("authenticating"))!.getBoundingClientRect();
      if ((authenticating.top - idle.bottom) / svg.getScreenCTM()!.d < 110) {
        throw Error("Login state ranks leave too little space for the return labels");
      }
    }
    const labels = Array.from(svg.querySelectorAll<SVGGElement>("g.edgeLabel")).filter(label => label.textContent?.trim());
    const names = labels.map(label => label.textContent!.replace(/\s+/gu, " ").trim());
    if (JSON.stringify(names.slice().sort()) !== JSON.stringify(expected)) throw Error("Rendered labels: " + names.join(", "));
    const paths = new Map(Array.from(svg.querySelectorAll<SVGPathElement>(".edgePaths path[data-id]"),
      path => [path.getAttribute("data-id"), path]));
    const routeId = (id: string | null) => id?.replace(/-cyclic-special-(?:1|mid|2)$/, "-cyclic-special");
    const routePoints = Array.from(paths, ([id, path]) => {
      const length = path.getTotalLength();
      const steps = Math.max(1, Math.ceil(length / 2));
      const matrix = path.getScreenCTM()!;
      return { id: routeId(id), points: Array.from({ length: steps + 1 }, (_, step) => {
        const { x, y } = path.getPointAtLength(length * step / steps);
        return { x: matrix.a * x + matrix.c * y + matrix.e, y: matrix.b * x + matrix.d * y + matrix.f };
      }) };
    });
    const frame = svg.getBoundingClientRect();
    const boxes = labels.map(label => label.getBoundingClientRect());
    for (const [index, a] of boxes.entries()) {
      const id = labels[index].querySelector("[data-id]")?.getAttribute("data-id") ?? null;
      const path = paths.get(id);
      if (!path || !Array.from(paths).some(([partId, part]) =>
        routeId(partId) === routeId(id) && part.hasAttribute("marker-end"))) {
        throw Error("Missing directed edge: " + names[index]);
      }
      if (failures.includes(names[index]) && !path.classList.contains("edge-pattern-dotted")) {
        throw Error("Missing failure edge style: " + names[index]);
      }
      if (!a.width || !a.height || a.left < frame.left - 0.5 || a.right > frame.right + 0.5
          || a.top < frame.top - 0.5 || a.bottom > frame.bottom + 0.5) {
        throw Error("Clipped or hidden transition label: " + names[index]);
      }
      if (routePoints.some(route => route.id !== routeId(id) && route.points.some(point =>
        point.x > a.left + 0.5 && point.x < a.right - 0.5 && point.y > a.top + 0.5 && point.y < a.bottom - 0.5))) {
        throw Error("Transition label covers another route: " + names[index]);
      }
      for (let other = index + 1; other < boxes.length; other++) {
        const b = boxes[other];
        if (a.left < b.right - 0.5 && b.left < a.right - 0.5 && a.top < b.bottom - 0.5 && b.top < a.bottom - 0.5) {
          throw Error("Overlapping transition labels: " + names[index] + " and " + names[other]);
        }
      }
    }
  }

  const svg = await waitForDiagram();
  for (const width of [900, 320]) {
    (svg.closest(".state-flow-section") as HTMLElement).style.width = width + "px";
    verify(svg);
    if (target === "webview") {
      const controls = svg.closest(".mermaid-block")!.querySelector(".flow-controls")!;
      const buttons = controls.querySelectorAll("button");
      for (const button of [buttons[1], buttons[0], buttons[0], buttons[2]]) {
        button.click();
        verify(svg);
      }
    }
  }
  if (target === "html") {
    const block = svg.closest(".mermaid-block")!;
    const source = block.querySelector("[data-mermaid-source]")!.cloneNode(true);
    block.replaceWith(source);
    await (Reflect.get(window, "markVSpecRenderMermaidDiagrams") as () => Promise<void>)();
    verify(await waitForDiagram());
  }
}

for (const [example, targets] of [
  ["04-real-world-screens/login-basic", ["html", "webview", "pdf"]],
  ["03-actions/form-submit-flow", ["html"]],
  ["08-contracts/repeated-question-errors-ja", ["html", "pdf"]],
  ["06-structured-sections/ordered-business-rules-ja", ["html"]],
  ["02-states/async-loading", ["html"]]
] as const) {
  for (const target of targets) {
    test("state flow labels fit in " + target + " for " + example, t => {
      const path = "../../examples/" + example + ".vspec.md";
      const result = parseMarkVSpec(readFileSync(path, "utf8"));
      const diagram = renderMermaidStateDiagram(result);
      const routes = Array.from(diagram.matchAll(/(-->|-\.->)\|"([^"]+)"\|/gu), ([, arrow, text]) => ({
        arrow,
        label: text.replace(/#(\d+);/gu, (_, code) => String.fromCodePoint(Number(code))).replace(/\s+/gu, " ").trim()
      }));
      const expected = routes.map(route => route.label).sort();
      const failures = routes.filter(route => route.arrow === "-.->").map(route => route.label);
      assert.ok(expected.length > 0);
      if (example.endsWith("async-loading")) assert.equal(expected.length, 11);
      if (example.endsWith("ordered-business-rules-ja")) {
        assert.deepEqual(expected, [
          "A3 / failure", "A3 / failure", "A3 / removed", "A3 / removed",
          "A3 / success", "A3 / success", "A5 / failure", "A5 / success"
        ]);
        assert.deepEqual(failures.sort(), ["A3 / failure", "A3 / failure", "A5 / failure"]);
      }
      if (example.endsWith("login-basic")) {
        assert.match(diagram, /S0 -->\|"A1 \/ sent"\| S1[\s\S]*S0 -\.->\|"A1 \/ send-failed"\| S0[\s\S]*S1 -\.->\|"A2 \/ failure"\| S0/u);
      }
      const mermaid = () => readFileSync(createRequire(import.meta.url).resolve("mermaid/dist/mermaid.min.js"), "utf8");
      const html = target === "html" ? renderStandaloneHtmlForFile(path).html : target === "pdf"
        ? renderPdfSource(path, { mermaidScript: mermaid() }).html
        : renderPreviewHtml(result, {} as Parameters<typeof renderPreviewHtml>[1],
          { layout: true, element: true, action: true }, undefined)
          .replace("<head>", () => `<head><script>
            window.acquireVsCodeApi = () => ({ postMessage() {}, getState() {}, setState() {} });
          </script><script>${mermaid()}</script>`);
      checkDocumentHtml(t, html, `(${checkStateFlowLabels.toString()})(${JSON.stringify(expected)}, ${JSON.stringify(failures)}, ${JSON.stringify(target)}, ${example.endsWith("login-basic")})`);
    });
  }
}

test("narrow preview goes from states to the flow without a comparison section", t => {
  checkDocument(t, "02-states/scenario-samples", () => {
    if (document.querySelector('.state-comparison, [href="#state-comparison"], [data-mm-render-key="states:comparison"]'))
      throw Error("Unexpected comparison section or link");
    const headings = Array.from(document.querySelectorAll(".document > .doc-section > h2"), h => h.textContent);
    if (!headings.some((h, i) => h?.includes("States") && headings[i + 1]?.includes("State Flow")))
      throw Error("Missing states or flow");
  });
});

test("display updates and ordinary fields link to the definition in their own view", t => {
  checkDocument(t, "04-real-world-screens/login-basic", () => {
    const toggle = document.querySelector<HTMLInputElement>("[data-repeated-toggle]")!;
    for (const viewport of ["mobile", "desktop"]) {
      for (const [scenario, number, id] of [
        ["idle-validation-error", "4", "E-ValidationMessage"],
        ["idle-auth-error", "9", "E-AuthErrorBanner"],
        ["idle-request-error", "10", "E-RequestErrorBanner"],
        ["", "3", "E-EmailInput"]
      ]) {
        const title = scenario ? "idle / " + scenario : "idle";
        const view = document.querySelector(`.state-screen-section[data-viewport="${viewport}"][data-state-view-title="${title}"]`)!;
        for (const repeated of [false, true]) {
          for (const keyboard of [false, true]) {
            if (toggle.checked !== repeated) toggle.click();
            const marker = Array.from(view.querySelectorAll<HTMLElement>(".wireframe-section .mm-marker-element"))
              .find(item => item.textContent === number);
            const label = viewport + " " + title + " #" + number;
            if (!marker?.getClientRects().length || marker.tabIndex !== 0 || marker.getAttribute("role") !== "link")
              throw Error("Missing accessible marker " + label);
            marker.focus();
            if (document.activeElement !== marker) throw Error("Cannot focus " + label);
            if (keyboard) marker.dispatchEvent(new KeyboardEvent("keydown", { key: "Enter", bubbles: true }));
            else marker.click();
            const target = document.activeElement as Element;
            if (!target.matches("tr") || !target.getClientRects().length || target.closest(".state-screen-section") !== view ||
              target.querySelector("td:first-child [data-mm-ref-id]")?.getAttribute("data-mm-ref-id") !== id)
              throw Error("Wrong definition for " + label);
            window.dispatchEvent(new Event("scroll"));
            const position = document.querySelector(".doc-position")?.textContent ?? "";
            if (!position.includes(viewport) || !position.includes(view.getAttribute("data-section-number")! + ". "))
              throw Error("Wrong position for " + label + ": " + position);
          }
        }
      }
    }
  });
});

test("contents links lead to each viewport's scenario and marker definition", t => {
  checkDocument(t, "04-real-world-screens/login-basic", () => {
    const links = Array.from(document.querySelectorAll<HTMLAnchorElement>(".toc a"))
      .filter(a => a.textContent?.includes("idle-auth-error"));
    if (links.length !== 2) throw Error("Missing mobile or desktop scenario");
    for (const [index, link] of links.entries()) {
      const view = document.getElementById(link.hash.slice(1))?.closest(".state-screen-section");
      if (view?.getAttribute("data-viewport") !== ["mobile", "desktop"][index] ||
        view.getAttribute("data-state-view-title") !== "idle / idle-auth-error")
        throw Error("Contents target another view");
      const banner = Array.from(view.querySelectorAll<HTMLElement>(".wireframe-section .mm-marker-element"))
        .find(marker => marker.textContent === "9");
      banner?.click();
      if (document.activeElement?.closest(".state-screen-section") !== view ||
        !document.activeElement?.querySelector('[data-mm-ref-id="E-AuthErrorBanner"]'))
        throw Error("Lost definition after scenario link");
    }
  });
});

test("the next chapter does not own the last case of a long action", t => {
  checkDocument(t, "03-actions/form-submit-flow", () => {
    // The last lines of the previous view can remain above a centered figure.
    const failure = document.querySelector('[data-state-view-title="idle / idle-submit-error"]')!;
    window.scrollBy(0, failure.getBoundingClientRect().top - window.innerHeight / 3);
    window.dispatchEvent(new Event("scroll"));
    const current = document.querySelector(".doc-position")?.textContent ?? "";
    if (!current.includes("idle-submit-error")) throw Error("Wrong view at send failure: " + current);
    const cases = document.querySelectorAll(".action-detail table.process-case");
    const row = cases[cases.length - 1];
    if (!row.textContent?.includes("409")) throw Error("Missing conflict case");
    row.scrollIntoView({ block: "center", behavior: "instant" });
    window.dispatchEvent(new Event("scroll"));
    const position = document.querySelector(".doc-position")?.textContent ?? "";
    if (!position.includes("Action Details")) throw Error("Wrong chapter at 409: " + position);
  });
});

test("a short final detail owns the position after a link clamped at the end", t => {
  checkDocument(t, "03-actions/form-submit-flow", () => {
    const detail = document.querySelector<HTMLElement>(".action-detail:last-child")!;
    const link = document.querySelector<HTMLAnchorElement>('a[href="#' + detail.querySelector("h3")!.id + '"]')!;
    const chapter = detail.closest(".doc-section")!;
    // Leave a short final detail and a following chapter in the same viewport.
    detail.style.height = "80px";
    detail.style.overflow = "hidden";
    const next = chapter.nextElementSibling as HTMLElement;
    next.style.height = "460px";
    next.style.overflow = "hidden";
    while (next.nextElementSibling) next.nextElementSibling.remove();
    link.click();
    window.scrollTo(0, document.documentElement.scrollHeight);
    window.dispatchEvent(new Event("scroll"));
    const position = document.querySelector(".doc-position")?.textContent ?? "";
    if (!position.includes("Action Details")) throw Error("Wrong final detail: " + position);
  });
});

test("state flow webview fits dense diagrams and only scrolls on enlargement", t => {
  checkDocument(t, "02-states/scenario-samples", () => {
    const section = document.createElement("section");
    section.className = "state-flow-section";
    section.innerHTML = `<div class="state-flow-diagram"><div class="mermaid-block has-flow-zoom">
      <div class="mermaid-render"><svg width="100%" style="max-width:120px" viewBox="0 0 800 400">
        ${'<g class="edgeLabel"></g>'.repeat(6)}
      </svg></div></div></div>`;
    document.querySelector(".document")!.append(section);
    const output = section.querySelector<HTMLElement>(".mermaid-render")!;
    const svg = section.querySelector("svg")!;
    for (const width of [330, 220]) {
      section.style.width = width + "px";
      for (const zoom of [100, 150, 75, 100]) {
        output.style.setProperty("--flow-width", zoom + "%");
        const rect = svg.getBoundingClientRect();
        const style = getComputedStyle(output);
        const available = output.clientWidth - parseFloat(style.paddingLeft) - parseFloat(style.paddingRight);
        if (Math.abs(rect.width - available * zoom / 100) > 1 || Math.abs(rect.width - 2 * rect.height) > 1)
          throw Error("Incorrect diagram scale at " + width + "px and " + zoom + "%");
        if ((output.scrollWidth > output.clientWidth) !== (zoom > 100)) throw Error("Unexpected overflow");
      }
    }
  });
});
