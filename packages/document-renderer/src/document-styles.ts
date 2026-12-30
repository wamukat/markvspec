import { fieldValidationTraceCss, fieldValidationTracePrintCss } from "./field-validation-trace.js";

// Document typography stays outside the authored wireframe. Media-specific shells
// own positioning, source controls and the existing viewport print scale.
export function documentDesignCss(live = false, documentId = ""): string {
  // CSS escapes also keep user-supplied IDs out of the surrounding HTML grammar.
  const runningId = Array.from(documentId, char => "\\" + char.codePointAt(0)!.toString(16) + " ").join("");
  // VS Code applies its editor background to code on the white document.
  const caseContrast = live ? "\n  body.vscode-dark .document .scenario-cases code.mm-inline-token{background:transparent}" : "";
  return `
:root{--doc-ink:#183450;--doc-muted:#425970;--doc-link:#205880;--doc-selection:#e3f3f1;--doc-line:#c4d2df;--doc-band:#eaf1f6;--doc-accent:#125953;--doc-page:#fff}
body{color:var(--doc-ink);background:var(--doc-page);font-family:system-ui,"Hiragino Kaku Gothic ProN","Yu Gothic UI","Noto Sans JP",sans-serif}
.document{min-width:0;overflow-wrap:anywhere}
${fieldValidationTraceCss}
.document .screen-overview,.document .toc-inline,.toc,.document .action-detail{border-radius:0;box-shadow:none;border-color:var(--doc-line)}
.document .screen-overview{border:0;border-top:3px solid var(--doc-ink);padding-inline:0}
.document .screen-summary{border:0;padding:0;margin:0}
.document .screen-summary h1{border:0;padding:0;margin:0}
.document .screen-summary .screen-id{margin-top:4px}
.document .screen-summary .screen-id code{white-space:normal;overflow-wrap:anywhere;max-width:100%;font-weight:500;color:var(--doc-muted)}
.document .screen-summary .screen-description{margin-top:10px}
.document .screen-summary .screen-description>p{margin:0}
.document .screen-summary .screen-description>p+p{margin-top:6px}
.document .screen-summary + .screen-meta-block{margin:18px 0 0;border-top:1px solid var(--doc-line)}
.document .screen-id code{background:none;border:none;color:var(--doc-link);padding:0}
.document .doc-section>h2{color:var(--doc-ink);line-height:1.5;border-bottom:2px solid currentColor;padding-bottom:8px;break-after:avoid}
.document :is(.state-screen-heading,.state-viewport-section>h3,.action-detail h3){color:var(--doc-ink);background:var(--doc-band)}
.document :is(.state-screen-subheading,.state-screen-detail-heading,.element-detail-group>h4){color:var(--doc-accent)}
/* The rail identifies the steps of one action. It carries no direction:
   only a branch with an explicit instruction says whether processing continues. */
.document .process-flow{display:block;border-left:2px solid #78ada8;margin-left:6px;padding-left:14px}
.document .process-card{border:0;border-radius:0;padding:0;min-width:0}
.document .process-card+.process-card{margin-top:16px}
.document .process-flow>.process-card>.process-card-header{position:relative}
.document .process-flow>.process-card>.process-card-header::before{content:"";position:absolute;left:-20px;top:calc(50% - 5px);width:10px;height:10px;border-radius:50%;background:#14685f;box-shadow:0 0 0 2px white}
.document .process-parallel-children{display:block;border:1px solid #91bfba;padding:10px}
.document .process-parallel-group-card>.process-card-header{margin:0;background:#d8ede8}
.document .process-card li:has(>.process-params){list-style:none;margin:6px 0}
.document .process-params col:first-child{width:30%}
.document :is(.process-case,.process-params,.process-summary){table-layout:fixed;border-collapse:separate;border-spacing:0;width:100%;margin:10px 0 0;font:inherit;text-align:left;color:var(--doc-ink);--case-fill:white}
.document .process-case col:first-child{width:165px}
.document .request-supersession .process-card-meta{display:inline-block;white-space:nowrap}
.document :is(.process-case,.process-params,.process-summary) :is(th,td){text-align:left;vertical-align:top;white-space:normal;overflow-wrap:anywhere;font:inherit;padding:6px 10px;border:0;border-bottom:1px solid var(--doc-line);background:var(--case-fill)}
.document :is(.process-case,.process-params,.process-summary) th{font-weight:600;color:var(--doc-muted)}
.document :is(.process-case,.process-params,.process-summary) th[scope=row]{border-right:1px solid var(--doc-line)}
.document :is(.process-case,.process-params,.process-summary) thead th{background:#e4edf5;color:var(--doc-ink);border-top:1px solid #aac0d1}
.document .process-case .process-instruction{font-weight:650;color:var(--doc-accent)}
.document .process-card-header[id]{scroll-margin-top:var(--markvspec-sticky-offset,72px)}
.document .branch-title{font-weight:700;color:var(--doc-accent);margin-top:14px;line-height:1.7;overflow-wrap:anywhere;break-after:avoid}
.document .branch-title b,.document .receive-property{font:700 13px Menlo,monospace}
.document .receive-label{display:block;color:var(--doc-muted);font-size:.93em}
.document .receive-value{display:inline-block;max-width:100%;box-sizing:border-box;padding-left:7px;text-wrap:pretty}
.document .receive-property{white-space:nowrap}
.document .branch-title a{color:inherit;text-decoration:underline;text-underline-offset:3px}
.document .branch-source{font-weight:400;white-space:normal;overflow-wrap:anywhere}
.document .case-line{display:flex;align-items:baseline;gap:4px 14px;flex-wrap:wrap}
.document .case-line>*{min-width:0;overflow-wrap:anywhere}
.document .case-label{position:absolute;clip-path:inset(50%);width:1px;height:1px;overflow:hidden}
.document .case-line .process-case-context{margin-left:auto;background:none;border:0;padding:0;font:12px Menlo,monospace;white-space:normal;color:var(--doc-muted)}
.document .case-predicate{font-weight:700;color:var(--doc-ink)}
@media screen{
  .document .case-branch{position:relative;margin-left:7px;padding:10px 0 0 22px}
  .document .case-branch::before,.document .case-branch::after{content:"";position:absolute;left:0;border-left:2px solid #749f9c}
  .document .case-branch::before{top:0;height:30px;width:22px;border-bottom:2px solid #749f9c;border-bottom-left-radius:6px}
  .document .case-branch:not(:last-child)::after{top:25px;bottom:0}
  .document .case-branch .process-case{margin:0}
  .document .case-predicate{font-size:15px}
  .document .case-line .case-predicate+span .mm-doc-label{color:var(--doc-muted);font-weight:500}
}
@media screen and (max-width:540px){
  .document .case-branch{padding-left:14px;margin-left:4px}
  .document .case-branch::before{width:14px}
  .document .case-line{gap:2px 8px}
  .document .case-predicate{width:100%}
}
.document :is(.process-case,.process-params,.process-summary) :is(code,.mm-ref-chip,.mm-detail-ref-id,.mm-document-ref-id){max-width:100%;min-width:0;white-space:normal;overflow-wrap:anywhere}
@media screen{
  .document :is(.process-case,.process-params,.process-summary):focus-within{--case-fill:var(--doc-selection)}
  .document .action-detail dt:has(+dd>.process-flow){position:absolute;width:1px;height:1px;overflow:hidden;clip-path:inset(50%)}
  .document .action-detail dd:has(>.process-flow){grid-column:1/-1;padding:14px 0}
}
@media screen and (max-width:540px){
  .document :is(.process-case,.process-params,.process-summary) :is(td,th){padding:5px}
  .document .process-case col:first-child{width:32%}
  .document .process-parallel-children{padding:6px}
}
.document .process-card-header{background:#edf6f5;color:var(--doc-accent)}
.document .process-card-title .mm-doc-label{color:white;background:#126760;border:0;border-radius:3px}
.document .section-number,.document .screen-id,.document .action-detail dt{color:var(--doc-link)}
.document .spec-empty{color:var(--doc-muted)}
.document .spec-table{line-height:1.45;background:var(--doc-page)}
.document .spec-table :is(th,td){border-width:1px 0;border-color:var(--doc-line);white-space:normal;overflow-wrap:anywhere}
.document .spec-table th{background:var(--doc-band);color:var(--doc-ink);font-weight:650}
.document .spec-table>thead>tr>th{border-bottom-color:#9bb2c6}
/* Leave room for the diagnostic level and line number beside long messages.
   Exported locations may include a file path, so keep them wrappable. */
.mm-diagnostic-severity{white-space:nowrap}
:is(.document .spec-table:has(.mm-diagnostic-severity),.mm-export-diagnostics table)>thead>tr>th:nth-child(2){min-width:5ch}
.document .spec-table:has(.mm-diagnostic-severity)>tbody>tr>td:nth-child(2){white-space:nowrap}
/* Solid cell fills also cover content scrolling under the sticky key. */
.document .spec-table>tbody>tr>td{background:var(--doc-page)}
.document .spec-table>tbody:where(:not(.spec-item))>tr:where(:nth-child(even))>td,
.document .spec-table>tbody:where(.spec-item:nth-of-type(even))>tr>td{background:#edf4f8}
.document .spec-table>tbody>tr:where(:has(.mm-repeated-badge))>td{background:#f8fafc}
.document .spec-table>tbody>tr:where(:has(.mm-unplaced-badge))>td{background:#fff7ed}
.document .spec-table>.spec-item>tr>td{border-color:#d9e4ea}
.document .spec-table>.spec-item>tr:first-child>td{border-top-color:#b3c7d5}
.document .spec-table>.spec-item>tr:last-child>td,.document .spec-table>.spec-item>tr>td[rowspan]{border-bottom-color:#b3c7d5}
.document .spec-table :is(code,.mm-ref-chip,.mm-detail-ref-id,.mm-document-ref-id),.document .action-detail dd{max-width:100%;min-width:0;white-space:normal;overflow-wrap:anywhere}
.document .mm-marker{font-variant-numeric:tabular-nums;font-weight:700;box-shadow:none}
.document .mm-marker.mm-marker-layout{color:#08647a;background:#e3f4f7;border:0;border-left:3px solid currentColor;border-radius:0}
.document .mm-marker.mm-marker-element{color:#914600;background:#fff5e5;border:1px solid currentColor;border-radius:999px}
.document .mm-marker:is(.mm-marker-action,.mm-marker-form-group){color:#146143;background:#eaf7f1;border:1px solid currentColor;border-radius:2px}
.document .mm-marker.mm-marker-form-group{border-left:4px double currentColor}
main:not(.content) .document{counter-reset:chapter}
main:not(.content) .document>.doc-section{counter-increment:chapter}
main:not(.content) .document>.doc-section>h2::before{content:counter(chapter) ". ";color:var(--doc-link)}
.toc-list a{color:var(--doc-link);text-underline-offset:3px}
.state-view-anchor{display:block}
.document :is(.state-view-anchor,tr,.action-detail){scroll-margin-top:var(--markvspec-sticky-offset,12px)}
.repeated-guide{display:none}
@media screen{
  :root{--markvspec-heading-state-views:${live ? 19 : 24}px;--markvspec-heading-viewport:${live ? 17 : 20}px;--markvspec-heading-state:${live ? 16 : 19}px;--markvspec-heading-detail:${live ? 14 : 16}px;--markvspec-heading-badge:12px}
  .document{font-size:${live ? 14 : 16}px;line-height:1.65}
  .document .screen-title,main>h1{font-size:${live ? 24 : 26}px;font-weight:700;line-height:1.55;letter-spacing:.025em;color:var(--doc-ink)}
  .document .doc-section>h2{font-size:var(--markvspec-heading-state-views);margin:0 0 16px;letter-spacing:.035em}
  .document :is(.state-screen-heading,.state-viewport-section>h3,.action-detail h3){border-left:4px solid #24537a;padding:8px 12px;line-height:1.5}
  .document :is(.state-screen-detail-heading,.element-detail-group>h4){padding:6px 0;border-bottom:1px solid #b6d6d3}
  .document .action-detail-list{gap:32px}
  .document .action-detail{border:0;padding:0}
  .document{--doc-title:#29475b;--doc-label:#f0f4f7;--doc-grid:#afbfcb}
  .document .action-detail h3{font-size:16px;margin:0;background:var(--doc-title);color:white;border:0;padding:12px 16px}
  .document .action-detail h3::before{display:none}
  .document .action-detail dt{background:var(--doc-label);color:var(--doc-title);font-weight:600}
  .document .action-detail .process-card-header{background:#e3efef;border-left:4px solid #14786e}
  .document :is(.process-case,.process-params,.process-summary){border:1px solid var(--doc-grid);border-radius:4px;overflow:hidden;margin-top:14px}
  .document :is(.process-case,.process-params,.process-summary) th[scope=row]{background:var(--doc-label);color:var(--doc-title)}
  .document :is(.process-case,.process-params,.process-summary) thead th{background:#dbe6ee;color:#24465c;border-top:0;padding:8px 12px}
  .document .process-case thead .mm-doc-label{background:transparent;border:0;color:inherit;font:700 13px/1.55 Menlo,monospace}
  .document :is(.process-case,.process-params,.process-summary) tbody:last-child tr:last-child>*{border-bottom:0}
  .document .action-detail dl{display:grid;grid-template-columns:118px minmax(0,1fr);gap:0;margin:0}
  .document .action-detail :is(dt,dd){line-height:1.7;padding:8px 12px;margin:0;border-bottom:1px solid #e0e7ed}
  .document .action-detail dd p{max-width:48em;margin:0}
  .document .process-card-header{padding:6px 12px;margin:0 0 9px}
  .document .process-card>ul{margin-left:15px}
  .document .process-card li+li{margin-top:3px}
  .document .process-card li::marker{color:#72899d}
  .document .state-flow-section .mermaid-render{border-color:var(--doc-line);border-radius:0;background:#fafcfe}
  .document .toc-inline{background:#f6f9fc}
  .document .doc-section{margin-block-end:32px}
  .document .spec-table,.document .action-detail :is(dt,dd),.document .state-screen-detail-heading{font-size:${live ? 13 : 14}px}
  .document .spec-table :is(th,td){padding:10px 12px;line-height:1.65}
  .document .spec-table thead th{font-size:13px;letter-spacing:.025em}
  .document .wireframe-section{border:1px solid var(--doc-line);background:#eff3f6;padding:clamp(6px,1.5vw,16px);box-sizing:border-box}
  .document .wireframe-section>.mm-wireframe{margin-inline:auto;background:white;border:1px solid var(--doc-grid);padding:clamp(5px,1vw,12px)}
  .document .mm-wireframe .mm-layout{background-color:white;box-shadow:none}
  .document .mm-wireframe .mm-layout-disabled{opacity:1;background-color:#f0f4f7;border-style:dashed}
  .document .mm-wireframe :is(.mm-element-input,.mm-element-select):not([disabled]){border-color:#8da2b1}
  .document .mm-wireframe .mm-marker-element{background:#fff7e9;border-color:#bd803c}
  body:not(.hide-marker-element) .document .mm-layout-stack>.mm-field-stack:has(.mm-element-wrap-annotated .mm-marker-element){padding-inline-start:26px}
  .document .mm-layout-stack>.mm-field-stack>.mm-element-wrap-annotated>.mm-annotation-row{left:-26px;top:50%;transform:translateY(-50%)}
  /* Unnumbered headings use the full element ID. Let the marker size its own space. */
  body:not(.hide-marker-element) .document .mm-layout-stack>.mm-element-wrap-heading:has(.mm-marker-element){display:flex;align-items:center;flex-wrap:wrap;column-gap:6px}
  body:not(.hide-marker-element) .document .mm-layout-stack>.mm-element-wrap-heading:has(.mm-marker-element)>.mm-annotation-row{position:static;order:-1;transform:none}
  .document .spec-table{border:1px solid var(--doc-grid);border-collapse:separate;border-spacing:0;border-radius:4px}
  .document .spec-table>thead>tr>th,.mm-export-diagnostics table>thead>tr>th{background:var(--doc-title,#29475b);color:white}
  .document .spec-table>thead>tr>th+th{border-left:1px solid #657e90}
  .document .spec-table>thead>tr>th :is(code.mm-doc-label,.from,.to){background:transparent;color:inherit;border:0}
  .document .spec-table>tbody th[scope=row],.document .spec-table>.spec-item>tr:first-child>td:first-child{background:var(--doc-label);border-right:1px solid var(--doc-grid)}
  .document .spec-table>.spec-item>tr>td{border-top:0}
  .document .spec-table:is(.state-transition-matrix,:has(>.spec-item))>tbody>tr:where(:not(:has(.mm-unplaced-badge,.mm-repeated-badge)))>td{background:var(--doc-page)}
  .document .spec-table>.spec-item>tr:first-child>td:first-child .mm-detail-ref-id{font-size:12px}
  .document .spec-table>.spec-item>tr:first-child>td:first-child:has(.mm-detail-ref-id){min-width: min(10rem,40vw)}
  .document .spec-table.state-transition-matrix :is(th,td){border:0;border-right:1px solid var(--doc-grid);border-bottom:1px solid var(--doc-grid);vertical-align:middle}
  .document .state-transition-matrix tr>:last-child{border-right:0}
  .document .state-transition-matrix tbody tr:last-child>*{border-bottom:0}
  .document .state-transition-matrix th{text-align:center;height:48px}
  .document .state-transition-axis-labels{padding:3px 8px;font-size:12px}
  .document .state-transition-axis-labels .from{align-self:end}
  .document .state-transition-axis-labels .to{align-self:start}
  .document :is(a,[role=link],.mm-ref-chip.mm-source-jump-target):hover{text-decoration:underline;text-underline-offset:3px}
  .document .request-supersession [role=link]{color:var(--doc-link);cursor:pointer}
  .document .mm-marker[role=link]{pointer-events:auto;cursor:pointer}
  :focus-visible,.document tr:focus,.document tr:target{outline:2px solid var(--doc-link);outline-offset:-2px}
  .document tr:focus{background:var(--doc-selection)!important}
  /* Keep the row key and its heading together as the other columns scroll. */
  .document .spec-table>:is(thead,tbody)>tr>:first-child{position:sticky;left:0;z-index:1}
  .document .spec-table>.spec-item>tr+tr>:first-child{position:static}
  .document .business-rule-references :is(th,td):nth-child(4){min-width:6em}
  .document .business-rule-references :is(th,td):nth-child(5){white-space:nowrap}
  /* A multi-line relationship label can obscure the explanation in a split editor. */
  .document .business-rule-trace .spec-table>:is(thead,tbody)>tr>:first-child{position:static}
  .document .spec-table>tbody>tr:where(:focus-visible,:has(:focus-visible))>:is(th,td),
  .document .spec-table>.spec-item:where(:has(:focus-visible))>tr>td{background:var(--doc-selection)}
  .document .spec-table>.spec-item>tr:has(:focus-visible)>td:not([rowspan]){box-shadow:inset 0 -2px #438b86}
  .state-transition-matrix .state-transition-axis-cell{width:112px}
  :is(.spec-table-wrap,.scenario-sample-rows-wrap){scroll-padding-left:128px}
  .document .mermaid-render svg{display:block;margin-inline:auto}
  @media screen {
    .document .state-flow-section :where(.mermaid-block)>.mermaid-render:has(.edgeLabel){padding-top:42px}
    .document .state-flow-section :not(.has-flow-zoom)>.mermaid-render svg:has(.edgeLabel:nth-child(n+6 of .edgeLabel)){min-width:780px}
    .document .state-flow-section .has-flow-zoom .mermaid-render>svg{min-width:0;max-width:none!important;width:var(--flow-width,100%);height:auto}
  }
  .document .mermaid-render{overflow:auto}
  .document .state-flow-section .has-flow-zoom .mermaid-render{padding:12px;min-height:0}
  .document .state-flow-diagram:has(.has-flow-zoom),.document .state-flow-diagram .has-flow-zoom{min-height:0}
  .flow-controls{display:flex;flex-wrap:wrap;justify-content:flex-end;align-items:center;gap:3px;padding:8px 4px 8px 42px}
  .flow-controls button{position:static;background:white;border:1px solid var(--doc-line);border-radius:4px;color:var(--doc-ink);cursor:pointer;font-family:inherit;font-weight:600;font-size:12px;min-width:28px;height:28px;padding:0 3px}
  .flow-controls button:disabled{opacity:.45;cursor:default}
  .flow-controls button:focus-visible{outline:2px solid var(--doc-link);outline-offset:2px}
  .flow-controls output{min-width:4ch;text-align:center;font-size:12px;font-variant-numeric:tabular-nums}
  .is-source-visible .flow-controls>:not(.mermaid-source-toggle){display:none}
  .has-flow-zoom .mermaid-source{padding-top:12px}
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
  body.vscode-dark .document{background:white;color:#182b40;color-scheme:light}${caseContrast}
}
@media screen and (max-width:759px){
  .doc-position{width:100%}
  .document .action-detail dl{grid-template-columns:98px minmax(0,1fr)}
  .document .action-detail dt{font-size:12px;padding-inline:5px}
  .document .action-detail dd{overflow-wrap:anywhere;padding-inline:8px}
  .document .process-case th[scope=row]{font-size:12px}
  .toolbar-controls{gap:6px}
  .toolbar .control-label{display:none}
  .document .spec-table{font-size:13px}
  .document .spec-table :is(td,th){padding:6px}
  .document .spec-table:not(.state-transition-matrix):has(>thead>tr>th:nth-child(5)){min-width:30rem}
  .document .spec-table>thead>tr>th:first-child{width:112px;min-width:112px}
  .document .spec-table:not(.state-transition-matrix)>thead>tr:has(>th:nth-child(5))>th+th{min-width:5rem}
  .document .state-transition-matrix:has(>thead>tr>th:nth-child(3)){min-width:36rem}
  .document .validation-section .spec-table>thead>tr>th+th{min-width:13rem}
  .document .spec-table td:has(.validation-run,.field-validation-references){min-width:11rem}
  .document .spec-table-wrap{overflow-x:auto}
  .document .screen-title,main>h1{font-size:24px}
}
@media print{
${fieldValidationTracePrintCss}
  @page{size:A4 landscape;margin:14mm;@bottom-left{content:"${runningId}";font:9pt monospace;color:#506278}@bottom-right{content:counter(page) " / " counter(pages);font:9pt system-ui;color:#506278}}
  main.content{padding:0;max-width:none}
  .document .screen-title,main>h1{font-size:18pt}
  .document .state-view-anchor{display:none}
  .document .state-screen-heading,.document .wireframe-print-section h5{margin:0 0 4pt;padding-bottom:2pt}
  .document .wireframe-section{break-inside:avoid;zoom:var(--sheet-scale,1)}
  .document .wireframe-section .mm-wireframe{margin-inline:auto}
  /* Let heading badges take up space and wrap with the heading on narrow sheets. */
  .document .wireframe-section .mm-element-wrap-heading:has(>.mm-annotation-row){display:flex;align-items:center;flex-wrap:wrap;column-gap:6px;break-inside:avoid}
  .document .wireframe-section .mm-element-wrap-heading>.mm-annotation-row{position:static;order:-1;transform:none;width:max-content;min-width:0;max-width:100%}
  .document .wireframe-section .mm-element-wrap-heading>.mm-element-heading{min-width:0;overflow-wrap:anywhere}
  .document .wireframe-section .mm-element-wrap-heading .mm-annotation-row :is(.mm-id,.mm-marker-link){min-width:0;max-width:100%;white-space:normal;overflow-wrap:anywhere}
  .document .mm-modal-overlay{break-inside:avoid}
  .document .wireframe-print-section{margin-bottom:6pt}
  .document .spec-table{font-size:9.5pt}
  .document .business-rule-trace .spec-table :is(th,td){padding:3pt;line-height:1.4}
  .document .business-rule-references .spec-table{table-layout:fixed}
  .document .business-rule-references th:first-child{width:16%}
  .document .business-rule-references th:nth-child(4){width:12%}
  .document .business-rule-references th:nth-child(5){width:8%}
  .document .business-rule-references th:last-child{width:36%}
  .document .business-rule-references td:nth-child(5) a{white-space:nowrap}
  .document .action-detail-list,.document .action-detail dl{display:block}
  .document .action-detail+.action-detail{margin-top:10pt}
  .document .action-detail dt{break-after:avoid;color:var(--doc-link);margin-top:3pt}
  .document .action-detail dd{margin:0 0 4pt 12pt}
  .document .action-detail dl>dt:has(+dd>.process-flow){display:none}
  .document .action-detail dd:has(>.process-flow){margin:5pt 0}
  .document .action-detail dt:has(+dd>.process-summary){display:none}
  .document .action-detail dd:has(>.process-summary){margin:0}
  .document .process-summary{break-inside:avoid;print-color-adjust:exact}
  .document .process-summary col:first-child{width:10%}
  .document .process-summary thead code{float:right}
  .document .process-case{margin-top:5pt;print-color-adjust:exact}
  .document .process-case col:first-child{width:19%}
  .document :is(.process-case,.process-params,.process-summary) thead{display:table-header-group;break-inside:avoid;break-after:avoid}
  .document :is(.process-case,.process-params,.process-summary) tr{break-inside:avoid}
  .document .process-case tr.process-description{break-inside:auto}
  .document :is(.process-case,.process-params,.process-summary) :is(td,th){padding:2pt 5pt}
  .document .process-card-header{padding:3pt 6pt;print-color-adjust:exact}
  .document .spec-table thead{display:table-header-group}
  .document .spec-table .print-context th{background:#dbe8ee;color:var(--doc-link);border-top:2px solid currentColor;font-size:8.5pt;text-align:left;padding:3pt}
  .document .spec-table tr,.document .spec-table>.spec-item,.document .wireframe-print-section{break-inside:avoid}
  .document :is(h2,h3,h4,h5,h6,.process-card-header,.spec-table thead){break-after:avoid}
  .document .spec-table{print-color-adjust:exact}
  .document .spec-table :is(th,td){overflow-wrap:anywhere}
  .document .mermaid-render svg{max-width:100%;max-height:150mm;width:auto!important;height:auto!important;display:block;margin:auto}
  .document .mermaid-render{break-inside:avoid;overflow:visible}
  .document .state-flow-section .mermaid-render svg{max-width:100%!important;print-color-adjust:exact}
  .document .state-flow-section :is(.mermaid-block,.mermaid-render,.state-flow-diagram){min-height:0!important}
  .document .flow-controls,.document .mermaid-source-toggle,.document .state-flow-table-link,.doc-position,.repeated-guide{display:none!important}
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
      const chapters = Array.from(article.querySelectorAll(":scope > .doc-section"));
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
