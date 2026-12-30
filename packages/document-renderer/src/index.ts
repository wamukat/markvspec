import {
  renderFieldValidationReferences,
  renderFieldValidationSequences,
  validationAnchorLink,
  validationCandidateAnchor,
  validationDefinitionAnchor,
  validationRunBadge,
  type FieldValidationTrace
} from "./field-validation-trace.js";
import { partialScenarioPreview } from "./partial-scenario-preview.js";
import { createRowActionDetailsPresenter, renderRowStepDetails, type RowActionDetailsPresenter } from "./row-action-details.js";
import { renderDocumentBusinessRuleTraces, ruleTraceAnchor } from "./business-rule-trace.js";
import { caseGroup, processParameters, renderDirectProcessChecks, renderProcessCases } from "./process-cases.js";
import { createRequestSupersessionPresenter, type RequestSupersessionPresenter } from "./request-supersession.js";
import { actionOriginRows, isDocumentLifecycleTrigger, multipleResponseSources, responseSourceNote, transitionOriginChain } from "./action-origins.js";
import { collectStaticStateFlowNodes, isStaticTerminalTransitionTarget } from "./state-flow.js";
import { displayElementDefinition } from "./display-element-definition.js";
import { buildFieldValidationTrace, buildRequestSupersessionTrace, buildViewportStateScreenReadModels, resolveDisplayMessageReference } from "@markvspec/core/browser";
export { renderStateComparison, stateViewAnchor } from "./state-comparison.js";
import { displayReferences } from "@markvspec/core/browser";
import { requests } from "@markvspec/core/browser";
import { decisions } from "@markvspec/core/browser";
import { documentDisplayRenderer, resolveDisplayState, renderMarkVSpecHtml, effectiveHistoryFields, latestHistoryBasicInfo, messagesForLocale, propertyString as corePropertyString, resolveMarkVSpecEntityReference } from "@markvspec/core/browser";
import type { MarkVSpecRenderOptions, MarkVSpecParseResult, RendererMessages, StateScreenReadModel } from "@markvspec/core/browser";
import {
  renderStateViewsSection as renderStaticStateViewsSection,
  type StaticStateViewRenderingSupport
} from "./static-state-view-renderer.js";
import {
  renderExternalDefinition,
  renderStaticEntityReference,
  renderStaticElementDetailReference,
  renderStaticPreviewIcon
} from "./static-entity-reference-presenter.js";

export { renderPlacementConditions } from "./static-element-spec.js";

export type MarkVSpecDocumentViewport = "mobile" | "tablet" | "desktop" | string;

const desktopViewports = new Set(["desktop", "lg", "large", "wide"]);

export interface RenderStaticDesignDocumentOptions {
  projectScreenIndex?: number;
  partials?: ReadonlyMap<string, MarkVSpecParseResult>;
  messages?: RendererMessages;
  documentResult?: MarkVSpecParseResult;
  titleFallback?: string;
}

export function viewportCanvasWidth(viewport: string): string {
  const normalized = viewport.toLowerCase();
  if (["mobile", "phone", "sm", "small"].includes(normalized) || normalized.includes("mobile") || normalized.includes("phone") || normalized.includes("sp")) {
    return "390px";
  }
  if (["tablet", "md", "medium"].includes(normalized) || normalized.includes("tablet") || normalized.includes("md")) {
    return "768px";
  }
  if (desktopViewports.has(normalized)) {
    return "960px";
  }
  return "760px";
}

export function viewportPrintScale(viewport: string): string {
  const width = Number.parseInt(viewportCanvasWidth(viewport), 10);
  if (!Number.isFinite(width) || width <= 0) {
    return "1";
  }
  return Math.min(1, 1016 / width).toFixed(4).replace(/0+$/u, "").replace(/\.$/u, "");
}

export function viewportPrintStyle(viewport: string | undefined): string {
  return viewport ? `--markvspec-viewport-width:${viewportCanvasWidth(viewport)};--markvspec-print-scale:${viewportPrintScale(viewport)}` : "";
}

export const printWireframeSelector = ".state-screen-section[data-viewport] .wireframe-section .mm-wireframe:not(.mm-wireframe-empty)";

export function baseWireframeViewportCss(options: { spaced?: boolean } = {}): string {
  if (options.spaced) {
    return ".state-screen-section[data-viewport] .wireframe-section .mm-wireframe:not(.mm-wireframe-empty) { max-width: none; min-width: var(--markvspec-viewport-width, 100%); width: var(--markvspec-viewport-width, 100%); }";
  }
  return ".state-screen-section[data-viewport] .wireframe-section .mm-wireframe:not(.mm-wireframe-empty){max-width:none;min-width:var(--markvspec-viewport-width, 100%);width:var(--markvspec-viewport-width, 100%)}";
}

export function wireframePrintSectionCss(options: { spaced?: boolean } = {}): string {
  const selector = ".wireframe-print-section";
  const body = "box-sizing: border-box; max-width: 100%; width: 100%";
  if (options.spaced) {
    return `${selector} { ${body}; }`;
  }
  return `${selector}{${body.replaceAll(": ", ":").replaceAll("; ", ";")}}`;
}

export function printWireframeViewportCss(options: { importantZoom?: boolean; includeMinWidth?: boolean; spaced?: boolean } = {}): string {
  const zoomImportant = options.importantZoom ? " !important" : "";
  const minWidth = options.includeMinWidth ? "min-width: 0 !important; " : "";
  if (options.spaced) {
    return `${printWireframeSelector} { max-width: none !important; ${minWidth}width: var(--markvspec-viewport-width, 100%) !important; zoom: var(--markvspec-print-scale, 1)${zoomImportant}; }`;
  }
  return `${printWireframeSelector}{max-width:none!important;${options.includeMinWidth ? "min-width:0!important;" : ""}width:var(--markvspec-viewport-width, 100%)!important;zoom:var(--markvspec-print-scale, 1)${options.importantZoom ? "!important" : ""}}`;
}

export function standardPrintPolicyCss(options: { spaced?: boolean } = {}): string {
  const rules = [
    // The page margin already supplies the trailing gutter. Screen padding and
    // the final section margin can otherwise fragment onto an empty sheet.
    ["main", "padding-bottom: 0"],
    ["main > :last-child, .document > :last-child", "margin-bottom: 0"],
    [".toc-inline", "break-after: page; break-inside: avoid; page-break-after: always; page-break-inside: avoid"],
    [".history-section", "break-before: page; page-break-before: always"],
    [".wireframe-print-section, .action-detail, .note-block, .process-card", "break-inside: avoid; page-break-inside: avoid"],
    [".doc-section h2, .doc-section h3, .doc-section h4, .doc-section h5, .state-wireframe h3", "break-after: avoid; page-break-after: avoid"],
    [".spec-table tr", "break-inside: avoid; page-break-inside: avoid"],
    // Keep short labels intact. Reserve three full-width characters plus padding
    // for Required, without forcing conditional required values onto one line.
    [".element-detail-group .spec-table th, .element-detail-group .spec-table td", "padding: 3pt; line-height: 1.35"],
    [".element-detail-group .spec-table th", "white-space: nowrap"],
    [".element-detail-group .spec-table th:nth-child(3):nth-last-child(5)", "box-sizing: border-box; min-width: 4em"],
    [".element-detail-group .spec-list", "margin: 0; padding-left: 1.2em"],
    [".element-detail-group td:last-child .spec-section + .spec-section", "margin-top: 2pt"],
    [".element-detail-group td:last-child .spec-list:has(> li:only-child)", "display: inline; padding-left: 0.4em"],
    [".element-detail-group td:last-child .spec-list > li:only-child", "display: inline"]
  ];

  if (options.spaced) {
    return rules.map(([selector, body]) => `${selector} { ${body}; }`).join("\n        ");
  }

  return rules
    .map(([selector, body]) => `${selector}{${body.replaceAll(": ", ":").replaceAll("; ", ";")}}`)
    .join("");
}

export function printSpecTableChipCss(options: { spaced?: boolean } = {}): string {
  const rules = [
    [".spec-table col.spec-table-col-marker-id", "width: 20%"],
    [".spec-table col.spec-table-col-id", "width: 16%"],
    [".spec-table .mm-ref-chip, .spec-table .mm-chip, .spec-table .mm-detail-ref-id, .spec-table .mm-id", "box-sizing: border-box; max-width: 100%; min-width: 0; overflow-wrap: break-word; white-space: normal; word-break: normal"],
    [".spec-table .mm-ref-chip", "align-items: flex-start; flex-wrap: wrap"],
    [".spec-table .mm-ref-chip .mm-id", "flex: 0 0 auto; overflow-wrap: normal; white-space: nowrap; width: auto"],
    [".spec-table td > .mm-ref-chip, .spec-table td > .mm-chip", "display: flex; margin: 0 0 2pt; width: fit-content"]
  ];

  if (options.spaced) {
    return rules.map(([selector, body]) => `${selector} { ${body}; }`).join("\n        ");
  }

  return rules
    .map(([selector, body]) => `${selector}{${body.replaceAll(": ", ":").replaceAll("; ", ";")}}`)
    .join("");
}

