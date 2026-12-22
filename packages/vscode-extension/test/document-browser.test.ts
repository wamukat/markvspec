import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import { mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import test, { type TestContext } from "node:test";
import { pathToFileURL } from "node:url";
import { parseMarkVSpec } from "@markvspec/core";
import { resolvePdfBrowserCommands } from "@markvspec/exporter";
import { renderStandaloneHtml } from "../src/extension.js";

// A frame avoids Chrome's minimum window width. Run each probe inside the real
// standalone document so it exercises production CSS and initialization.
function checkDocument(t: TestContext, example: string, probe: () => void) {
  const source = readFileSync("../../examples/" + example + ".vspec.md", "utf8");
  const html = renderStandaloneHtml(parseMarkVSpec(source), undefined);
  const dir = mkdtempSync(join(tmpdir(), "markvspec-document-"));
  try {
    const path = join(dir, "test.html");
    const script = `addEventListener("load", () => {
      try { (${probe.toString()})(); parent.postMessage("pass", "*"); }
      catch (error) { parent.postMessage(String(error), "*"); }
    })`;
    writeFileSync(join(dir, "document.html"), html.replace("</body>", () => `<script>${script}</script></body>`));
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

test("narrow state comparison keeps every region and value clear of the state column", t => {
  checkDocument(t, "02-states/scenario-samples", () => {
    const table = document.querySelector<HTMLTableElement>(".state-comparison table")!;
    const wrap = table.parentElement!;
    const headers = table.tHead!.rows[0].cells;
    if (headers.length !== 3 || !table.querySelector("small a")) throw Error("Missing comparison columns or scenarios");
    for (const offset of [0, wrap.scrollWidth / 2, wrap.scrollWidth]) {
      wrap.scrollLeft = offset;
      for (const row of table.tBodies[0].rows) {
        const state = row.cells[0].getBoundingClientRect();
        for (const cell of Array.from(row.cells).slice(1)) {
          const box = cell.getBoundingClientRect();
          if (box.top < state.bottom && box.left < state.right && box.right > state.left)
            throw Error("State covers " + cell.innerText);
          if (!box.height || cell.scrollWidth > cell.clientWidth || box.right > wrap.getBoundingClientRect().right + 1)
            throw Error("Clipped value " + cell.innerText);
          if (cell.dataset.region !== headers[cell.cellIndex].textContent || getComputedStyle(cell, "::before").content === "none")
            throw Error("Missing region heading");
        }
      }
    }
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

test("comparison links lead to the same scenario as the display marker definition", t => {
  checkDocument(t, "04-real-world-screens/login-basic", () => {
    const regions = document.querySelectorAll(".state-comparison table");
    if (regions.length !== 2) throw Error("Missing mobile or desktop comparison");
    for (const [index, region] of regions.entries()) {
      const link = Array.from(region.querySelectorAll("a")).find(a => a.textContent === "idle-auth-error");
      if (!link?.getClientRects().length) throw Error("Missing scenario link");
      const view = document.getElementById(link.hash.slice(1))?.closest(".state-screen-section");
      if (view?.getAttribute("data-viewport") !== ["mobile", "desktop"][index] ||
        view.getAttribute("data-state-view-title") !== "idle / idle-auth-error")
        throw Error("Comparison targets another view");
      const banner = Array.from(view.querySelectorAll<HTMLElement>(".wireframe-section .mm-marker-element"))
        .find(marker => marker.textContent === "9");
      banner?.click();
      if (document.activeElement?.closest(".state-screen-section") !== view ||
        !document.activeElement?.querySelector('[data-mm-ref-id="E-AuthErrorBanner"]'))
        throw Error("Lost definition after comparison link");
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
