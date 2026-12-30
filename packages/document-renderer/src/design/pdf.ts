import type { RendererMessages } from "@markvspec/core";
import { documentDesignCss, escapeHtml, wireframePrintScript } from "../index.js";
import { stateFlowLabelLayoutScript } from "../state-flow-label-layout.js";
import { renderScreenPreviewStyles } from "./preview-document-styles.js";
import { renderPreviewPrintWireframeOverrideStyle } from "./preview-styles.js";

export function renderPdfHtml(body: string, id: string, locale: string, messages: RendererMessages, mermaidScript?: string): string {
  const nonce = crypto.randomUUID();
  return `<!doctype html><html lang="${escapeHtml(locale)}"><head><meta charset="utf-8">
    <meta http-equiv="Content-Security-Policy" content="default-src 'none'; img-src data:; style-src 'unsafe-inline'; script-src 'nonce-${nonce}'">
    <title>${escapeHtml(id)}</title><style>
    ${renderScreenPreviewStyles()}
    ${documentDesignCss(false, id)}
    .mm-spinner-symbol { animation:none!important }
    .display-update-arrow { margin-inline:0.4em }
    @media print {
      .pdf-screen .document { padding:0 }
      .document .state-view-anchor { display:block; height:0 }
      .pdf-chapter { font-weight:700; border-top:1px solid #9daebb }
      .pdf-screen { break-before:page }
      .toc-inline .toc-list { display:block; columns:2 }
      .toc-inline .toc-list li { break-inside:avoid }
      .toc-inline .toc-list a { white-space:normal; overflow-wrap:anywhere; overflow:visible }
      .toc-inline .toc-list .pdf-state { padding-left:18px }
      .pdf-screen .toc-inline { display:none }
      .document img { max-width:100%; max-height:135mm; object-fit:contain }
      .mermaid-render svg { max-width:100%; max-height:145mm }
      .document .spec-table td { overflow-wrap:anywhere }
      /* Keep an empty state Actions summary compact enough to follow its tables. */
      .action-spec-fragment:has(> h5:first-child + .spec-empty:last-child) {
        display:flex; flex-wrap:wrap; align-items:baseline; column-gap:.6em;
        margin-top:4pt; break-inside:avoid;
      }
      .action-spec-fragment:has(> h5:first-child + .spec-empty:last-child) > :is(h5,.spec-empty) { margin:0 }
    }
    </style></head><body>
    <main class="content"><section class="preview">${body}</section></main>
    ${renderPreviewPrintWireframeOverrideStyle({ includePartialPreviewClamp: true })}
    <script nonce="${nonce}">${wireframePrintScript()}</script>
    <script nonce="${nonce}">${mermaidScript ?? ""}</script>
    <script nonce="${nonce}">
    const toc = document.querySelector("[data-toc-list]");
    toc?.replaceChildren();
    for (const [index, section] of document.querySelectorAll(".document > .doc-section, .state-viewport-section, .state-screen-section, .pdf-screen").entries()) {
      const heading = section.querySelector("h2,h3,h4");
      if (!heading || !toc) continue;
      section.id ||= "pdf-section-" + index;
      const item = document.createElement("li");
      const link = document.createElement("a");
      link.href = "#" + section.id;
      link.textContent = section.dataset.title || Array.from(heading.childNodes, node => node.textContent.trim()).filter(Boolean).join(" ");
      if (section.matches(".pdf-screen")) item.className = "pdf-chapter";
      if (section.matches(".state-screen-section")) item.className = "pdf-state";
      item.append(link);
      toc.append(item);
    }

    for (const head of document.querySelectorAll(".transition-details thead, .state-transition-matrix thead")) {
      const section = head.closest(".doc-section");
      const title = section.querySelector("h2").textContent.trim();
      const screen = section.closest(".document").querySelector(".screen-id")?.textContent;
      const span = Array.from(head.rows[0].cells).reduce((n, cell) => n + cell.colSpan, 0);
      const row = head.insertRow(0);
      row.className = "print-context";
      const cell = document.createElement("th");
      cell.colSpan = span;
      cell.textContent = [screen, title].filter(Boolean).join(" / ");
      row.append(cell);
    }

    ${stateFlowLabelLayoutScript()}
    async function preparePrint() {
      const blocks = Array.from(document.querySelectorAll("[data-mermaid-source]"));
      const diagrams = blocks.map(block => {
        const node = document.createElement("div");
        node.className = "mermaid-render";
        node.textContent = block.dataset.failure;
        if (block.nextElementSibling?.matches("[data-mermaid-placeholder]")) block.nextElementSibling.remove();
        block.replaceWith(node);
        return { node, source: block.textContent, failure: block.dataset.failure };
      });
      await Promise.all([document.fonts.ready, ...Array.from(document.images, image => image.decode().catch(() => image.replaceWith(image.alt + " (" + image.dataset.path + ")")))]);
      if (!window.mermaid) return;
      window.mermaid.initialize({ startOnLoad:false, securityLevel:"strict", theme:"default", deterministicIds:true, handDrawnSeed:42, suppressErrorRendering:true });
      for (const [index, diagram] of diagrams.entries()) {
        try {
          const source = stateFlowMermaidSource(diagram.source, diagram.node);
          diagram.node.innerHTML = (await window.mermaid.render("pdfDiagram" + index, source)).svg;
          layoutStateFlowLabels(diagram.node);
        } catch {
          diagram.node.textContent = diagram.failure;
        }
      }
      await document.fonts.ready;
    }
    for (const block of document.querySelectorAll("[data-mermaid-source]")) {
      block.dataset.failure = window.mermaid ? ${JSON.stringify(messages.mermaidRenderFailed).replaceAll("<","\\u003c")} : ${JSON.stringify(messages.mermaidUnavailable).replaceAll("<","\\u003c")};
    }
    preparePrint();
    </script></body></html>`;
}