export function printScrollbarSuppressCss(options: { spaced?: boolean } = {}): string {
  const selectors = [
    "html",
    "body",
    "main",
    ".content",
    ".preview",
    ".document",
    ".spec-table-wrap",
    ".wireframe-section",
    ".mermaid-render",
    ".mermaid-source",
    ".note-content",
    ".entity-notes pre",
    ".entity-overview pre"
  ];
  const scrollbarSelector = selectors.map((selector) => `${selector}::-webkit-scrollbar`).join(options.spaced ? ",\n        " : ",");
  const overflowBody = options.spaced
    ? "overflow: visible !important; scrollbar-width: none !important; -ms-overflow-style: none !important"
    : "overflow:visible!important;scrollbar-width:none!important;-ms-overflow-style:none!important";
  const scrollbarBody = options.spaced
    ? "display: none !important; height: 0 !important; width: 0 !important"
    : "display:none!important;height:0!important;width:0!important";

  if (options.spaced) {
    return `${selectors.join(",\n        ")} { ${overflowBody}; }\n        ${scrollbarSelector} { ${scrollbarBody}; }`;
  }

  return `${selectors.join(",")}{${overflowBody}}${scrollbarSelector}{${scrollbarBody}}`;
}

export function renderDesignDocumentSections(sections: readonly string[]): string {
  return `<article class="document">
    ${sections.filter((section) => section.trim().length > 0).join("\n    ")}
  </article>`;
}

