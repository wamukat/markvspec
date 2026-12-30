import { fieldValidationTraceCss, fieldValidationTracePrintCss } from "../field-validation-trace.js";
import { tableHoverCss } from "./table-hover.js";

export const handoffStyle = `
${fieldValidationTraceCss}
*{box-sizing:border-box}
html{background:#e8eff1;color:#183347;font:16px/1.55 system-ui,-apple-system,BlinkMacSystemFont,"Hiragino Sans",sans-serif;overflow-wrap:anywhere}
body{margin:0}
main{max-width:1080px;margin:28px auto;background:white;padding:3.4% 4.2%;border-top:6px solid #126d66}
h1{font-size:2em;line-height:1.28;margin:.3em 0}
h2{margin:1.2em 0 .5em;padding:.5em .8em;color:#fff;background:#173d56;font-size:1.24em;border-left:6px solid #2bb29b}
h3{margin:1.2em 0 .45em;font-size:1.15em;color:#085d57;border-bottom:2px solid #8ab4b2;padding-bottom:.3em}
h4,h5{font-size:1em;margin:1em 0 .25em}
h5{border-left:4px solid #168477;padding-left:.6em}
p{margin:.45em 0 .7em}
nav{border-block:1px solid #c2d2da;padding:.6em 0;margin:.9em 0}
nav a,.back a{display:inline;margin-right:1.2em}
a{color:#005f70;text-underline-offset:3px;text-decoration-color:#539da0}
a:hover,a:focus-visible,:target{background:#ffedb5;color:#123047}
[id]{scroll-margin-top:16px}
.meta,.src,.back{font-size:.9em;color:#405f70;font-weight:400}
.kicker{color:#08675f;font-weight:700;letter-spacing:.05em}
.note,.warn{background:#edf7f7;border-left:3px solid #3f9995;padding:.45em .65em}
span.note,span.warn{padding:.1em .25em;border:none}
.warn{background:#fff2dc;color:#733d0a}
.tag{font-size:.9em;background:#dfefed;padding:.1em .45em;border-radius:3px}
b,strong{color:#075750}
.spec{width:100%;border-collapse:collapse;table-layout:fixed;margin:.4em 0 .85em;font-size:.94em}
.spec th,.spec td{padding:.42em .58em;text-align:left;vertical-align:top;border-bottom:1px solid #c4d5dc;white-space:pre-wrap}
.spec th{background:#deebef;color:#173b52;font-weight:650}
.spec tr:nth-child(even) td{background:#f6f9fa}
${tableHoverCss(".spec")}
@media screen{
  .spec>tbody>tr:target{outline:2px solid #005f70;outline-offset:-2px}
}
pre{white-space:pre-wrap;font-size:inherit}
.drawing{margin:.55em 0;border:1px solid #b6cbd5;border-radius:5px;background:white}
figcaption{color:#365c6f;font-size:.88em;padding:.4em .7em;background:#f2f7f8}
.drawing .mm-wireframe{margin:auto;font-size:14px;padding:14px;max-width:100%}
.drawing .mm-partial-preview .mm-wireframe{padding:4px}
.drawing .mm-annotation-row,.drawing .mm-layout>.mm-marker,.drawing .mm-modal-overlay,.drawing .mm-toast-region{position:static!important;transform:none!important;max-width:100%}
.drawing .mm-annotation-row{display:flex;margin:0 0 3px}
.drawing .mm-id{font-size:12px;max-width:100%;white-space:normal;display:inline-block;line-height:1.3}
.drawing .mm-element-wrap,.drawing .mm-layout,.drawing .mm-field,.drawing .mm-element,.drawing .mm-element-wrap>*{min-width:0;max-width:100%;overflow-wrap:anywhere}
.drawing .mm-layout{break-inside:avoid}
.drawing .mm-layout-inline,.drawing .mm-field,.drawing .mm-tab-strip{flex-wrap:wrap}
.drawing .mm-partial-preview-badge{display:block;font-size:12px;overflow-wrap:anywhere}
.drawing .mm-element-wrap-badge>.mm-element{display:inline-block}
.drawing .mm-layout-grid{grid-template-columns:minmax(0,34%) minmax(0,1fr)}
.drawing .mm-layout-grid>.mm-marker{grid-column:1/-1}
.drawing .mm-element-fileinput,.drawing .mm-element-fileupload{flex-wrap:wrap}
.field-panel{display:none}
.field-panel:popover-open{display:block;width:min(32rem,92vw);max-height:82vh;overflow:auto;background:white;color:#183347;padding:1rem;border:2px solid #126d66;border-radius:8px;box-shadow:0 5px 20px #153b5244;overflow-wrap:anywhere}
.field-panel button{float:right;padding:.5em;cursor:pointer}
.field-caption{display:block}
.drawing .field-open{border:none;background:transparent;color:inherit;padding:0;font:inherit;max-width:100%;overflow-wrap:anywhere}
.drawing .mm-annotation-row a{pointer-events:auto;padding:.35em}
@supports selector(:popover-open){
.drawing .field-open{pointer-events:auto;cursor:pointer;text-decoration:underline;min-width:24px;min-height:24px}
}
.drawing .control-text{padding:0;border:0;color:#183347;line-height:1.35}
.field-kind{display:block;font-size:13px;color:#32596a}
.field-kind .control-line,.field-option .control-line,.field-value i .control-line{display:inline}
.field-kind bdi{font-weight:700}
.field-value{display:block;min-height:2em;border:1px solid #8da3b2;border-radius:4px;padding:4px 7px;margin-top:2px}
.field-value i{color:#405f70;display:block}
.mm-element-select .field-value{padding-right:1.6em;position:relative}
.mm-element-select .field-value:after{content:"▾";position:absolute;right:.45em;top:4px}
.mm-element-textarea .field-value{min-height:4.2em}
:is(.mm-element-checkbox,.mm-element-switch,.mm-element-radiogroup,.mm-element-checkboxgroup,.mm-element-choicegroup) .field-value{border:0;padding:0;min-height:0}
.field-option{display:block;break-inside:avoid}
.field-check{display:inline-block;vertical-align:middle;text-align:center;border:1px solid #436477;width:1.25em;line-height:1.15em;height:1.25em;margin-right:.4em}
.mm-element-radiogroup .field-check,.field-option-radio .field-check{border-radius:50%}
.mm-element-switch .field-check{border-radius:1em;width:2em}
.mm-element-switch .field-check.on{text-align:right}
.mm-element-switch .field-check.off{text-align:left}
.field-check.unknown{border-style:dashed}
.field-check.on{background:#e0f2ef;color:#075750}
.drawing .control-text,.control-line{display:block;max-width:100%;white-space:pre-wrap;overflow-wrap:anywhere}
/* A document can span pages. Keep overlays in reading order, out of the
   repeated caption, and leave the underlying controls legible. */
.drawing .mm-layout-overlay{position:static;inset:auto;z-index:auto;background:#edf6f7}
.drawing .mm-layout-overlay::before{font-size:.9em;color:#15525c;break-after:avoid}
.drawing .mm-layout-overlay-area::before{content:"Area overlay"}
.drawing .mm-layout-overlay-screen::before{content:"Screen overlay"}
:lang(ja) .drawing .mm-layout-overlay-area::before{content:"領域内の重ね表示"}
:lang(ja) .drawing .mm-layout-overlay-screen::before{content:"画面全体の重ね表示"}
.drawing .mm-layout-disabled,.drawing .mm-element:is([disabled],[aria-disabled="true"]){opacity:1}
.drawing .mm-layout-disabled,.drawing .control-text[aria-disabled]{background:#f1f5f9}
.drawing .mm-layout-disabled>.mm-marker-layout::after{content:" · Disabled"}
:lang(ja) .drawing .mm-layout-disabled>.mm-marker-layout::after{content:" · 無効"}
.drawing .mm-element:is([disabled],[aria-disabled="true"]):not(.control-text)::after{content:" (Disabled)";margin-inline-start:.3em}
:lang(ja) .drawing .mm-element:is([disabled],[aria-disabled="true"]):not(.control-text)::after{content:"（無効）"}
.control-line{break-inside:avoid}
.drawing .control-line b{font-weight:600;font-size:.94em}
.drawing .control-line+.control-line{margin-top:3px}
.drawing .mm-table-scroll{overflow:visible}
.drawing table{width:100%;table-layout:fixed}
.drawing td,.drawing th,.drawing button{white-space:normal!important;overflow-wrap:anywhere}
@media screen and (max-width:760px){
main{margin:0;padding:16px}
h1{font-size:1.6em}
.spec,.spec tbody,.spec tr{display:block}
.spec thead{position:absolute;clip-path:inset(50%);width:1px;height:1px;overflow:hidden}
.spec tr{border-top:2px solid #9ebabc}
.spec td{display:block;padding:.5em}
.spec td:before{display:block;content:attr(data-label);color:#45677b;font-weight:600;font-size:.85em}
.drawing{overflow:auto}
.drawing .mm-layout-grid:has(>.mm-element-wrap>.control-text){grid-template-columns:repeat(2,minmax(0,1fr))}
.drawing .mm-partial-preview{min-width:0;padding-inline:3px}
.drawing .mm-partial-preview .mm-layout{padding-inline:3px}
.drawing .mm-partial-preview .mm-wireframe{padding-inline:1px}
.drawing>.mm-wireframe,.drawing>div>.mm-wireframe{min-width:0;padding:5px}
}
@media print{
${fieldValidationTracePrintCss}
.field-panel,.field-panel:popover-open{display:none!important}
.drawing .field-open{min-height:0;min-width:0;text-decoration:none}
html,body{background:white}
main{margin:0;padding:0;max-width:none;border:none;font-size:10.5pt}
h2,h3,h4,h5,figcaption{break-after:avoid}
.drawing .mm-field-stack{break-inside:avoid}
.drawing .mm-layout{margin-block:5px;padding:9px}
.drawing .mm-wireframe{padding:6px}
/* Reserve the border and padding on each fragment. A trailing margin
   can otherwise spill into an empty fragment with only a caption. */
.drawing .mm-wireframe,.drawing .mm-layout{box-decoration-break:clone;margin-bottom:0}
.spec td,.spec th{padding:.29em .48em}
h2{color:#153b52;background:#e5eff4}
tr{break-inside:avoid}
.spec{font-size:10pt}
.src,.meta{font-size:9pt}
}
`;
