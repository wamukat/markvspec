import { tableHoverCss } from "./design/table-hover.js";

// Document typography stays outside the authored wireframe. Media-specific shells
// own positioning, source controls and the existing viewport print scale.
export function documentDesignCss(live = false, documentId = ""): string {
  // CSS escapes also keep user-supplied IDs out of the surrounding HTML grammar.
  const runningId = Array.from(documentId, char => "\\" + char.codePointAt(0)!.toString(16) + " ").join("");
  return `
:root{--doc-ink:#182b40;--doc-muted:#506278;--doc-link:#304bc6;--doc-selection:#eef2ff;--doc-line:#c4d3e4;--doc-band:#eff4f9;--doc-page:#fff}
body{color:var(--doc-ink);background:var(--doc-page);font-family:system-ui,"Hiragino Kaku Gothic ProN","Yu Gothic UI","Noto Sans JP",sans-serif}
.document{min-width:0;overflow-wrap:anywhere}
.document .screen-overview,.document .toc-inline,.toc,.document .action-detail{border-radius:0;box-shadow:none;border-color:var(--doc-line)}
.document .screen-overview{border:0;border-top:3px solid var(--doc-ink);padding-inline:0}
.document .screen-id code{background:none;border:none;color:var(--doc-link);padding:0}
.document .doc-section>h2,.document .state-screen-heading,.state-comparison h3{color:var(--doc-ink);line-height:1.3;border-bottom:1px solid var(--doc-line);padding-bottom:8px;break-after:avoid}
.document .section-number,.document .screen-id,.document .state-screen-subheading{color:var(--doc-link)}
.document .state-screen-detail-heading,.document .spec-empty,.state-comparison p{color:var(--doc-muted)}
.document .spec-table{line-height:1.45;background:var(--doc-page)}
.document .spec-table :is(th,td){border-width:1px 0;border-color:var(--doc-line);white-space:normal;overflow-wrap:anywhere}
.document .spec-table th{background:var(--doc-band);color:var(--doc-ink);font-weight:650}
.document .spec-table tbody tr:nth-child(even):not(:has(.mm-repeated-badge)){background:transparent}
.document .spec-table :is(code,.mm-ref-chip,.mm-detail-ref-id,.mm-document-ref-id),.document .action-detail dd{max-width:100%;min-width:0;white-space:normal;overflow-wrap:anywhere}
.document .mm-marker{font-variant-numeric:tabular-nums;font-weight:700;box-shadow:none}
.document .mm-marker.mm-marker-layout{color:#08647a;background:#e3f4f7;border:0;border-left:3px solid currentColor;border-radius:0}
.document .mm-marker.mm-marker-element{color:#914600;background:#fff5e5;border:1px solid currentColor;border-radius:999px}
.document .mm-marker:is(.mm-marker-action,.mm-marker-form-group){color:#146143;background:#eaf7f1;border:1px solid currentColor;border-radius:2px}
.document .mm-marker.mm-marker-form-group{border-left:4px double currentColor}
main:not(.content) .document{counter-reset:chapter}
main:not(.content) .document>:is(.doc-section,.state-comparison){counter-increment:chapter}
main:not(.content) .document>.doc-section>h2::before,main:not(.content) .document>.state-comparison>h3::before{content:counter(chapter) ". ";color:var(--doc-link)}
.state-comparison h4{margin:12px 0 6px;color:var(--doc-muted)}
.state-comparison small{display:block;margin:4px 0 0 8px}
.state-comparison .spec-table-wrap{margin:0 0 12px}
.state-comparison .spec-table{table-layout:fixed}
.state-comparison a,.toc-list a{color:var(--doc-link);text-underline-offset:3px}
.state-view-anchor{display:block}
.state-comparison{scroll-margin-top:var(--markvspec-sticky-offset,12px);margin-block:16px 24px}
.state-comparison .state-badge{margin-left:6px}
.document :is(.state-view-anchor,tr,.action-detail){scroll-margin-top:var(--markvspec-sticky-offset,12px)}
.repeated-guide{display:none}
${tableHoverCss(".document .spec-table")}
@media screen and (hover:hover){
  .document .spec-table>tbody>tr:hover:has(.mm-repeated-badge){color:var(--doc-ink)}
}
@media screen{
  :root{--markvspec-heading-state-views:${live ? 19 : 24}px;--markvspec-heading-viewport:${live ? 17 : 20}px;--markvspec-heading-state:${live ? 16 : 19}px;--markvspec-heading-detail:${live ? 14 : 16}px;--markvspec-heading-badge:12px}
  .document{font-size:${live ? 14 : 16}px;line-height:1.65}
  .document .screen-title,main>h1{font-size:${live ? 24 : 32}px;font-weight:700;line-height:1.3}
  .document .doc-section{margin-block-end:32px}
  .document .spec-table,.document .action-detail :is(dt,dd),.document .state-screen-detail-heading,.state-comparison p{font-size:${live ? 13 : 14}px}
  .document .spec-table :is(th,td){padding:8px}
  .document .wireframe-section{border:1px solid var(--doc-line);background:white;box-sizing:border-box}
  .document .wireframe-section .mm-wireframe{margin-inline:auto}
  .document .mm-marker[role=link]{pointer-events:auto;cursor:pointer}
  :focus-visible,.document tr:focus,.document tr:target{outline:2px solid var(--doc-link);outline-offset:-2px}
  .document tr:focus{background:var(--doc-selection)!important}
  /* Keep the row key and its heading together as the other columns scroll. */
  .document .spec-table>:is(thead,tbody)>tr>:first-child{position:sticky;left:0;z-index:1}
  .spec-table>tbody>tr>td:first-child{background:var(--doc-page)}
  .spec-table>tbody>tr:where(:focus,:has(.mm-repeated-badge))>td:first-child{background:inherit}
  .spec-table>tbody>tr:where(:has(.mm-unplaced-badge):not(:focus))>td:first-child{background:#fff7ed}
  .state-transition-matrix .state-transition-axis-cell{width:112px}
  :is(.spec-table-wrap,.scenario-sample-rows-wrap){scroll-padding-left:128px}
  .state-comparison{container-type:inline-size}
  /* Use the available document width, including when the contents panel is open. */
  @container (width < 38rem){
    .state-comparison .spec-table,.state-comparison :is(tbody,tr,th[scope=row],td){display:block;width:auto;min-width:0}
    .state-comparison .spec-table thead{position:absolute;clip-path:inset(50%);width:1px;height:1px;overflow:hidden}
    .document .state-comparison .spec-table th[scope=row]{position:static;border-top:2px solid var(--doc-muted)}
    .state-comparison .spec-table td::before{content:attr(data-region);display:block;color:var(--doc-muted);font-weight:650;margin-bottom:3px}
  }
  .document .mermaid-render svg{display:block;margin-inline:auto}
  .document .state-flow-section .mermaid-render:has(.edgeLabel){padding-top:42px}
  .document .state-flow-section .mermaid-render svg:has(.edgeLabel:nth-child(n+6)){min-width:780px}
  .document .mermaid-render{overflow:auto}
  body.hide-repeated-content .repeated-guide{display:flex;align-items:center;flex-wrap:wrap;gap:8px;padding:8px 12px;background:var(--doc-band);border-left:3px solid var(--doc-link);color:var(--doc-ink);font-size:13px}
  .repeated-guide button{background:white;border:1px solid var(--doc-link);color:var(--doc-link);font:inherit;cursor:pointer;padding:4px 8px}
  .toolbar input{accent-color:var(--doc-link)}
  .toolbar{background:var(--doc-page);border-color:var(--doc-line)}
  .toc{box-sizing:border-box;top:var(--markvspec-sticky-offset);max-height:calc(100vh - var(--markvspec-sticky-offset) - 12px);border:0;border-left:1px solid var(--doc-line)}
  .toc-list a{white-space:normal;overflow-wrap:anywhere}
  .toc-list li.is-active>a{border-left:3px solid var(--doc-link);background:var(--doc-selection);font-weight:700}
  .doc-position{font-size:12px;font-weight:650;line-height:1.4;color:var(--doc-link);margin-right:auto;overflow-wrap:anywhere}
  body.vscode-dark{background:var(--vscode-editor-background,#202733)}
  body.vscode-dark .toolbar,body.vscode-dark .toc{background:var(--vscode-sideBar-background,#202733);color:var(--vscode-foreground,#fff)}
  body.vscode-dark :is(.doc-position,.toolbar .control-label,.toolbar .switch-control span,.toc a:not(:hover)){color:var(--vscode-foreground,#fff)}
  body.vscode-dark .toc .toc-title{color:var(--vscode-foreground,#fff)}
  body.vscode-dark .toc .is-active>a{color:#182b40}
  body.vscode-dark :is(.toolbar,.toc) :focus-visible{outline-color:#afc2ff}
  body.vscode-dark .document{background:white;color:#182b40;color-scheme:light}
}
@media screen and (max-width:759px){
  .doc-position{width:100%}
  .document .action-detail dl{grid-template-columns:minmax(0,1fr)}
  .document .action-detail dt{margin-top:6px}
  .toolbar-controls{gap:6px}
  .toolbar .control-label{display:none}
  .document .spec-table{font-size:13px}
  .document .spec-table :is(td,th){padding:6px}
  .document .spec-table:not(.state-transition-matrix,.state-comparison table):has(>thead>tr>th:nth-child(5)){min-width:30rem}
  .document .spec-table:not(.state-comparison table)>thead>tr>th:first-child{width:112px}
  .document .state-transition-matrix:has(>thead>tr>th:nth-child(3)){min-width:36rem}
  .document .spec-table-wrap{overflow-x:auto}
  .document .screen-title,main>h1{font-size:24px}
}
@media print{
  @page{size:A4 landscape;margin:14mm;@bottom-left{content:"${runningId}";font:9pt monospace;color:#506278}@bottom-right{content:counter(page) " / " counter(pages);font:9pt system-ui;color:#506278}}
  main.content{padding:0;max-width:none}
  .document .screen-title,main>h1{font-size:18pt}
  .document .state-view-anchor{display:none}
  .document .state-screen-heading,.document .wireframe-print-section h5{margin:0 0 4pt;padding-bottom:2pt}
  .document .wireframe-section{break-inside:avoid;zoom:var(--sheet-scale,1)}
  .document .wireframe-section .mm-wireframe{margin-inline:auto}
  .document .mm-modal-overlay{break-inside:avoid}
  .document .wireframe-print-section{margin-bottom:6pt}
  .document .spec-table{font-size:9.5pt}
  .document .spec-table thead{display:table-header-group}
  .document .spec-table .print-context th{background:white;color:var(--doc-link);border-top:2px solid currentColor;font-size:8.5pt;text-align:left;padding:3pt}
  .document .spec-table tr,.document .wireframe-print-section{break-inside:avoid}
  .document .spec-table :is(th,td){overflow-wrap:anywhere}
  .document .state-comparison th,.document .state-comparison td{font-size:9pt}
  .document .mermaid-render svg{max-width:100%;max-height:150mm;width:auto!important;height:auto!important;display:block;margin:auto}
  .document .mermaid-render{break-inside:avoid;overflow:visible}
  .document .state-flow-section :is(.mermaid-block,.mermaid-render,.state-flow-diagram){min-height:0!important}
  .document .state-comparison{break-inside:avoid}
  .document .mermaid-source-toggle,.document .state-flow-table-link,.doc-position,.repeated-guide{display:none!important}
  .document .mm-marker{box-shadow:none!important}
  .document .mm-marker.mm-marker-form-group{border-left:4px double currentColor!important}
}
`;
}