export function documentSummaryTitle(screen: MarkVSpecParseResult["screen"], fallback: string): string {
  const headingTitle = screen.heading?.replace(/^\s*#\s+\S+\s+/u, "").trim();
  return screen.title || headingTitle || screen.id || fallback;
}

export function renderDocumentSummary(screen: MarkVSpecParseResult["screen"], titleFallback: string, descriptionHtml: string): string {
  const title = documentSummaryTitle(screen, titleFallback);
  // While front matter is invalid, the heading may be the only source of the ID.
  const id = screen.id || screen.heading?.match(/^\s*#\s+(\S+)\s+/u)?.[1];
  return `<div class="screen-overview screen-summary">
      <h1 id="screen" class="screen-title">${text(title)}</h1>
      ${id && id !== title ? `<div class="screen-id">${code(id)}</div>` : ""}
      ${descriptionHtml ? `<div class="screen-description">${descriptionHtml}</div>` : ""}
    </div>`;
}

export const PARTIAL_PREVIEW_MAX_DEPTH = 10;

export function partialStateForTarget(
  target: { stateByScreenState: ReadonlyMap<string, string>; defaultState?: string },
  partial: MarkVSpecParseResult,
  screenState: string | undefined
): string | undefined {
  const mapped = screenState ? target.stateByScreenState.get(screenState) : undefined;
  return resolveDisplayState(partial, mapped, target.defaultState)?.name;
}

function partialRenderer(
  partials: ReadonlyMap<string, MarkVSpecParseResult>,
  messages: RendererMessages,
  composition?: StateScreenReadModel["scenarioComposition"],
  stack: string[] = []
): MarkVSpecRenderOptions["renderPartial"] {
  return (reference, parentState, viewport) => {
    const id = reference.id;
    if (!id || stack.includes(id) || stack.length >= PARTIAL_PREVIEW_MAX_DEPTH) {
      return undefined;
    }
    const partial = partials.get(id);
    if (!partial) {
      return undefined;
    }
    const state = partialStateForTarget({ stateByScreenState: new Map(Object.entries(reference.states)) }, partial, parentState);
    const child = partialScenarioPreview(partial, state, composition?.partialsByPlacement.get(reference), partials, viewport);
    if (!child.valid) return undefined;
    const options: MarkVSpecRenderOptions = {
      ...child.options,
      viewport,
      messages,
      includeStyles: false,
      renderPartial: partialRenderer(partials, messages, child.composition, [...stack, id])
    };
    const html = renderMarkVSpecHtml(partial, {
      ...options,
      renderDisplay: documentDisplayRenderer(partial, child.effects, options)
    });
    return `<div class="mm-partial-preview" data-mm-partial-id="${escapeHtml(id)}">${html}</div>`;
  };
}

interface StaticDocumentSection {
  id: string;
  label: string;
  html: string;
}

export type TableCell = string | undefined | null | {
  html: string | undefined;
  rowspan?: number;
};

const staticStateViewRenderingSupport: StaticStateViewRenderingSupport = {
  code,
  consecutiveRowspans,
  escapeHtml,
  renderMarkdownLines,
  renderStaticEntityNotes,
  renderStaticEntityOverview,
  renderTable,
  renderTableWithCells,
  rowspanPrefixCells,
  viewportPrintStyle
};
const staticEntityReferencePresenterSupport = { escapeHtml };

export function renderStaticDesignDocumentHtml(result: MarkVSpecParseResult, options: RenderStaticDesignDocumentOptions = {}): string {
  const documentResult = options.documentResult ?? result;
  const messages = options.messages ?? messagesForLocale(documentResult.screen.locale);
  const partials = options.partials;
  const supersession = createRequestSupersessionPresenter(
    buildRequestSupersessionTrace(result, { partialPreviews: partials }), documentResult.actions, messages);
  const fieldValidationTrace = buildFieldValidationTrace(documentResult);
  const views = buildViewportStateScreenReadModels(result, result, undefined, {
    label: key => key === "default" ? messages.default : messages.viewport,
    partialPreviews: partials ?? new Map()
  });
  // State views describe the composed screen, but only the owning document
  // supplies detail sections. A template reference can have no local target.
  const viewSupport: StaticStateViewRenderingSupport = {
    ...staticStateViewRenderingSupport,
    renderPartial: partials?.size ? (model) => partialRenderer(partials, messages, model.scenarioComposition) : undefined,
    renderStaticEntityNotes: (view, lines) => renderStaticEntityNotes(view, lines, documentResult),
    renderStaticEntityOverview: (view, lines) => renderStaticEntityOverview(view, lines, documentResult),
    renderMarkdownLines: (lines, view) => renderMarkdownLines(lines, view, documentResult)
  };
  const rowDetails = createRowActionDetailsPresenter(result, views.flatMap(view => view.models), messages, escapeHtml);
  const sections: StaticDocumentSection[] = [
    { id: "screen", label: documentOverviewLabel(documentResult, messages), html: renderDocumentOverviewSection(documentResult, messages, options) },
    { id: "history", label: messages.history, html: renderHistorySection(documentResult, messages) },
    { id: "states", label: messages.states, html: renderStaticStatesSection(documentResult, messages) },
    { id: "state-flow", label: messages.stateFlow, html: renderStaticStateFlowSection(documentResult, messages) },
    { id: "state-transition-table", label: messages.actionTransitions, html: renderStaticActionTransitionsSection(documentResult, messages) },
    { id: "entries", label: "Entry Points", html: renderEntryPoints(documentResult, messages) },
    { id: "initial-links", label: "After initial display", html: renderInitialLinks(documentResult, messages) },
    { id: "transfers", label: "Transfers", html: renderTransfers(documentResult, messages) },
    { id: "sending", label: "Request parameters", html: renderSending(documentResult, messages) },
    { id: "display-references", label: "Display references", html: renderReferences(documentResult, messages) },
    { id: "screen-data", label: "Screen Data", html: renderScreenDataSection(documentResult, messages) },
    { id: "view-contexts", label: messages.viewContexts, html: renderStaticViewContextsSection(documentResult, messages) },
    { id: "view-context-samples", label: messages.viewContextSamples, html: renderStaticViewContextSamplesSection(documentResult, messages) },
    { id: "state-views", label: messages.stateViews, html: renderStaticStateViewsSection(result, messages, viewSupport, views) },
    { id: "action-details", label: messages.actionDetails, html: renderStaticActionDetailsSection(documentResult, messages, supersession, fieldValidationTrace, rowDetails) },
    { id: "form-groups", label: messages.formGroups, html: renderStaticFormGroupsSection(documentResult, messages) },
    { id: "validations", label: messages.validation, html: renderStaticValidationsSection(documentResult, messages, fieldValidationTrace) },
    { id: "business-rules", label: messages.businessRules, html: renderStaticBusinessRulesSection(documentResult, messages) },
    { id: "error-codes", label: messages.errorCodes, html: renderStaticErrorCodesSection(documentResult, messages) },
    { id: "notes", label: messages.notes, html: renderStaticNotesSection(documentResult, messages) },
  ];
  const screenSections = sections.slice(0, 2);
  const detailSections = sections.slice(2);

  const html = renderDesignDocumentSections([
    ...screenSections.map((section) => section.html),
    renderStaticTableOfContents(sections, messages),
    ...detailSections.map((section) => section.html)
  ]);
  if (options.projectScreenIndex === undefined) return html;
  // Scope generated targets and their local references together, including reference chips.
  const ids = new Set(Array.from(html.matchAll(/ id="([^"]+)"/gu), match => match[1]));
  return html.replace(/ (id="|href="#)([^"]+)"/gu, (token, attribute: string, id: string) =>
    ids.has(id) ? ` ${attribute}screen-${Number(options.projectScreenIndex)}-${id}"` : token);
}

function documentOverviewLabel(result: MarkVSpecParseResult, messages: RendererMessages): string {
  const type = result.screen.type;
  return type === "template" ? messages.template : type === "partial" ? messages.partial : messages.screen;
}

function renderStaticTableOfContents(sections: readonly StaticDocumentSection[], messages: RendererMessages): string {
  const items = sections
    .filter((section) => section.html.trim().length > 0)
    .map((section) => `<li><a href="#${escapeHtml(section.id)}">${escapeHtml(section.label)}</a></li>`);
  if (items.length === 0) {
    return "";
  }
  return `<nav class="toc-inline" aria-label="${escapeHtml(messages.contents)}">
      <div class="toc-title">${escapeHtml(messages.contents)}</div>
      <ol class="toc-list">${items.join("")}</ol>
    </nav>`;
}

function renderDocumentOverviewSection(
  result: MarkVSpecParseResult,
  messages: RendererMessages,
  options: RenderStaticDesignDocumentOptions
): string {
  const screen = result.screen;
  const heading = documentOverviewLabel(result, messages);
  const projectChapter = options.projectScreenIndex !== undefined;
  const latestHistory = latestHistoryBasicInfo(result.historyEntries);
  const facts = [
    ...(projectChapter ? [[messages.id, screen.id ?? ""]] : []),
    [messages.route, screen.route ?? ""],
    [messages.version, latestHistory?.version ?? ""],
    [messages.date, latestHistory?.date ?? ""],
    [messages.author, latestHistory?.author ?? ""]
  ].filter(([, value]) => value.trim().length > 0);
  if (projectChapter && !screen.description && facts.length === 0) {
    return "";
  }

  const description = screen.description
    ? renderMarkdownLines(screen.description.split(/\r?\n/u), result)
    : "";
  const table = facts.length > 0
    ? renderTable([messages.field, messages.value], facts.map(([key, value]) => [escapeHtml(key), escapeHtml(value)]))
    : "";
  if (projectChapter) {
    const overview = description ? `<div class="screen-description">${description}</div>` : "";
    return `<section class="doc-section screen-spec-section"><h2 id="screen">${escapeHtml(heading)}</h2>${overview}${table}</section>`;
  }
  const summary = renderDocumentSummary(screen, options.titleFallback ?? heading, description);
  const basicInfo = table ? `<section class="screen-meta-block"><h3>${escapeHtml(messages.basicInfo)}</h3>${table}</section>` : "";
  return `<section class="doc-section screen-spec-section">${summary}${basicInfo}</section>`;
}

function renderStaticEntityOverview(result: MarkVSpecParseResult, lines: readonly string[], owner = result): string {
  return lines.length > 0 ? `<div class="entity-overview">${renderMarkdownLines([...lines], result, owner)}</div>` : "";
}

function renderStaticEntityNotes(result: MarkVSpecParseResult, lines: readonly string[], owner = result): string {
  return lines.length > 0 ? `<div class="entity-notes">${renderMarkdownLines([...lines], result, owner)}</div>` : "";
}

function renderSectionProse(result: MarkVSpecParseResult, kind: string): { overview: string; notes: string } {
  const sectionProse = result.sectionProse.filter((candidate) => candidate.kind === kind);
  return {
    overview: renderStaticEntityOverview(result, sectionProse.flatMap((candidate) => candidate.overview)),
    notes: renderStaticEntityNotes(result, sectionProse.flatMap((candidate) => candidate.notes))
  };
}

function renderStaticStatesSection(result: MarkVSpecParseResult, messages: RendererMessages): string {
  const prose = renderSectionProse(result, "States");
  if (result.states.length === 0 && !prose.overview && !prose.notes) {
    return "";
  }
  const table = result.states.length > 0
    ? renderTable(
      [messages.state, messages.initial, messages.description],
      result.states.map((state) => [
        renderStaticStateLabel(state.name),
        state.initial ? escapeHtml(messages.requiredYes) : "-",
        escapeHtml(state.message ?? "")
      ]),
      messages.none
    )
    : `<p class="spec-empty">${escapeHtml(messages.none)}</p>`;
  return `<section class="doc-section states-section"><h2 id="states">${escapeHtml(messages.states)}</h2>${prose.overview}${table}${prose.notes}</section>`;
}

function renderStaticFormGroupsSection(result: MarkVSpecParseResult, messages: RendererMessages): string {
  const prose = renderSectionProse(result, "FormGroups");
  if (result.formGroups.length === 0 && !prose.overview && !prose.notes) {
    return "";
  }
  const showOverview = result.formGroups.some((group) => (group.overview?.length ?? 0) > 0);
  const showNotes = result.formGroups.some((group) => (group.notes?.length ?? 0) > 0);
  const table = result.formGroups.length > 0
    ? renderTable(
      [
        `${messages.marker}/${messages.id}`,
        ...(showOverview ? [messages.overview] : []),
        messages.fields,
        messages.submit,
        messages.properties,
        ...(showNotes ? [messages.notes] : [])
      ],
      result.formGroups.map((group) => [
        renderStaticEntityReferenceById(result, group.id),
        ...(showOverview ? [renderStaticEntityOverview(result, group.overview ?? [])] : []),
        renderStaticDetailReferenceList(result, group.fields.map((field) => field.elementId)),
        group.submit ? renderStaticEntityReferenceById(result, group.submit.actionId) : "",
        renderStaticFormProperties(result, group),
        ...(showNotes ? [renderStaticEntityNotes(result, group.notes ?? [])] : [])
      ]),
      messages.none
    )
    : `<p class="spec-empty">${escapeHtml(messages.none)}</p>`;
  return `<section class="doc-section form-groups-section"><h2 id="form-groups">${escapeHtml(messages.formGroups)}</h2>${prose.overview}${table}${prose.notes}</section>`;
}

function renderStaticFormProperties(result: MarkVSpecParseResult, group: MarkVSpecParseResult["formGroups"][number]): string {
  // The parser also retains the top-level bullets behind the structured fields.
  const properties = { ...group.properties };
  if (group.fields.length && ![properties.fields].flat().some(Boolean)) delete properties.fields;
  return renderStaticPropertiesAndBullets(result, properties, group.bullets.filter(bullet => {
    const key = bullet.text.split(":", 1)[0].trim();
    return !Object.hasOwn(group.properties, key);
  }));
}

type Validation = MarkVSpecParseResult["validations"][number];

// The parser accumulates both top-level and constraint messages in one property.
// A new top-level bullet ends the previous constraint, even after the last rule.
export function mixedValidationDetails(validation: Validation, includeRulesOnly = false): { commonMessages: string[]; ruleMessages: Map<Validation["rules"][number], string[]> } | undefined {
  const { properties, rules, bullets } = validation;
  if (!rules.length || (!includeRulesOnly && ![properties.check].flat().some(Boolean))) return undefined;

  const commonMessages: string[] = [];
  const ruleMessages = new Map<Validation["rules"][number], string[]>();
  const messages = [properties.message ?? []].flat();
  messages.forEach((message, index) => {
    if (!message) return;
    const line = validation.propertyLocations.message?.[index]?.line;
    const owner = line && [...rules].reverse().find(rule => rule.location.line < line);
    if (owner && !bullets.some(b => b.location.line > owner.location.line && b.location.line <= line)) {
      ruleMessages.set(owner, [...(ruleMessages.get(owner) ?? []), message]);
    } else {
      commonMessages.push(message);
    }
  });
  return { commonMessages, ruleMessages };
}

function renderStaticValidationsSection(result: MarkVSpecParseResult, messages: RendererMessages, trace: FieldValidationTrace): string {
  const prose = (["Validations", "FieldValidations", "CrossFieldValidations"] as const)
    .map(kind => renderSectionProse(result, kind));
  const overview = prose.map(section => section.overview).join("");
  const notes = prose.map(section => section.notes).join("");
  if (result.validations.length === 0 && !overview && !notes) {
    return "";
  }
  const showOverview = result.validations.some((validation) => (validation.overview?.length ?? 0) > 0);
  const showNotes = result.validations.some((validation) => (validation.notes?.length ?? 0) > 0);
  const table = result.validations.length > 0
    ? renderTable(
      [
        `${messages.marker}/${messages.id}`,
        ...(showOverview ? [messages.overview] : []),
        messages.rules,
        messages.properties,
        ...(showNotes ? [messages.notes] : [])
      ],
      result.validations.map((validation) => [
        trace.byValidation.has(validation)
          ? `<span class="validation-definition" id="${escapeHtml(validationDefinitionAnchor(result, validation))}">${renderStaticEntityReferenceById(result, validation.id)}</span>`
          : renderStaticEntityReferenceById(result, validation.id),
        ...(showOverview ? [renderStaticEntityOverview(result, validation.overview ?? [])] : []),
        ...renderStaticValidationCells(result, validation, messages, trace),
        ...(showNotes ? [renderStaticEntityNotes(result, validation.notes ?? [])] : [])
      ]),
      messages.none
    )
    : `<p class="spec-empty">${escapeHtml(messages.none)}</p>`;
  return `<section class="doc-section validation-section"><h2 id="validations">${escapeHtml(messages.validation)}</h2>${overview}${table}${notes}</section>`;
}

function renderStaticBusinessRulesSection(result: MarkVSpecParseResult, messages: RendererMessages): string {
  const prose = renderSectionProse(result, "BusinessRules");
  if (result.rules.length === 0 && !prose.overview && !prose.notes) {
    return "";
  }
  const showOverview = result.rules.some((rule) => (rule.overview?.length ?? 0) > 0);
  const showNotes = result.rules.some((rule) => (rule.notes?.length ?? 0) > 0);
  const table = result.rules.length > 0
    ? renderTable(
      [
        `${messages.marker}/${messages.id}`,
        ...(showOverview ? [messages.overview] : []),
        messages.rules,
        messages.properties,
        ...(showNotes ? [messages.notes] : [])
      ],
      result.rules.map((rule) => [
        `<span id="${escapeHtml(ruleTraceAnchor(rule))}">${renderStaticEntityReferenceById(result, rule.id)}</span>`,
        ...(showOverview ? [renderStaticEntityOverview(result, rule.overview ?? [])] : []),
        renderStaticRuleBody(result, rule),
        renderStaticProperties(Object.fromEntries(Object.entries(rule.properties).filter(([key, value]) =>
          !rule.bodyLines?.includes("- " + key + ": " + value)
        ))),
        ...(showNotes ? [renderStaticEntityNotes(result, rule.notes ?? [])] : [])
      ]),
      messages.none
    )
    : `<p class="spec-empty">${escapeHtml(messages.none)}</p>`;
  return `<section class="doc-section business-rules-section"><h2 id="business-rules">${escapeHtml(messages.businessRules)}</h2>${prose.overview}${table}${renderRuleResults(result, key => messages[key])}${renderDocumentBusinessRuleTraces(result, key => messages[key])}${prose.notes}</section>`;
}

export function renderRuleResults(result: MarkVSpecParseResult, label: (key: keyof RendererMessages) => string): string {
  const engine = decisions(result);
  const rows = result.rules.flatMap(rule => (rule.results ?? []).map(entry => {
    const uses = result.ruleReferences?.filter(ref => ref.documentId === rule.documentId && ref.definitionLine === entry.line && ref.name === entry.name) ?? [];
    const decision = engine.resolve(entry.name);
    const origin = (rule.documentId ?? "") + ":" + entry.line;
    return [
      renderStaticCode("${rule." + entry.name + "}"),
      escapeHtml(entry.values ? "enum(" + entry.values.join(", ") + ")" : entry.type),
      [entry.from, ...(rule.inputs ?? []).map(input => input.name + " ← " + input.path),
        ...(entry.mapping ?? []).map(row => JSON.stringify(row.key) + " → " + row.value)].map(escapeHtml).join("<br>"),
      renderStaticEntityReferenceById(result, rule.id),
      escapeHtml(origin + (uses.length ? " → " + uses.map(ref => ref.line).join(", ") : "")),
      decision.status === "known" ? escapeHtml(String(decision.value))
        : escapeHtml(label("conditionNotEvaluated") + " " + decision.reason)
    ];
  }));
  if (!rows.length) return "";
  return "<h3>Results</h3>" + renderTable(
    [label("name"), label("type"), label("input"), label("businessRule"), label("line"), label("status")], rows
  );
}

function renderStaticErrorCodesSection(result: MarkVSpecParseResult, messages: RendererMessages): string {
  const prose = renderSectionProse(result, "ErrorCodes");
  if (result.errorCodes.length === 0 && !prose.overview && !prose.notes) {
    return "";
  }
  const showOverview = result.errorCodes.some((errorCode) => (errorCode.overview?.length ?? 0) > 0);
  const showNotes = result.errorCodes.some((errorCode) => (errorCode.notes?.length ?? 0) > 0);
  const table = result.errorCodes.length > 0
    ? renderTable(
      [
        `${messages.marker}/${messages.id}`,
        ...(showOverview ? [messages.overview] : []),
        messages.properties,
        ...(showNotes ? [messages.notes] : [])
      ],
      result.errorCodes.map((errorCode) => [
        renderStaticEntityReferenceById(result, errorCode.id),
        ...(showOverview ? [renderStaticEntityOverview(result, errorCode.overview ?? [])] : []),
        renderStaticPropertiesAndBullets(result, errorCode.properties, errorCode.bullets),
        ...(showNotes ? [renderStaticEntityNotes(result, errorCode.notes ?? [])] : [])
      ]),
      messages.none
    )
    : `<p class="spec-empty">${escapeHtml(messages.none)}</p>`;
  return `<section class="doc-section error-codes-section"><h2 id="error-codes">${escapeHtml(messages.errorCodes)}</h2>${prose.overview}${table}${prose.notes}</section>`;
}

function renderStaticNotesSection(result: MarkVSpecParseResult, messages: RendererMessages): string {
  if (result.notes.length === 0) {
    return "";
  }
  return `<section class="doc-section notes-section"><h2 id="notes">${escapeHtml(messages.notes)}</h2>${result.notes.map((note) => `<section class="note-block"><h3>${escapeHtml(note.title)}</h3>${renderStaticEntityNotes(result, note.lines)}</section>`).join("")}</section>`;
}

function renderStaticReferenceList(result: MarkVSpecParseResult, ids: string[]): string {
  return ids.length > 0 ? `<ul class="spec-list">${ids.map((id) => `<li>${renderStaticEntityReferenceById(result, id)}</li>`).join("")}</ul>` : "";
}

function renderStaticDetailReferenceList(result: MarkVSpecParseResult, ids: string[]): string {
  return ids.length > 0 ? `<ul class="spec-list">${ids.map((id) => `<li>${renderStaticDetailReferenceById(result, id)}</li>`).join("")}</ul>` : "";
}

function renderStaticEntityReferenceById(result: MarkVSpecParseResult, id: string): string {
  const reference = resolveMarkVSpecEntityReference(result, id);
  return reference ? renderStaticEntityReference(reference, staticEntityReferencePresenterSupport) : code(id);
}

function renderStaticDetailReferenceById(result: MarkVSpecParseResult, id: string): string {
  const reference = resolveMarkVSpecEntityReference(result, id);
  return reference?.kind === "element" ? renderStaticElementDetailReference(reference, staticEntityReferencePresenterSupport) : renderStaticEntityReferenceById(result, id);
}

function renderStaticProperties(properties: Record<string, string | string[] | true>): string {
  const entries = Object.entries(properties).filter(([, value]) => value !== undefined);
  if (entries.length === 0) {
    return "";
  }
  return `<ul class="spec-list">${entries.map(([key, value]) => `<li>${code(key)}${value === true ? "" : `: ${escapeHtml(Array.isArray(value) ? value.join(", ") : value)}`}</li>`).join("")}</ul>`;
}

function renderStaticPropertiesAndBullets(
  result: MarkVSpecParseResult,
  properties: Record<string, string | string[] | true>,
  bullets: readonly { text: string }[]
): string {
  const items = [
    ...Object.entries(properties)
      .filter(([, value]) => value !== undefined)
      .map(([key, value]) => `${code(key)}${value === true ? "" : `: ${escapeHtml(Array.isArray(value) ? value.join(", ") : value)}`}`),
    ...bullets.map((bullet) => renderInlineMarkdown(bullet.text, result))
  ];
  return items.length > 0 ? `<ul class="spec-list">${items.map((item) => `<li>${item}</li>`).join("")}</ul>` : "";
}

function renderStaticValidationCells(
  result: MarkVSpecParseResult,
  validation: Validation,
  messages: RendererMessages,
  trace: FieldValidationTrace
): string[] {
  const label = (key: keyof RendererMessages) => messages[key];
  const references = renderFieldValidationReferences(trace.byValidation.get(validation), label, ({ action, step, reference }, name) =>
    validationAnchorLink(validationCandidateAnchor(result, action, step, reference.line), name));
  const mixed = mixedValidationDetails(validation);
  const properties = { ...validation.properties };
  delete properties.run;
  if (mixed) {
    if (mixed.commonMessages.length) properties.message = mixed.commonMessages;
    else delete properties.message;
  }
  for (const key of ["constraints", "rules", "inputs"]) {
    if (![properties[key]].flat().some(Boolean)) delete properties[key];
  }
  // All recognized validation bullets are already represented in properties.
  return [
    validationRunBadge(validation, label) + renderStaticValidationRules(result, validation.rules, mixed?.ruleMessages),
    renderStaticPropertiesAndBullets(result, properties, []) + references
  ];
}

function renderStaticValidationRules(
  result: MarkVSpecParseResult,
  rules: Validation["rules"],
  ruleMessages?: Map<Validation["rules"][number], string[]>
): string {
  if (rules.length === 0) {
    return "";
  }
  return `<ul class="spec-list">${rules.map((rule) => {
    const targets = rule.targets.map(target => renderStaticEntityReferenceById(result, target));
    const messages = ruleMessages?.get(rule)?.map(message => `message: ${escapeHtml(message)}`) ?? [];
    const details = [...targets, ...messages];
    return `<li>${code(rule.name)}${details.length ? `: ${details.join(", ")}` : ""}</li>`;
  }).join("")}</ul>`;
}

function renderStaticRuleBody(result: MarkVSpecParseResult, rule: MarkVSpecParseResult["rules"][number]): string {
  const lines = [
    ...(rule.bodyLines ?? []),
    ...rule.bullets.map((bullet) => `- ${bullet.text}`).filter(line => !rule.bodyLines?.includes(line))
  ];
  return renderMarkdownLines(lines, result);
}

export function renderScreenDataSection(result: MarkVSpecParseResult, messages: RendererMessages): string {
  if (!result.screenData?.length) return "";
  const rows = result.screenData.flatMap(data => [data, ...data.fields].map(field => {
    const path = field === data ? data.name : data.name + "." + field.name;
    const uses = result.dataReferences?.filter(ref => ref.documentId === data.documentId && ref.path === path) ?? [];
    return [
      renderStaticCode("${model." + path + "}"),
      escapeHtml(field.type + ("nullable" in field && field.nullable ? "?" : "") +
        ("requiredWhen" in field && field.requiredWhen ? " required when " + field.requiredWhen : "")),
      escapeHtml(data.source),
      escapeHtml(data.scope),
      escapeHtml(data.documentId + ":" + field.line + (uses.length ? " → " + uses.map(ref => ref.line).join(", ") : "")),
      escapeHtml(messages.conditionNotEvaluated)
    ];
  }));
  const table = renderTable([messages.name, messages.type, messages.valueModel, messages.scope, messages.line, messages.status], rows);
  return '<section class="doc-section screen-data-section"><h2 id="screen-data">Screen Data</h2>' + table + '</section>';
}

function renderStaticViewContextsSection(result: MarkVSpecParseResult, messages: RendererMessages): string {
  const sectionProse = result.sectionProse.filter((candidate) => candidate.kind === "ViewContext");
  if (result.viewContexts.length === 0 && sectionProse.length === 0) {
    return "";
  }
  const showOverview = result.viewContexts.some((context) => (context.overview?.length ?? 0) > 0);
  const showNotes = result.viewContexts.some((context) => (context.notes?.length ?? 0) > 0);
  const table = result.viewContexts.length > 0
    ? renderTable(
      [
        messages.name,
        ...(showOverview ? [messages.overview] : []),
        messages.type,
        messages.value,
        messages.defaultValue,
        messages.properties,
        ...(showNotes ? [messages.notes] : [])
      ],
      result.viewContexts.map((context) => [
        renderStaticCode(context.name),
        ...(showOverview ? [renderStaticEntityOverview(result, context.overview ?? [])] : []),
        context.type ? renderStaticCode(context.type) : "",
        renderStaticViewContextValues(context.values, messages.default),
        context.defaultValue ? renderStaticCode(context.defaultValue) : "",
        renderStaticViewContextProperties(context.properties),
        ...(showNotes ? [renderStaticEntityNotes(result, context.notes ?? [])] : [])
      ]),
      messages.none
    )
    : `<p class="spec-empty">${escapeHtml(messages.none)}</p>`;
  return `<section class="doc-section view-context-section">
  <h2 id="view-contexts">${escapeHtml(messages.viewContexts)}</h2>
  ${renderStaticEntityOverview(result, sectionProse.flatMap((candidate) => candidate.overview))}
  ${table}
  ${renderStaticEntityNotes(result, sectionProse.flatMap((candidate) => candidate.notes))}
</section>`;
}

function renderStaticViewContextSamplesSection(result: MarkVSpecParseResult, messages: RendererMessages): string {
  const sectionProse = result.sectionProse.filter((candidate) => candidate.kind === "ViewContextSamples");
  if (result.viewContextSamples.length === 0 && sectionProse.length === 0) {
    return "";
  }
  const showOverview = result.viewContextSamples.some((sample) => (sample.overview?.length ?? 0) > 0);
  const showNotes = result.viewContextSamples.some((sample) => (sample.notes?.length ?? 0) > 0);
  const table = result.viewContextSamples.length > 0
    ? renderTable(
      [
        messages.sample,
        ...(showOverview ? [messages.overview] : []),
        messages.value,
        ...(showNotes ? [messages.notes] : [])
      ],
      result.viewContextSamples.map((sample) => [
        renderStaticCode(sample.name),
        ...(showOverview ? [renderStaticEntityOverview(result, sample.overview ?? [])] : []),
        renderStaticViewContextSampleValues(sample.values),
        ...(showNotes ? [renderStaticEntityNotes(result, sample.notes ?? [])] : [])
      ]),
      messages.none
    )
    : `<p class="spec-empty">${escapeHtml(messages.none)}</p>`;
  return `<section class="doc-section view-context-samples-section">
  <h2 id="view-context-samples">${escapeHtml(messages.viewContextSamples)}</h2>
  ${renderStaticEntityOverview(result, sectionProse.flatMap((candidate) => candidate.overview))}
  ${table}
  ${renderStaticEntityNotes(result, sectionProse.flatMap((candidate) => candidate.notes))}
</section>`;
}

function renderStaticViewContextValues(values: MarkVSpecParseResult["viewContexts"][number]["values"], defaultLabel: string): string {
  if (values.length === 0) {
    return "";
  }
  return `<ul class="spec-list">${values.map((value) => `<li>${renderStaticCode(value.value)}${value.isDefault ? ` <span class="state-badge">${escapeHtml(defaultLabel)}</span>` : ""}</li>`).join("")}</ul>`;
}

function renderStaticViewContextProperties(properties: Record<string, string | true>): string {
  const entries = Object.entries(properties).filter(([key]) => key !== "type");
  if (entries.length === 0) {
    return "";
  }
  return `<ul class="spec-list">${entries.map(([key, value]) => `<li>${renderStaticCode(key)}${value === true ? "" : `: ${escapeHtml(value)}`}</li>`).join("")}</ul>`;
}

function renderStaticViewContextSampleValues(values: Record<string, string>): string {
  const entries = Object.entries(values);
  if (entries.length === 0) {
    return "";
  }
  return `<ul class="spec-list">${entries.map(([name, value]) => `<li>${renderStaticCode(`\${view.${name}}`)}: ${escapeHtml(value)}</li>`).join("")}</ul>`;
}

function renderStaticCode(value: string): string {
  return `<code>${escapeHtml(value)}</code>`;
}

function renderStaticStateFlowSection(result: MarkVSpecParseResult, messages: RendererMessages): string {
  const diagram = renderMermaidStateDiagram(result, messages);
  if (!diagram) {
    return "";
  }
  return `<section class="doc-section state-flow-section"><h2 id="state-flow">${escapeHtml(messages.stateFlow)}</h2>${renderStaticStateMessagesBox(result, messages)}<pre class="mermaid-source" data-mermaid-source><code class="language-mermaid">${escapeHtml(diagram)}</code></pre></section>`;
}

function renderStaticActionTransitionsSection(result: MarkVSpecParseResult, messages: RendererMessages): string {
  const table = renderTransitionDetails(result, messages);
  return table ? `<section class="doc-section" id="state-transition-table"><h2>${escapeHtml(messages.actionTransitions)}</h2>${renderStaticStateMessagesBox(result, messages)}${table}</section>` : "";
}

export function renderTransitionDetails(result: MarkVSpecParseResult, messages: RendererMessages): string {
  const rows = [
    ...result.actions.flatMap((action) => action.transitions
    .filter((transition) => !isStaticTerminalTransitionTarget(transition.to))
    .map((transition) => [
      renderStaticStateLabel(transition.from),
      renderStaticStateLabel(transition.to),
      transition.result ? renderStaticResultLabel(transition.result) : "",
      renderStaticActionTransitionSource(result, messages, action, transition)
    ]))
  ];
  if (rows.length === 0) {
    return "";
  }
  return renderTable([messages.from, messages.to, messages.case, messages.triggeredBy], rows);
}

function renderStaticStateMessagesBox(result: MarkVSpecParseResult, messages: RendererMessages): string {
  const rows = result.states
    .filter((state) => state.message)
    .map((state) => [renderStaticStateLabel(state.name), escapeHtml(state.message ?? "")]);
  if (rows.length === 0) {
    return "";
  }
  return `<section class="state-messages-section"><h3>${escapeHtml(messages.state)} ${escapeHtml(messages.message)}</h3>${renderTable([messages.state, messages.message], rows)}</section>`;
}

function renderStaticActionDetailsSection(
  result: MarkVSpecParseResult,
  messages: RendererMessages,
  supersession: RequestSupersessionPresenter,
  fieldValidationTrace: FieldValidationTrace,
  rowDetails: RowActionDetailsPresenter
): string {
  const prose = renderSectionProse(result, "Actions");
  if (result.actions.length === 0 && !prose.overview && !prose.notes) {
    return "";
  }
  const cards = result.actions.map((action) => renderStaticActionDetail(result, messages, action, supersession, fieldValidationTrace, rowDetails)).join("");
  return `<section class="doc-section"><h2 id="action-details">${escapeHtml(messages.actionDetails)}</h2>${prose.overview}<div class="action-detail-list">${cards}</div>${prose.notes}</section>`;
}

function renderStaticActionDetail(
  result: MarkVSpecParseResult,
  messages: RendererMessages,
  action: MarkVSpecParseResult["actions"][number],
  supersession: RequestSupersessionPresenter,
  fieldValidationTrace: FieldValidationTrace,
  rowDetails: RowActionDetailsPresenter
): string {
  const rows = [
    [messages.overview, renderStaticEntityOverview(result, action.overview ?? [])],
    ...actionOriginRows(result, action).map(([key, value]) => [messages[key], escapeHtml(value)]),
    [messages.actionStartState, action.fromStates.map(renderStaticStateLabel).join(", ")],
    [messages.process, renderStaticProcessSteps(result, messages, action, supersession, fieldValidationTrace, rowDetails)],
    [messages.notes, renderStaticEntityNotes(result, action.notes ?? [])]
  ].filter(([, value]) => value);
  return `<article class="action-detail"><h3 id="action-detail-${escapeHtml(encodeURIComponent(action.id))}">${escapeHtml(action.id)} ${escapeHtml(action.name)}</h3><dl>${rows.map(([key, value]) => `<dt>${escapeHtml(key)}</dt><dd>${value}</dd>`).join("")}</dl></article>`;
}

function renderStaticProcessSteps(
  result: MarkVSpecParseResult,
  messages: RendererMessages,
  action: MarkVSpecParseResult["actions"][number],
  supersession: RequestSupersessionPresenter,
  fieldValidationTrace: FieldValidationTrace,
  rowDetails: RowActionDetailsPresenter
): string {
  const steps = action.processSteps;
  if (steps.length === 0) {
    return "";
  }

  const renderedParallelGroups = new Set<string>();
  const items = steps.map((step) => {
    if (!step.parallelGroup) {
      return renderStaticProcessStepCard(result, messages, action, step, supersession, fieldValidationTrace, rowDetails);
    }
    if (renderedParallelGroups.has(step.parallelGroup)) {
      return "";
    }
    renderedParallelGroups.add(step.parallelGroup);
    const groupSteps = steps.filter((candidate) => candidate.parallelGroup === step.parallelGroup);
    return `<div class="process-card process-parallel-group-card" role="listitem" data-process-group="${escapeHtml(step.parallelGroup)}">
      <div class="process-card-header"><span class="process-card-title-group">${renderStaticPreviewIcon("split")}<span class="process-card-title">${escapeHtml(messages.processParallelGroup)}: ${escapeHtml(step.parallelGroup)}</span></span></div>
      <div class="process-parallel-children">${groupSteps.map((groupStep) => renderStaticProcessStepCard(result, messages, action, groupStep, supersession, fieldValidationTrace, rowDetails, "child")).join("")}</div>
    </div>`;
  }).filter(Boolean);

  return `<div class="process-flow" role="list">${items.join("")}</div>`;
}

function renderStaticProcessStepCard(
  result: MarkVSpecParseResult,
  messages: RendererMessages,
  action: MarkVSpecParseResult["actions"][number],
  step: MarkVSpecParseResult["actions"][number]["processSteps"][number],
  supersession: RequestSupersessionPresenter,
  fieldValidationTrace: FieldValidationTrace,
  rowDetails: RowActionDetailsPresenter,
  variant: "root" | "child" = "root"
): string {
  const classes = [
    "process-card",
    "process-step-card",
    variant === "child" ? "process-step-card-child" : "",
    step.resolveGroup ? "process-resolve-card" : ""
  ].filter(Boolean).join(" ");
  const resolveGroup = step.resolveGroup ? `<span class="process-card-meta">${escapeHtml(messages.processGroup)} ${escapeHtml(step.resolveGroup)}</span>` : "";
  const group = caseGroup(result, step, messages, escapeHtml, "static");
  const detailList = renderStaticProcessStepDetailList(result, messages, group.detailStep);
  const overview = renderStaticEntityOverview(result, step.overview ?? []);
  const notes = renderStaticEntityNotes(result, step.notes ?? []);
  return `<div class="${classes}" role="${variant === "root" ? "listitem" : "group"}"${step.resolveGroup ? ` data-resolve-group="${escapeHtml(step.resolveGroup)}"` : ""}>
    <div class="process-card-header"${group.anchor}${supersession.headingAttributes(action, step)}><span class="process-card-title-group">${renderStaticProcessStepIcon(step)}<span class="process-card-title">${renderStaticProcessStepLabel(step)}</span></span>${resolveGroup}</div>
    ${overview}
    ${renderRowStepDetails(rowDetails, step, messages, escapeHtml)}${detailList}
    ${renderFieldValidationSequences(fieldValidationTrace.byStep.get(step), key => messages[key], {
      validationLink: (validation, name) => validationAnchorLink(validationDefinitionAnchor(result, validation), name),
      candidateId: line => validationCandidateAnchor(result, action, step, line)
    })}
    ${supersession.render(step)}
    ${renderDirectProcessChecks(result, group, messages, escapeHtml)}
    ${renderProcessCases(result, step, messages, {
      group,
      text: escapeHtml,
      result: renderStaticResultLabel,
      reference: id => /^(?:R|V|ERR)-/.test(id) ? staticCaseReference(result, id) : escapeHtml(id),
      displayTarget: escapeHtml,
      message: value => staticDisplayMessage(result, value),
      param: escapeHtml,
      rowMatch: rowDetails.match,
      state: renderStaticStateLabel,
      navigate: escapeHtml
    })}
    ${notes}
  </div>`;
}

function renderStaticProcessStepLabel(step: MarkVSpecParseResult["actions"][number]["processSteps"][number]): string {
  return step.marker ? `${renderStaticResultLabel(step.marker)} ${escapeHtml(step.name)}` : escapeHtml(step.name);
}

function renderStaticProcessStepDetailList(
  result: MarkVSpecParseResult,
  messages: RendererMessages,
  step: MarkVSpecParseResult["actions"][number]["processSteps"][number]
): string {
  const params = processParameters(step, messages, escapeHtml, escapeHtml);
  const items = [
    ...step.when.map(value => `${escapeHtml(messages.processWhen)} ${escapeHtml(value)}`),
    ...step.skipWhen.map(value => `${escapeHtml(messages.processSkipWhen)} ${escapeHtml(value)}`),
    renderStaticProcessDataDetails(result, messages.processReceive, step.receives),
    ...renderStaticProcessStepDetails(messages, params.step),
    params.table,
    ...step.results.map(detail => detail.key === "result" ? `<span class="process-result">${escapeHtml(messages.result)}: ${escapeHtml(detail.value)}</span>` : renderStaticProcessStepDetail(detail)),
    step.to ? `${escapeHtml(messages.processEffect)} ${renderStaticTransitionEffect(step.to)}` : "",
    step.display ? `${escapeHtml(messages.processDisplay)} ${renderStaticDisplayEffect(result, messages, step.display)}` : "",
    ...staticUpdateDetails(messages, step)
  ].filter(Boolean);
  return items.length > 0 ? `<ul class="spec-list spec-effect-list">${items.map((item) => `<li>${item}</li>`).join("")}</ul>` : "";
}

function renderStaticProcessDataDetails(
  result: MarkVSpecParseResult,
  labelText: string,
  details: MarkVSpecParseResult["actions"][number]["processSteps"][number]["details"]
): string {
  if (details.length === 0) {
    return "";
  }
  const items = details.map(detail => {
    const source = detail.key === "response" && result.actions.find(action =>
      action.processSteps.some(step => step.marker && detail.value === action.id + "." + step.marker + ".response"));
    if (!source) return `<li>${renderStaticProcessStepDetail(detail)}</li>`;
    const href = "#action-detail-" + escapeHtml(encodeURIComponent(source.id));
    return `<li>response: <a href="${href}">${escapeHtml(detail.value)}</a> <span class="process-source-name">${escapeHtml(source.name)}</span></li>`;
  });
  return `${escapeHtml(labelText)}<ul class="spec-list spec-nested-list">${items.join("")}</ul>`;
}

function renderStaticProcessStepDetails(
  messages: RendererMessages,
  step: MarkVSpecParseResult["actions"][number]["processSteps"][number]
): string[] {
  const call = step.details.find((detail) => detail.key === "call" || staticProcessDetailRoot(detail.key) === "server");
  if (call) {
    const parameters = step.details.filter((detail) => detail !== call);
    const nestedParams = parameters.length > 0
      ? `<ul class="spec-list spec-nested-list"><li>${escapeHtml(messages.parameters)}<ul class="spec-list spec-nested-list">${parameters.map((detail) => `<li>${renderStaticProcessStepDetail(detail)}</li>`).join("")}</ul></li></ul>`
      : "";
    return [`${escapeHtml(messages.processServer)}: ${escapeHtml(call.value)}${nestedParams}`];
  }
  return step.details.map(renderStaticProcessStepDetail);
}

function renderStaticProcessStepDetail(detail: MarkVSpecParseResult["actions"][number]["processSteps"][number]["details"][number]): string {
  return `${escapeHtml(detail.key)}: ${escapeHtml(detail.value)}`;
}

function staticUpdateDetails(
  messages: RendererMessages,
  update: Pick<MarkVSpecParseResult["actions"][number]["outcomes"][number], "target" | "mode" | "fragment" | "content">
): string[] {
  return [
    update.target ? `${escapeHtml(messages.processUpdate)} ${escapeHtml(update.target)}` : "",
    update.mode ? `${escapeHtml(messages.processMode)} ${escapeHtml(update.mode)}` : "",
    update.fragment ? `${escapeHtml(messages.processFragment)} ${escapeHtml(update.fragment)}` : "",
    update.content ? `${escapeHtml(messages.processContent)} ${escapeHtml(update.content)}` : ""
  ];
}

function staticCaseReference(result: MarkVSpecParseResult, id: string, suffix = ""): string {
  const ref = resolveMarkVSpecEntityReference(result, id);
  if (!ref) return escapeHtml(id + suffix);
  const chip = renderStaticEntityReference(ref, staticEntityReferencePresenterSupport);
  return ref.marker === id && !suffix ? chip : `${chip} ${escapeHtml(id + suffix)}`;
}

function renderStaticTransitionEffect(target: string): string {
  return isStaticTerminalTransitionTarget(target)
    ? `navigate to ${escapeHtml(target)}`
    : `set state ${renderStaticStateLabel(target)}`;
}

function staticDisplayMessage(result: MarkVSpecParseResult, value: string): string {
  const reference = resolveDisplayMessageReference(value, result);
  return reference
    ? staticCaseReference(result, reference.sourceId, ".messages") + reference.textSummary.map(value => `<br>${escapeHtml(value)}`).join("")
    : escapeHtml(value);
}

function renderStaticDisplayEffect(
  result: MarkVSpecParseResult,
  messages: RendererMessages,
  display: NonNullable<MarkVSpecParseResult["actions"][number]["outcomes"][number]["display"]>
): string {
  const message = display.message ? staticDisplayMessage(result, display.message) : "";
  const parts = [
    display.target ? escapeHtml(display.target) : "",
    display.element ? `${escapeHtml(messages.processElement)} ${escapeHtml(display.element)}${escapeHtml(displayElementDefinition(result, display.element))}` : "",
    display.message ? `${escapeHtml(messages.processMessage)} ${message}` : "",
    display.partial ? `${escapeHtml(messages.partial)} ${escapeHtml(display.partial)}` : "",
    display.content ? `${escapeHtml(messages.processContent)} ${escapeHtml(display.content)}` : ""
  ].filter(Boolean);
  return parts.length > 0 ? `<ul class="spec-list spec-nested-list">${parts.map((part) => `<li>${part}</li>`).join("")}</ul>` : "-";
}

type StaticProcessIconName = "circle-x" | "cog" | "merge" | "panels-top-left" | "refresh-cw" | "satellite-dish" | "square-check-big" | "unplug" | "waypoints";

function renderStaticProcessStepIcon(step: MarkVSpecParseResult["actions"][number]["processSteps"][number]): string {
  const icon = staticProcessStepIconName(step);
  return icon ? renderStaticPreviewIcon(icon) : "";
}

function staticProcessStepIconName(step: MarkVSpecParseResult["actions"][number]["processSteps"][number]): StaticProcessIconName | undefined {
  if (step.resolveGroup) {
    return "merge";
  }
  if (step.details.some((detail) => staticProcessDetailRoot(detail.key) === "request")) {
    return "unplug";
  }
  if (step.details.some((detail) => staticProcessDetailRoot(detail.key) === "server")) {
    return "cog";
  }
  if (step.details.some((detail) => staticProcessDetailRoot(detail.key) === "validation")) {
    return "square-check-big";
  }
  if (step.receives.length > 0 || step.details.some((detail) => detail.key === "receive" || detail.key === "response")) {
    return "satellite-dish";
  }
  if (step.display || step.target || step.mode || step.fragment || step.content) {
    return "panels-top-left";
  }
  if (step.to) {
    return isStaticTerminalTransitionTarget(step.to) ? "waypoints" : "refresh-cw";
  }
  return undefined;
}

function staticProcessDetailRoot(key: string): string {
  const root = key.split(".")[0]?.trim() ?? "";
  return root === "call" ? "server" : root;
}

export { stateFlowLabelLayoutScript } from "./state-flow-label-layout.js";

export function renderMermaidStateDiagram(result: MarkVSpecParseResult, messages = messagesForLocale(result.screen.locale)): string {
  const nodeNames = collectStaticStateFlowNodes(result);
  const aliases = new Map(nodeNames.map((name, index) => [name, `S${index}`]));
  if (nodeNames.length === 0) {
    return "";
  }

  const lines = ["flowchart TB"];
  const initial = new Set(result.states.filter(state => state.initial).map(state => state.name));
  for (const name of nodeNames) {
    const start = initial.has(name);
    lines.push(`  ${aliases.get(name)}(["${start ? "★ " : ""}${flowLabel(name)}${start ? " · " + flowLabel(messages.initial) : ""}"])${start ? ":::initial" : ""}`);
  }
  lines.push("  classDef initial fill:#e8f2ff,stroke:#1557a5,stroke-width:3px,color:#142942");
  lines.push("  classDef default fill:#f4f7fb,stroke:#506783,color:#142942");

  const routes = new Map<string, { from: string; to: string; outcome?: string; failure: boolean; actions: Set<string> }>();
  for (const action of result.actions) {
    for (const transition of action.transitions) {
      const from = aliases.get(transition.from);
      const to = aliases.get(transition.to);
      if (!from || !to || isStaticTerminalTransitionTarget(transition.to)) continue;
      const outcome = transition.result;
      const key = JSON.stringify([from, to, outcome]);
      const route = routes.get(key) ?? { from, to, outcome, failure: true, actions: new Set<string>() };
      const detail = action.processSteps.flatMap(step => step.outcomes).find(candidate =>
        candidate.result === outcome && candidate.propertyLocations.state?.some(loc => loc.line === transition.location.line));
      // For an aggregate, mark the route only when every contributing operation is a failure.
      route.failure &&= /^(invalid|failure|failed|send-failed|validation-error|validation-failed|business-rule-violation|error)$/i.test(outcome ?? "")
        || Boolean(detail?.errorCodes.length) || /^[45]\d{2}\b/.test(detail?.response?.definition ?? "");
      route.actions.add(corePropertyString(action, "marker") || action.id);
      routes.set(key, route);
    }
  }

  // Horizontal ranks separate opposing labels at multi-way junctions.
  const targets = new Map<string, Set<string>>();
  for (const { from, to } of routes.values()) {
    if (from === to) continue;
    const destinations = targets.get(from) ?? new Set<string>();
    destinations.add(to);
    targets.set(from, destinations);
  }
  if ([...targets].some(([from, destinations]) =>
    [...destinations].filter(to => targets.get(to)?.has(from)).length > 1
  )) lines[0] = "flowchart LR";

  const failed: number[] = [];
  for (const [index, { from, to, outcome, actions, failure }] of [...routes.values()].entries()) {
    const label = [[...actions].join(", "), outcome].filter(Boolean).join(" / ");
    lines.push(`  ${from} ${failure ? "-.->" : "-->"}|"${flowLabel(label)}"| ${to}`);
    if (failure) failed.push(index);
  }
  if (failed.length) lines.push(`  linkStyle ${failed.join(",")} stroke:#ac3026,stroke-width:2px,color:#95261d`);
  return lines.join("\n");
}

// Mermaid decodes numeric entities after parsing the flowchart grammar.
function flowLabel(value: string): string {
  return value.replace(/["#&<>|`%;\\]/gu, char => `#${char.codePointAt(0)};`).replace(/[\r\n]/g, " ");
}

function renderStaticActionTransitionSource(
  result: MarkVSpecParseResult,
  messages: RendererMessages,
  action: MarkVSpecParseResult["actions"][number],
  transition: MarkVSpecParseResult["actions"][number]["transitions"][number]
): string {
  const actionReference = renderStaticActionReference(result, action);
  if (multipleResponseSources(action).length) {
    const note = responseSourceNote(result, action, messages.responseSource, transition);
    return note ? `${actionReference}<div class="mm-ref-chip-note">${escapeHtml(note)}</div>` : actionReference;
  }
  const notes = [
    isDocumentLifecycleTrigger(action.triggeredBy) ? action.triggeredBy : "",
    ...transitionOriginChain(result, action, transition)
  ].filter(Boolean);
  if (notes.length === 0) {
    return actionReference;
  }
  return `${actionReference}<div class="mm-ref-chip-note">${notes.map(escapeHtml).join(" -&gt; ")}</div>`;
}

function renderStaticActionReference(
  result: MarkVSpecParseResult,
  action: MarkVSpecParseResult["actions"][number]
): string {
  const reference = resolveMarkVSpecEntityReference(result, action.id);
  return reference ? renderStaticEntityReference(reference, staticEntityReferencePresenterSupport) : code(action.id);
}

function renderStaticStateLabel(value: string): string {
  return `<code class="mm-doc-label mm-doc-label-state">${escapeHtml(value)}</code>`;
}

function renderStaticResultLabel(value: string): string {
  return `<code class="mm-doc-label mm-doc-label-result">${escapeHtml(value)}</code>`;
}

function renderHistorySection(result: MarkVSpecParseResult, messages: RendererMessages): string {
  if (result.historyEntries.length === 0) {
    return "";
  }

  const fields = effectiveHistoryFields(result.historyFields);
  const headers = ["Version", ...fields.map((field) => field.label), "Changes"];
  const rows = result.historyEntries.map((entry) => [
    escapeHtml(entry.version),
    ...fields.map((field) => escapeHtml(entry.fields[field.key] ?? "")),
    renderMarkdownLines(entry.bodyLines, result)
  ]);
  return `<section class="doc-section history-section"><h2 id="history">${escapeHtml(messages.history)}</h2>${renderTable(headers, rows)}</section>`;
}

export function renderTable(headers: string[], rows: Array<Array<string | undefined>>, emptyLabel = "None."): string {
  if (rows.length === 0) {
    return `<p class="spec-empty">${escapeHtml(emptyLabel)}</p>`;
  }

  return `<div class="spec-table-wrap"><table class="spec-table">${renderSpecTableColgroup(headers)}<thead><tr>${headers.map((header) => `<th>${escapeHtml(header)}</th>`).join("")}</tr></thead><tbody>${rows.map((row) => `<tr>${row.map((cell) => `<td>${renderTableCellHtml(cell)}</td>`).join("")}</tr>`).join("")}</tbody></table></div>`;
}

export function renderTableWithCells(headers: string[], rows: TableCell[][], emptyLabel = "None."): string {
  if (rows.length === 0) {
    return `<p class="spec-empty">${escapeHtml(emptyLabel)}</p>`;
  }

  // One row group per item keeps the shared cells, interaction and page
  // breaks together. The same prefix may span any number of detail rows.
  const items: string[][] = [];
  for (const row of rows) {
    const detail = `<tr>${row.map(renderTableCell).join("")}</tr>`;
    const previous = items.at(-1);
    if (row[0] === null && previous) {
      previous.push(detail);
    } else {
      items.push([detail]);
    }
  }
  const bodies = items.map(item => `<tbody class="spec-item">${item.join("")}</tbody>`).join("");
  return `<div class="spec-table-wrap"><table class="spec-table">${renderSpecTableColgroup(headers)}<thead><tr>${headers.map((header) => `<th>${escapeHtml(header)}</th>`).join("")}</tr></thead>${bodies}</table></div>`;
}

function renderSpecTableColgroup(headers: readonly string[]): string {
  const kinds = headers.map(specTableColumnKind);
  if (!kinds.some((kind) => kind !== "default")) {
    return "";
  }
  return `<colgroup>${kinds.map((kind) => `<col class="spec-table-col spec-table-col-${kind}">`).join("")}</colgroup>`;
}

function specTableColumnKind(header: string): "default" | "id" | "marker-id" {
  const normalized = header.trim().toLowerCase().replace(/\s+/gu, "");
  if (normalized === "marker/id" || normalized === "番号/id") {
    return "marker-id";
  }
  if (normalized === "id") {
    return "id";
  }
  return "default";
}

function renderTableCell(cell: TableCell): string {
  if (cell === null) {
    return "";
  }
  if (typeof cell === "object") {
    const rowspan = cell.rowspan && cell.rowspan > 1 ? ` rowspan="${cell.rowspan}"` : "";
    return `<td${rowspan}>${renderTableCellHtml(cell.html)}</td>`;
  }
  return `<td>${renderTableCellHtml(cell)}</td>`;
}

function renderTableCellHtml(cell: string | undefined): string {
  return cell === undefined || cell.trim().length === 0 ? "-" : cell;
}

export function consecutiveRowspans<T>(rows: T[], keyFor: (row: T, index: number) => string): number[] {
  const spans = new Array<number>(rows.length).fill(0);
  let index = 0;
  while (index < rows.length) {
    const key = keyFor(rows[index], index);
    let end = index + 1;
    while (end < rows.length && keyFor(rows[end], end) === key) {
      end += 1;
    }
    spans[index] = end - index;
    index = end;
  }
  return spans;
}

export function rowspanPrefixCells(rowspan: number, htmlCells: string[]): TableCell[] {
  if (rowspan === 0) {
    return htmlCells.map(() => null);
  }
  return htmlCells.map((html) => ({ html, rowspan }));
}

export function code(value: string | undefined): string {
  return value ? `<code>${escapeHtml(value)}</code>` : "";
}

export function stringProperty(value: string | true | undefined): string {
  return escapeHtml(rawStringProperty(value));
}

export function rawStringProperty(value: string | true | undefined): string {
  return corePropertyString({ properties: { value } }, "value") ?? "";
}

export function text(value: string | undefined): string {
  return value ? escapeHtml(value) : "";
}

function renderMarkdownLines(lines: string[], result: MarkVSpecParseResult, owner = result): string {
  const blocks: string[] = [];
  let paragraph: string[] = [];
  let listItems: string[] = [];
  let codeLines: string[] | undefined;

  const flushParagraph = (): void => {
    if (paragraph.length === 0) {
      return;
    }
    blocks.push(`<p>${renderInlineMarkdown(paragraph.join(" "), result, owner)}</p>`);
    paragraph = [];
  };
  const flushList = (): void => {
    if (listItems.length === 0) {
      return;
    }
    blocks.push(`<ul class="spec-list">${listItems.map((item) => `<li>${renderInlineMarkdown(item, result, owner)}</li>`).join("")}</ul>`);
    listItems = [];
  };

  for (const line of lines) {
    const trimmed = line.trim();
    if (/^```/u.test(trimmed)) {
      flushParagraph();
      flushList();
      if (codeLines) {
        blocks.push(`<pre><code>${escapeHtml(codeLines.join("\n"))}</code></pre>`);
        codeLines = undefined;
      } else {
        codeLines = [];
      }
      continue;
    }
    if (codeLines) {
      codeLines.push(line);
      continue;
    }
    if (!trimmed) {
      flushParagraph();
      flushList();
      continue;
    }
    if (isMarkdownThematicBreak(trimmed)) {
      flushParagraph();
      flushList();
      blocks.push(`<hr class="note-break">`);
      continue;
    }
    const bullet = /^[-*]\s+(.+)$/.exec(trimmed);
    if (bullet) {
      flushParagraph();
      listItems.push(bullet[1]);
      continue;
    }
    flushList();
    paragraph.push(trimmed);
  }

  flushParagraph();
  flushList();
  if (codeLines) {
    blocks.push(`<pre><code>${escapeHtml(codeLines.join("\n"))}</code></pre>`);
  }
  return blocks.join("");
}

function isMarkdownThematicBreak(line: string): boolean {
  return /^\s{0,3}(?:-{3,}|\*{3,}|_{3,})\s*$/u.test(line);
}

function renderInlineMarkdown(value: string, result: MarkVSpecParseResult, owner = result): string {
  const { tokenized, codeSpans } = tokenizeCodeSpans(value);
  let rendered = escapeHtml(tokenized).replace(/#\{((?:SCR|ERR|L|E|F|A|V|R)-[\p{L}\p{N}-]+)\}/gu, (match, id: string) => {
    const reference = resolveMarkVSpecEntityReference(result, id);
    if (!reference) return match;
    if (owner !== result && reference.kind !== "element" && reference.kind !== "layout"
      && !resolveMarkVSpecEntityReference(owner, id)) {
      return renderExternalDefinition(result.screen.template, reference, escapeHtml);
    }
    return renderStaticEntityReference(reference, staticEntityReferencePresenterSupport);
  });
  for (let index = 0; index < codeSpans.length; index += 1) {
    rendered = rendered.replace(new RegExp(`\\u0000CODE${index}\\u0000`, "gu"), codeSpans[index]);
  }
  return rendered;
}

function tokenizeCodeSpans(value: string): { tokenized: string; codeSpans: string[] } {
  const codeSpans: string[] = [];
  let tokenized = "";
  let cursor = 0;
  let index = 0;

  while (index < value.length) {
    if (value[index] !== "`") {
      index += 1;
      continue;
    }

    const openerStart = index;
    const delimiterLength = countBacktickRun(value, openerStart);
    const closerStart = findMatchingBacktickRun(value, openerStart + delimiterLength, delimiterLength);
    if (closerStart === -1) {
      index += delimiterLength;
      continue;
    }

    tokenized += value.slice(cursor, openerStart);
    const token = `\u0000CODE${codeSpans.length}\u0000`;
    codeSpans.push(`<span class="mm-inline-token">${escapeHtml(value.slice(openerStart + delimiterLength, closerStart))}</span>`);
    tokenized += token;
    index = closerStart + delimiterLength;
    cursor = index;
  }

  tokenized += value.slice(cursor);
  return { tokenized, codeSpans };
}

function countBacktickRun(value: string, start: number): number {
  let index = start;
  while (index < value.length && value[index] === "`") {
    index += 1;
  }
  return index - start;
}

function findMatchingBacktickRun(value: string, start: number, delimiterLength: number): number {
  let index = start;
  while (index < value.length) {
    if (value[index] !== "`") {
      index += 1;
      continue;
    }
    const runLength = countBacktickRun(value, index);
    if (runLength === delimiterLength) {
      return index;
    }
    index += runLength;
  }
  return -1;
}

export function escapeHtml(value: string): string {
  return value.replace(/&/gu, "&amp;").replace(/</gu, "&lt;").replace(/>/gu, "&gt;").replace(/"/gu, "&quot;");
}

export function renderEntryPoints(result: MarkVSpecParseResult, messages: RendererMessages): string {
  if (!result.entryPoints?.length) return "";
  const rows = result.entryPoints.flatMap(point => point.params.map(p => [
    renderStaticCode(point.name === "GET route" ? "GET " + result.screen.route : point.name),
    renderStaticCode(p.name), escapeHtml(p.type),
    renderStaticCode(p.target ? "${model." + p.target + "}" : "${entry." + p.name + "}"),
    [p.missing !== undefined && "on missing: " + JSON.stringify(p.missing),
      p.blank !== undefined && "on blank: " + JSON.stringify(p.blank), p.trim && "trim: true",
      ...p.replace.map(([a,b]) => "replace: " + JSON.stringify(a) + " → " + JSON.stringify(b))]
      .filter(Boolean).map(t => escapeHtml(String(t))).join("<br>"),
    escapeHtml([p.validation, p.check].filter(Boolean).join(" "))
  ]));
  return '<section class="doc-section"><h2 id="entries">Entry Points</h2>' +
    renderTable(["HTTP", messages.name, messages.type, messages.target, messages.properties, messages.validation], rows) + '</section>';
}

export function renderInitialLinks(result: MarkVSpecParseResult, messages: RendererMessages): string {
  if (!result.initialLinks?.length) return "";
  const rows = result.initialLinks.map(link => [
    renderStaticCode("page.load → " + link.origin), escapeHtml(link.branch),
    escapeHtml(link.before + " → " + link.state), renderStaticCode(link.target)
  ]);
  return '<section class="doc-section"><h2 id="initial-links">After initial display</h2>' +
    renderTable([messages.action, messages.condition, messages.state, "after initial display"], rows) + '</section>';
}

export function renderTransfers(result: MarkVSpecParseResult, messages: RendererMessages): string {
  if (!result.transfers?.length) return "";
  const rows = result.transfers.map(t => [renderStaticCode(t.branch), escapeHtml(t.operation),
    renderStaticCode(t.endpoint), t.model && renderStaticCode("${model." + t.model + "}"), String(t.line)]);
  return '<section class="doc-section"><h2 id="transfers">Transfers</h2>' +
    renderTable([messages.action, messages.type, messages.name, messages.target, messages.line], rows) + '</section>';
}

export function renderSending(result: MarkVSpecParseResult, messages: RendererMessages): string {
  const rows = requests(result).filter(group => group.params.some(p => p.sendWhen)).flatMap(group =>
    group.params.map(p => [renderStaticCode(group.step), renderStaticCode(p.name), renderStaticCode(p.expression),
      p.sendWhen && renderStaticCode(p.sendWhen), escapeHtml(p.status + (p.reason ? " / " + p.reason : ""))]));
  return rows.length ? '<section class="doc-section"><h2 id="sending">Request parameters</h2>' +
    renderTable([messages.action, messages.name, messages.value, "send when", messages.description], rows) + '</section>' : "";
}

export function renderReferences(result: MarkVSpecParseResult, messages: RendererMessages): string {
  const rows = displayReferences(result).map(ref => [
    renderStaticCode(ref.id + "." + ref.property), renderStaticCode(ref.expression),
    escapeHtml(ref.result.status === "known" ? String(ref.result.value) + (ref.origin ? " (" + ref.origin + ")" : "") : "[not evaluated in preview] " + ref.result.reason)
  ]);
  return rows.length ? '<section class="doc-section"><h2 id="display-references">Display references</h2>' +
    renderTable([messages.target, messages.value, messages.status], rows) + '</section>' : "";
}
export { documentDesignCss, wireframePrintScript } from "./document-styles.js";