// Only scale the canvas, never the specification tables or the surrounding document.
// Reserve space within the 182 mm printable height for state and wireframe headings.
export function wireframePrintScript(): string {
  return `window.addEventListener("beforeprint", () => {
    for (const article of document.querySelectorAll("article.document")) {
      const chapters = Array.from(article.querySelectorAll(":scope > .doc-section, :scope > .state-comparison"));
      const views = article.querySelector(".state-views-section");
      if (!views) continue;
      const viewports = Array.from(views.querySelectorAll(".state-viewport-section"));
      viewports.forEach((viewport, v) => {
        const states = viewport.querySelectorAll(":scope > .state-screen-section");
        states.forEach((state, s) => {
          const number = state.dataset.sectionNumber || [chapters.indexOf(views) + 1, v + 1, s + 1].join(".");
          const id = state.querySelector(".mm-wireframe")?.dataset.screen;
          const label = [id, number, state.dataset.viewport, state.dataset.stateViewTitle].filter(Boolean).join("  /  ");
          for (const head of state.querySelectorAll("table.spec-table > thead")) {
            if (head.closest(".wireframe-section") || head.querySelector(".print-context") || !head.rows.length) continue;
            const span = Array.from(head.rows[0].cells).reduce((n, cell) => n + cell.colSpan, 0);
            const row = head.insertRow(0);
            row.className = "print-context";
            const cell = document.createElement("th");
            cell.colSpan = span;
            cell.textContent = label;
            row.appendChild(cell);
          }
        });
      });
    }
    const frames = Array.from(document.querySelectorAll(".wireframe-section"));
    const heights = frames.map(frame => frame.querySelector(".mm-wireframe")?.offsetHeight || 0);
    frames.forEach((frame, index) => {
      const first = frame.closest(".state-screen-section") === frame.closest(".state-viewport-section")?.querySelector(".state-screen-section");
      const scale = Math.min(1, (first ? 450 : 520) / Math.max(1, heights[index]));
      frame.style.setProperty("--sheet-scale", String(scale));
    });
  });
  window.addEventListener("afterprint", () => {
    document.querySelectorAll("thead > tr.print-context").forEach(row => row.remove());
  });`;
}
