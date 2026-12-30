import {
  renderFieldValidationSequences,
  validationAnchorLink,
  validationCandidateAnchor,
  validationDefinitionAnchor,
  type FieldValidationTrace
} from "../field-validation-trace.js";
import { renderExternalDefinition } from "../static-entity-reference-presenter.js";
import { caseGroup, processParameters, renderDirectProcessChecks, renderProcessCases } from "../process-cases.js";
import { createRequestSupersessionPresenter, type RequestSupersessionPresenter } from "../request-supersession.js";
import { actionOriginRows, isDocumentLifecycleTrigger, isOutcomeForTransition, multipleResponseSources, responseSourceNote, stepForTransition, transitionOriginChain, transitionResponseContext } from "../action-origins.js";
import { displayElementDefinition } from "../display-element-definition.js";
import type { DocumentReferenceInfo } from "./references.js";
import { pathToFileURL } from "node:url";
import {
  actionTriggerLabels,
  buildRequestSupersessionTrace,
  effectiveHistoryFields,
  latestHistoryBasicInfo,
  resolveDisplayMessageReference,
  parseMarkVSpec,
  renderDiagnosticMessageForLocale,
  renderMarkVSpecHtml,
  resolveMarkVSpecEntityReference,
  isMarkVSpecSourceType,
  layoutDisplaySettings,
  anchoredOverlayReference,
  controlledPanelReferences,
  displayLabelForElement,
  displaySummaryForElement,
  isElementDisplaySampleValue
} from "@markvspec/core";
import type {
  DisplayContentSpecSampleRowsRef,
  MarkVSpecProjectLoadResult,
  MarkVSpecRenderOptions,
  MessageKey,
  RendererMessages
} from "@markvspec/core";
import { renderDocumentSummary, renderMermaidStateDiagram } from "../index.js";
import { messagesForLocale } from "@markvspec/core";
import {
  joinProseLineGroups,
  renderEntityNotes as renderEntityNotesBase,
  renderEntityOverview as renderEntityOverviewBase,
  renderMarkdownSectionContent as renderMarkdownSectionContentBase,
  trimNoteLines
} from "./markdown-renderer.js";
import type { MarkdownRenderOptions } from "./markdown-renderer.js";
import {
  code,
  escapeHtml,
  rawStringProperty,
  renderTable,
  renderTableWithCells,
  text
} from "./design-document-renderer.js";
import type { TableCell } from "./design-document-renderer.js";
import { scenarioRouteValues } from "@markvspec/core";
import type { FocusScope, StateScreenReadModel } from "@markvspec/core";
import { isStateViewConditionEvaluable } from "../state-view-details.js";
import type { StateViewsRenderContext } from "./state-views-renderer.js";
import { createStateViewSpecTableRenderer } from "./state-view-spec-tables.js";
import type { DocumentScope } from "./document-scope.js";
import { documentDisplayRenderer, embedPartialPreviews, partialPreviewsForResult } from "./partial-preview.js";
import { renderPreviewIcon } from "./preview-icons.js";
import {
  createElementSpecSummaryRenderer,
  renderElementTypeSummary,
  renderElementValueSummary,
  renderSpecSections
} from "./element-spec-summary-renderer.js";
import { demoteHtmlHeadings, prependHtmlInsideFirstTag } from "./preview-html-postprocess.js";
import { buildDocumentScope as buildDocumentScopeBase, createPreviewDesignDocumentRenderer, type DesignDocumentOptions } from "./preview-design-document-renderer.js";
import { createValidationRuleSpecRenderer } from "./validation-rule-spec-renderer.js";
import {
  actionDetailAnchor,
  businessRulesAnchor,
  errorCodesAnchor,
  formGroupsAnchor,
  isDocumentRefId,
  isInternalId,
  markerBadgeForId,
  referenceChipForId,
  referenceForDetailId,
  renderDetailRefId,
  renderDocumentRefId,
  renderEntityRefChip,
  validationRulesAnchor
} from "./entity-reference-presenter.js";
import { createRowActionDetailsPresenter, renderRowStepDetails, type RowActionDetailsPresenter } from "../row-action-details.js";
import { sourceAnchorAttributesForId, sourceAnchorAttributesForProcess, sourceAnchorAttributesForScreen, sourceAnchorAttributesForSection } from "./source-anchor.js";
type ParsedElement = ReturnType<typeof parseMarkVSpec>["elements"][number];

export const rendererMessagesByResult = new WeakMap<ReturnType<typeof parseMarkVSpec>, RendererMessages>();
export const projectRendererMessagesByResult = new WeakMap<MarkVSpecProjectLoadResult, RendererMessages>();
export const documentReferencePathsByResult = new WeakMap<
  ReturnType<typeof parseMarkVSpec>,
  { templates: Map<string, DocumentReferenceInfo>; partials: Map<string, DocumentReferenceInfo> }
>();
export function renderProjectDesignDocumentHtml(project: MarkVSpecProjectLoadResult, messages: RendererMessages = projectRendererMessagesForResult(project)): string {
  return previewDesignDocumentRenderer.renderProjectDesignDocumentHtml(project, messages);
}

export function projectRendererMessagesForResult(project: MarkVSpecProjectLoadResult): RendererMessages {
  return projectRendererMessagesByResult.get(project) ?? messagesForLocale(undefined);
}

function markdownRenderOptions(result: ReturnType<typeof parseMarkVSpec>): MarkdownRenderOptions {
  return {
    renderEntityReference: (id) => resolveMarkVSpecEntityReference(result, id)
      ? referenceChipForId(result, id, true, true) || renderDetailRefId(id)
      : undefined
  };
}

function renderMarkdownSectionContent(result: ReturnType<typeof parseMarkVSpec>, lines: string[]): string {
  return renderMarkdownSectionContentBase(lines, markdownRenderOptions(result));
}

function renderEntityNotes(result: ReturnType<typeof parseMarkVSpec>, lines: string[] | undefined): string {
  return renderEntityNotesBase(lines, markdownRenderOptions(result));
}

function renderEntityOverview(result: ReturnType<typeof parseMarkVSpec>, lines: string[] | undefined): string {
  return renderEntityOverviewBase(lines, markdownRenderOptions(result));
}

function label(result: ReturnType<typeof parseMarkVSpec>, key: MessageKey): string {
  return rendererMessagesForResult(result)[key];
}

export function rendererMessagesForResult(result: ReturnType<typeof parseMarkVSpec>): RendererMessages {
  return rendererMessagesByResult.get(result) ?? messagesForLocale(result.screen.locale);
}

function conditionLabel(result: ReturnType<typeof parseMarkVSpec>, key: string): string {
  if (key === "visible") {
    return label(result, "conditionVisibleShort");
  }
  if (key === "hidden") {
    return label(result, "conditionHiddenShort");
  }
  if (key === "disabled") {
    return label(result, "conditionDisabledShort");
  }
  if (key === "enabled") {
    return label(result, "conditionEnabledShort");
  }
  if (key === "selected") {
    return "selected";
  }
  if (key === "active") {
    return "active";
  }
  if (key === "when") {
    return label(result, "conditionWhenShort");
  }
  return key;
}

const validationRuleSpecRenderer = createValidationRuleSpecRenderer({
  businessRulesAnchor,
  errorCodesAnchor,
  label,
  markerIdHeader,
  referenceForDetailId,
  referenceForId,
  renderDetailParamSource,
  renderEntityNotes,
  renderEntityOverview,
  renderLocalizedTable,
  renderLocalizedTableWithCells,
  renderMarkdownSectionContent,
  renderParamSource,
  renderSectionNotes,
  renderSectionOverview,
  sectionProseForKind,
  validationRulesAnchor
});
const {
  renderValidationRulesSpec,
  renderRulesSpec,
  renderErrorCodesSpec
} = validationRuleSpecRenderer;

export const previewDesignDocumentRenderer = createPreviewDesignDocumentRenderer({
  rendererMessagesForResult,
  projectRendererMessagesForResult,
  setRendererMessages: (result, messages) => rendererMessagesByResult.set(result, messages),
  renderSectionNumber,
  renderScreenSpec,
  renderHistorySpec,
  renderInlineTableOfContents,
  renderStatesSpec,
  renderStateFlowSpec,
  renderViewContextsSpec,
  renderViewContextSamplesSpec,
  renderActionDetailsSpec,
  renderFormGroupsSpec,
  renderValidationRulesSpec,
  renderRulesSpec,
  renderErrorCodesSpec,
  renderNotesSpec,
  renderScreenTransitionsSpec,
  renderActionTransitionsSpec,
  renderDiagnosticsSpec,
  stateViewsRenderContext,
  renderWireframeFor
});

export function renderDesignDocumentHtml(result: ReturnType<typeof parseMarkVSpec>, _preview: string, options: DesignDocumentOptions = {}): string {
  return previewDesignDocumentRenderer.renderDesignDocumentHtml(result, options);
}

function renderSectionNumber(sectionNumber: string): string {
  return `<span class="section-number">${escapeHtml(sectionNumber)}.</span>`;
}

export function buildDocumentScope(result: ReturnType<typeof parseMarkVSpec>, focus?: FocusScope, documentResult?: ReturnType<typeof parseMarkVSpec>): DocumentScope {
  return buildDocumentScopeBase(result, focus, documentResult);
}

function renderInlineTableOfContents(result: ReturnType<typeof parseMarkVSpec>): string {
  const messages = rendererMessagesForResult(result);
  return `<nav class="toc-inline" aria-label="${text(label(result, "contents"))}">
    <div class="toc-title">${text(label(result, "contents"))}</div>
    ${renderTableOfContentsList(messages)}
  </nav>`;
}

export function renderViewportStateScreensSpec(scope: DocumentScope, sectionNumber?: string): string {
  return previewDesignDocumentRenderer.renderViewportStateScreensSpec(scope, sectionNumber);
}

function stateViewsRenderContext(
  result: ReturnType<typeof parseMarkVSpec>,
  markdownResult: ReturnType<typeof parseMarkVSpec> = result,
  pdf = false,
  composed = result
): StateViewsRenderContext {
  const local = markdownRenderOptions(markdownResult);
  const prose: MarkdownRenderOptions = {
    renderEntityReference(id) {
      if (composed.screen.template && composed !== markdownResult) {
        const ref = resolveMarkVSpecEntityReference(composed, id);
        if (ref && !resolveMarkVSpecEntityReference(markdownResult, id)) {
          return renderExternalDefinition(composed.screen.template, ref, escapeHtml);
        }
      }
      return local.renderEntityReference?.(id);
    }
  };
  const elementSpec = createElementSpecSummaryRenderer({
    pdf,
    label: (key) => label(result, key),
    renderEntityOverview: (lines) => renderEntityOverviewBase(lines, prose),
    renderEntityNotes: (notes) => renderEntityNotesBase(notes, prose),
    renderExpressionTokens,
    renderParamSource: (source) => renderParamSource(result, source),
    renderSourceSummary,
    renderValueWithOptionalSource
  });
  const stateNames = new Set(result.states.map((state) => state.name));
  const specTables = createStateViewSpecTableRenderer(result, {
    label: (key) => label(result, key),
    conditionLabel: (key) => conditionLabel(result, key),
    text,
    renderLocalizedTable: (headers, rows) => renderLocalizedTable(result, headers, rows),
    renderLocalizedTableWithCells: (headers, rows) => renderLocalizedTableWithCells(result, headers, rows),
    markerBadgeForId: (id, linkAction) => markerBadgeForId(result, id, linkAction),
    renderDetailRefId,
    renderEntityRef: (id, linkAction) => referenceChipForId(result, id, linkAction) || renderDetailRefId(id),
    renderLayoutRef: (layout) => renderEntityRefChip({
      id: layout.id,
      category: "layout",
      marker: layoutDisplaySettings(layout).marker || layout.id,
      label: layout.name || layout.id,
      sourceAnchorAttributes: sourceAnchorAttributesForId(result, layout.id)
    }),
    renderIcon: renderPreviewIcon,
    renderEntityOverview: (lines) => renderEntityOverviewBase(lines, prose),
    renderEntityNotes: (notes) => renderEntityNotesBase(notes, prose),
    renderElementTypeSummary,
    renderElementActionReferences: (element) => renderElementActionReferences(result, element),
    renderElementDescription: elementSpec.renderElementDescription,
    renderRequiredSpec: elementSpec.renderRequiredSpec,
    renderFormControlValue: elementSpec.renderFormControlValue,
    renderFormControlSource: elementSpec.renderFormControlSource,
    renderInputSpec: elementSpec.renderInputSpec,
    renderElementConditionSummary: (element, model) => renderElementConditionSummary(result, element, stateNames, model),
    renderContentElementState: (element) => renderContentElementState(result, element),
    renderDisplayContentValue: (element, value, sections, sampleRowsRef) => renderDisplayContentValue(result, element, value, sections, sampleRowsRef),
    renderSourceSummary,
    renderElementLabelSummary: elementSpec.renderElementLabelSummary,
    renderElementValueSummary,
    renderConditionList: (groups) => renderConditionList(result, groups),
    renderActionOverview: (action) => renderActionOverview(markdownResult, action),
    renderTrigger: (trigger) => renderTrigger(result, trigger)
  });

  return {
    format: {
      label: (key) => label(result, key),
      text,
      escapeHtml,
      renderSectionNumber,
      renderStateLabel,
      renderTrigger: (trigger) => renderTrigger(result, trigger),
      renderEntityRef: renderEntityRefChip
    },
    prose: {
      sectionProseForKind: (kind) => pdf && kind === "Actions" ? [] : sectionProseForKind(result, kind),
      renderOverview: (lines) => renderEntityOverviewBase([...lines], prose),
      renderNotes: (lines) => renderEntityNotesBase([...lines], prose)
    },
    specFragments: {
      renderLayoutSpecFragment: (heading, content, headingLevel, emptyWhenRepeatedHidden) =>
        renderLayoutSpecFragment(result, heading, content, headingLevel, emptyWhenRepeatedHidden),
      renderElementSpecFragment: (heading, content, sectionProse, headingLevel, emptyWhenRepeatedHidden) =>
        renderElementSpecFragment(markdownResult, heading, content, sectionProse, headingLevel, emptyWhenRepeatedHidden),
      renderActionSpecFragment: (heading, content, sectionProse, headingLevel, emptyWhenRepeatedHidden) =>
        renderActionSpecFragment(markdownResult, heading, content, sectionProse, headingLevel, emptyWhenRepeatedHidden)
    },
    specTables
  };
}

export function renderWireframeFor(
  result: ReturnType<typeof parseMarkVSpec>,
  viewport: string | undefined,
  state: string | undefined,
  includeStyles: boolean,
  focus?: FocusScope,
  modelValues?: Record<string, boolean | number | string>,
  viewValues?: Record<string, boolean | number | string>,
  displayEffects?: StateScreenReadModel["displayEffects"],
  scenarioSamples?: StateScreenReadModel["scenarioSamples"],
  scenarioRoute?: StateScreenReadModel["scenarioRoute"],
  showPartialMarkers = false,
  traceEffects = false,
  renderControl?: MarkVSpecRenderOptions["renderControl"],
  composition?: Pick<StateScreenReadModel, "scenarioComposition" | "templatePreview">
): string {
  const options: MarkVSpecRenderOptions = {
    renderControl,
    templatePreview: composition?.templatePreview,
    showTemplateActionLabels: !renderControl,
    showTemplateMarkers: !!renderControl,
    includeConditionalContent: false,
    viewport,
    state,
    modelValues,
    viewValues,
    routeValues: scenarioRouteValues(scenarioRoute),
    sampleOverrides: sampleOverridesFromScenarioSamples(scenarioSamples),
    messages: rendererMessagesForResult(result),
    markerVisibility: {
      layout: true,
      element: true,
      action: true
    },
    markerFilter: (id, category) => category !== "layout" || !focus || focus.layoutIds.has(id),
    markerLink: (id, category) => category === "action" ? `#${actionDetailAnchor(id)}` : undefined,
    includeStyles
  };
  const html = renderMarkVSpecHtml(result, {
    ...options, renderDisplay: documentDisplayRenderer(result, displayEffects, options, traceEffects)
  });
  return embedPartialPreviews({
    showPartialMarkers,
    scenarioComposition: composition?.scenarioComposition,
    templatePreview: composition?.templatePreview,
    result,
    html,
    viewport,
    screenState: state,
    fragmentValues: { renderControl, modelValues, viewValues, routeValues: scenarioRouteValues(scenarioRoute),
      sampleOverrides: sampleOverridesFromScenarioSamples(scenarioSamples) },
    displayEffects,
    messagesForResult: rendererMessagesForResult,
    markerLink: (id, category) => category === "action" ? `#${actionDetailAnchor(id)}` : undefined
  });
}

function sampleOverridesFromScenarioSamples(
  samples: StateScreenReadModel["scenarioSamples"] | undefined
): NonNullable<Parameters<typeof renderMarkVSpecHtml>[1]>["sampleOverrides"] {
  if (!samples || samples.length === 0) {
    return undefined;
  }
  return Object.fromEntries(samples.map((sample) => [sample.elementId, sample]));
}

function renderStateScreenSubheading(heading: string): string {
  return `<h5 class="state-screen-subheading">${escapeHtml(heading)}</h5>`;
}

function repeatedHiddenEmptyAttr(emptyWhenRepeatedHidden: boolean): string {
  return emptyWhenRepeatedHidden ? ` data-mm-repeated-empty="true"` : "";
}

function demoteStateScreenDetailHeadings(content: string): string {
  return demoteHtmlHeadings(content, 4, 6, "state-screen-detail-heading");
}

export function renderFormGroupsSpec(result: ReturnType<typeof parseMarkVSpec>, markdownResult: ReturnType<typeof parseMarkVSpec> = result): string {
  const content = renderFormGroupsSpecFragment(result, result.formGroups, markdownResult);
  const sectionProse = sectionProseForKind(result, "FormGroups");
  if (!content && sectionProse.length === 0) {
    return "";
  }

  return `<section class="doc-section">
    <h2 id="${formGroupsAnchor()}">${label(result, "formGroups")}</h2>
    ${renderSectionOverview(markdownResult, sectionProse)}
    ${content || `<p class="spec-empty">${label(result, "none")}</p>`}
    ${renderSectionNotes(markdownResult, sectionProse)}
  </section>`;
}

function renderViewContextsSpec(result: ReturnType<typeof parseMarkVSpec>, markdownResult: ReturnType<typeof parseMarkVSpec> = result): string {
  const content = renderViewContextsSpecFragment(result, markdownResult);
  const sectionProse = sectionProseForKind(result, "ViewContext");
  if (!content && sectionProse.length === 0) {
    return "";
  }

  return `<section class="doc-section view-context-section">
    <h2>${label(result, "viewContexts")}</h2>
    ${renderSectionOverview(markdownResult, sectionProse)}
    ${content || `<p class="spec-empty">${label(result, "none")}</p>`}
    ${renderSectionNotes(markdownResult, sectionProse)}
  </section>`;
}

function renderViewContextsSpecFragment(result: ReturnType<typeof parseMarkVSpec>, markdownResult: ReturnType<typeof parseMarkVSpec> = result): string {
  if (result.viewContexts.length === 0) {
    return "";
  }
  const showOverview = result.viewContexts.some((context) => (context.overview?.length ?? 0) > 0);
  const showNotes = result.viewContexts.some((context) => (context.notes?.length ?? 0) > 0);

  return renderLocalizedTable(result,
    [
      label(result, "name"),
      ...(showOverview ? [label(result, "overview")] : []),
      label(result, "type"),
      label(result, "value"),
      label(result, "defaultValue"),
      label(result, "properties"),
      ...(showNotes ? [label(result, "notes")] : [])
    ],
    result.viewContexts.map((context) => [
      code(context.name),
      ...(showOverview ? [renderEntityOverview(markdownResult, context.overview)] : []),
      context.type ? code(context.type) : "",
      renderViewContextValues(context.values, label(result, "default")),
      context.defaultValue ? code(context.defaultValue) : "",
      renderViewContextProperties(context.properties),
      ...(showNotes ? [renderEntityNotes(markdownResult, context.notes)] : [])
    ])
  );
}

function renderViewContextSamplesSpec(result: ReturnType<typeof parseMarkVSpec>, markdownResult: ReturnType<typeof parseMarkVSpec> = result): string {
  const content = renderViewContextSamplesSpecFragment(result, markdownResult);
  const sectionProse = sectionProseForKind(result, "ViewContextSamples");
  if (!content && sectionProse.length === 0) {
    return "";
  }

  return `<section class="doc-section view-context-samples-section">
    <h2>${label(result, "viewContextSamples")}</h2>
    ${renderSectionOverview(markdownResult, sectionProse)}
    ${content || `<p class="spec-empty">${label(result, "none")}</p>`}
    ${renderSectionNotes(markdownResult, sectionProse)}
  </section>`;
}

function renderViewContextSamplesSpecFragment(result: ReturnType<typeof parseMarkVSpec>, markdownResult: ReturnType<typeof parseMarkVSpec> = result): string {
  if (result.viewContextSamples.length === 0) {
    return "";
  }
  const showOverview = result.viewContextSamples.some((sample) => (sample.overview?.length ?? 0) > 0);
  const showNotes = result.viewContextSamples.some((sample) => (sample.notes?.length ?? 0) > 0);

  return renderLocalizedTable(result,
    [
      label(result, "sample"),
      ...(showOverview ? [label(result, "overview")] : []),
      label(result, "value"),
      ...(showNotes ? [label(result, "notes")] : [])
    ],
    result.viewContextSamples.map((sample) => [
      code(sample.name),
      ...(showOverview ? [renderEntityOverview(markdownResult, sample.overview)] : []),
      renderViewContextSampleValues(sample.values),
      ...(showNotes ? [renderEntityNotes(markdownResult, sample.notes)] : [])
    ])
  );
}

function renderViewContextValues(values: ReturnType<typeof parseMarkVSpec>["viewContexts"][number]["values"], defaultLabel: string): string {
  if (values.length === 0) {
    return "";
  }
  return `<ul class="spec-list">${values.map((value) => `<li>${code(value.value)}${value.isDefault ? ` <span class="state-badge">${text(defaultLabel)}</span>` : ""}</li>`).join("")}</ul>`;
}

function renderViewContextProperties(properties: Record<string, string | true>): string {
  const entries = Object.entries(properties).filter(([key]) => key !== "type");
  if (entries.length === 0) {
    return "";
  }
  return `<ul class="spec-list">${entries.map(([key, value]) => `<li>${code(key)}${value === true ? "" : `: ${text(value)}`}</li>`).join("")}</ul>`;
}

function renderViewContextSampleValues(values: Record<string, string>): string {
  const entries = Object.entries(values);
  if (entries.length === 0) {
    return "";
  }
  return `<ul class="spec-list">${entries.map(([name, value]) => `<li>${code(`\${view.${name}}`)}: ${text(value)}</li>`).join("")}</ul>`;
}

function renderElementSpecFragment(
  result: ReturnType<typeof parseMarkVSpec>,
  heading: string,
  content: string,
  sectionProse: ReturnType<typeof parseMarkVSpec>["sectionProse"] = [],
  headingLevel: 3 | 5 = 3,
  emptyWhenRepeatedHidden = false
): string {
  const headingTag = headingLevel === 5 ? renderStateScreenSubheading(heading) : `<h3>${escapeHtml(heading)}</h3>`;
  const body = headingLevel === 5 ? demoteStateScreenDetailHeadings(content) : content;
  return `<div class="element-spec-fragment" data-mm-render-key="elements:list"${sourceAnchorAttributesForSection(result, "Elements")}${repeatedHiddenEmptyAttr(emptyWhenRepeatedHidden)}>
    ${headingTag}
    ${renderSectionOverview(result, sectionProse)}
    ${body}
    ${renderSectionNotes(result, sectionProse)}
  </div>`;
}

function renderActionSpecFragment(
  result: ReturnType<typeof parseMarkVSpec>,
  heading: string,
  content: string,
  sectionProse: ReturnType<typeof parseMarkVSpec>["sectionProse"] = [],
  headingLevel: 3 | 5 = 3,
  emptyWhenRepeatedHidden = false
): string {
  const headingTag = headingLevel === 5 ? renderStateScreenSubheading(heading) : `<h3>${escapeHtml(heading)}</h3>`;
  return `<div class="action-spec-fragment"${sourceAnchorAttributesForSection(result, "Actions")}${repeatedHiddenEmptyAttr(emptyWhenRepeatedHidden)}>
    ${headingTag}
    ${renderSectionOverview(result, sectionProse)}
    ${content}
    ${renderSectionNotes(result, sectionProse)}
  </div>`;
}

function renderFormGroupsSpecFragment(
  result: ReturnType<typeof parseMarkVSpec>,
  formGroups: ReturnType<typeof parseMarkVSpec>["formGroups"],
  markdownResult: ReturnType<typeof parseMarkVSpec> = result
): string {
  if (formGroups.length === 0) {
    return "";
  }
  const showOverview = formGroups.some((formGroup) => (formGroup.overview?.length ?? 0) > 0);
  const showNotes = formGroups.some((formGroup) => (formGroup.notes?.length ?? 0) > 0);

  return `<div class="form-group-spec-fragment" data-mm-render-key="form-groups:list">
    ${renderLocalizedTable(result,
      [
        markerIdHeader(result),
        ...(showOverview ? [label(result, "overview")] : []),
        label(result, "fields"),
        label(result, "submit"),
        ...(showNotes ? [label(result, "notes")] : [])
      ],
      formGroups.map((formGroup) => [
        referenceForDetailId(result, formGroup.id),
        ...(showOverview ? [renderEntityOverview(markdownResult, formGroup.overview)] : []),
        formGroup.fields.length > 0 ? `<ul class="spec-list">${formGroup.fields.map((field) => `<li>${referenceForDetailId(result, field.elementId)}</li>`).join("")}</ul>` : "",
        formGroup.submit ? referenceForDetailId(result, formGroup.submit.actionId) : "",
        ...(showNotes ? [renderEntityNotes(markdownResult, formGroup.notes)] : [])
      ])
    )}
  </div>`;
}

function markerIdHeader(result: ReturnType<typeof parseMarkVSpec>): string {
  return `${label(result, "marker")}/${label(result, "id")}`;
}

function renderLayoutSpecFragment(
  result: ReturnType<typeof parseMarkVSpec>,
  heading: string,
  content: string,
  headingLevel: 3 | 5 = 3,
  emptyWhenRepeatedHidden = false
): string {
  const headingTag = headingLevel === 5 ? renderStateScreenSubheading(heading) : `<h3>${escapeHtml(heading)}</h3>`;
  return `<div class="layout-spec-fragment" data-mm-render-key="layouts:list"${sourceAnchorAttributesForSection(result, "Layout")}${repeatedHiddenEmptyAttr(emptyWhenRepeatedHidden)}>
    ${headingTag}
    ${content}
  </div>`;
}

function renderScreenSpec(result: ReturnType<typeof parseMarkVSpec>): string {
  const screen = result.screen;
  const latestHistory = latestHistoryBasicInfo(result.historyEntries);
  const facts = ([
    [label(result, "route"), screen.route ?? ""],
    [label(result, "version"), latestHistory?.version ?? ""],
    [label(result, "date"), latestHistory?.date ?? ""],
    [label(result, "author"), latestHistory?.author ?? ""]
  ] satisfies Array<[string, string]>).filter(([, value]) => value.trim().length > 0);
  const references = renderScreenReferences(result);
  const otherMetadata = renderScreenOtherMetadata(result);

  const description = screen.description ? renderMarkdownSectionContent(result, screen.description.split(/\r?\n/u)) : "";
  return `<section class="doc-section screen-spec-section"${sourceAnchorAttributesForScreen(result)}>
    ${renderDocumentSummary(screen, label(result, screen.type ?? "screen"), description)}
    ${facts.length > 0 ? `<section class="screen-meta-block"><h3>${label(result, "basicInfo")}</h3>${renderDefinitionList(facts)}</section>` : ""}
    ${references}
    ${otherMetadata}
  </section>`;
}

function renderScreenReferences(result: ReturnType<typeof parseMarkVSpec>): string {
  const screen = result.screen;
  const referenceInfo = documentReferencePathsByResult.get(result);
  const templateRows = screen.template
    ? [[screen.template, referenceInfo?.templates.get(screen.template) ?? fallbackDocumentReferenceInfo(screen.templateSrc ?? "")] as [string, DocumentReferenceInfo]]
    : [];
  const partialRows = Object.entries(screen.references.partials)
    .map(([partialId, path]) => [partialId, referenceInfo?.partials.get(partialId) ?? fallbackDocumentReferenceInfo(path)] as [string, DocumentReferenceInfo]);

  if (templateRows.length === 0 && partialRows.length === 0) {
    return "";
  }

  const rows = [
    ...referenceRows(result, label(result, "templateReference"), templateRows),
    ...referenceRows(result, label(result, "partialReferences"), partialRows)
  ];

  return `<section class="screen-meta-block screen-references">
    <h3>${label(result, "references")}</h3>
    ${renderLocalizedTable(result, [label(result, "kind"), label(result, "id"), label(result, "title"), label(result, "status")], rows)}
  </section>`;
}

function referenceRows(
  result: ReturnType<typeof parseMarkVSpec>,
  kind: string,
  references: Array<[string, DocumentReferenceInfo]>
): string[][] {
  return references.map(([referenceId, info]) => renderReferenceRow(result, kind, referenceId, info));
}

function fallbackDocumentReferenceInfo(path: string | undefined): DocumentReferenceInfo {
  return path ? { path, displayPath: path } : {};
}

function renderReferenceRow(
  result: ReturnType<typeof parseMarkVSpec>,
  kind: string,
  referenceId: string,
  info: DocumentReferenceInfo
): string[] {
  const title = info.title ? `<span class="screen-reference-title">${text(info.title)}</span>` : `<span class="spec-muted">${label(result, "none")}</span>`;
  const status = info.status ? `<span class="screen-reference-status">${text(referenceStatusLabel(result, info.status))}</span>` : `<span class="spec-muted">${label(result, "none")}</span>`;
  const path = info.pdfPath ? `<br>${code(info.pdfPath)}` : "";
  return [text(kind), renderDocumentReference(referenceId, info.path) + path, title, status];
}

function referenceStatusLabel(result: ReturnType<typeof parseMarkVSpec>, status: string): string {
  switch (status) {
    case "id mismatch":
      return label(result, "statusIdMismatch");
    case "loaded":
      return label(result, "loaded");
    case "missing":
      return label(result, "missing");
    case "wrong type":
      return label(result, "statusWrongType");
    default:
      return status;
  }
}

function renderDocumentReference(referenceId: string, path: string | undefined): string {
  if (!path) {
    return renderDocumentRefId(referenceId);
  }

  return `<a href="${escapeHtml(referenceHref(path))}" class="mm-reference-link" data-mm-open-reference="${escapeHtml(referenceId)}" data-mm-reference-path="${escapeHtml(path)}">${renderDocumentRefId(referenceId)}</a>`;
}

function renderScreenOtherMetadata(result: ReturnType<typeof parseMarkVSpec>): string {
  const standardKeys = new Set([
    "id",
    "type",
    "title",
    "template",
    "locale",
    "route",
    "owner",
    "viewport",
    "status",
    "default-state",
    "default state"
  ]);
  const rows = Object.entries(result.screen.frontMatter)
    .filter(([key, value]) => !standardKeys.has(key) && value.trim().length > 0);
  if (rows.length === 0) {
    return "";
  }

  return `<section class="screen-meta-block">
    <h3>${label(result, "otherMetadata")}</h3>
    ${renderDefinitionList(rows)}
  </section>`;
}

function renderDefinitionList(rows: Array<[string, string]>): string {
  return `<dl class="screen-definition-list">${rows.map(([key, value]) => `<div><dt>${text(key)}</dt><dd>${text(value)}</dd></div>`).join("")}</dl>`;
}

function referenceHref(path: string): string {
  return pathToFileURL(path).href;
}

function renderDefaultAlways(result: ReturnType<typeof parseMarkVSpec>): string {
  return `<span class="spec-default-always">${text(label(result, "always"))}</span>`;
}

function renderDisplayContentValue(result: ReturnType<typeof parseMarkVSpec>, element: ParsedElement, value: string, sections?: Array<{ title: string; rows: string[] }>, sampleRowsRef?: DisplayContentSpecSampleRowsRef): string {
  if (sampleRowsRef) {
    return `${text(value)}: ${renderSampleRowsRef(result, element, sampleRowsRef)}`;
  }
  if (sections && sections.length > 0) {
    return renderSpecSections(sections.map((section) => ({
      title: section.title,
      rows: section.rows.map((row) => renderExpressionTokens(row))
    })));
  }
  if (hasOpaqueExpression(value)) {
    return renderExpressionTokens(value);
  }
  const summary = displaySummaryForElement(element);
  return isElementDisplaySampleValue(element, value)
    ? renderSemanticChip(value, summary.tone)
    : text(value);
}

function renderSampleRowsRef(result: ReturnType<typeof parseMarkVSpec>, element: ParsedElement, sampleRowsRef: DisplayContentSpecSampleRowsRef): string {
  const summary = displaySummaryForElement(element);
  const ref = renderEntityRefChip({
    id: sampleRowsRef.elementId,
    category: "element",
    marker: summary.marker || sampleRowsRef.elementId,
    label: element.id,
    href: sampleRowsRef.anchorId ? `#${sampleRowsRef.anchorId}` : undefined,
    sourceAnchorAttributes: sourceAnchorAttributesForId(result, sampleRowsRef.elementId)
  });
  return prependHtmlInsideFirstTag(ref, renderPreviewIcon("table"));
}

function renderActionableElementsTable(
  result: ReturnType<typeof parseMarkVSpec>,
  elements: ParsedElement[]
): string {
  return renderLocalizedTable(result,
    [label(result, "marker"), label(result, "type"), `${label(result, "view")} / ${label(result, "value")}`, label(result, "triggeredActions"), label(result, "state")],
    elements.map((element) => [
      markerBadgeForId(result, element.id),
      text(element.type),
      renderActionableDisplayValue(result, element),
      renderElementActionReferences(result, element),
      renderActionableElementState(result, element)
    ])
  );
}

function renderFeedbackElementsTable(
  result: ReturnType<typeof parseMarkVSpec>,
  elements: ParsedElement[]
): string {
  return renderLocalizedTable(result,
    [label(result, "marker"), label(result, "type"), `${label(result, "view")} / ${label(result, "value")}`, label(result, "tone"), label(result, "state")],
    elements.map((element) => [
      markerBadgeForId(result, element.id),
      renderElementTypeSummary(element),
      renderElementDisplayValue(result, element),
      renderToneSummary(element),
      renderContentElementState(result, element)
    ])
  );
}

function renderContentElementsTable(
  result: ReturnType<typeof parseMarkVSpec>,
  elements: ParsedElement[]
): string {
  return renderLocalizedTable(result,
    [label(result, "marker"), label(result, "type"), `${label(result, "view")} / ${label(result, "value")}`, label(result, "state"), label(result, "notes")],
    elements.map((element) => [
      markerBadgeForId(result, element.id),
      text(element.type),
      renderElementDisplayValue(result, element),
      renderContentElementState(result, element),
      renderContentElementNotes(element)
    ])
  );
}

function isActionableElement(type: string): boolean {
  return ["Button", "Link"].includes(type);
}

function isFeedbackElement(type: string): boolean {
  return ["Banner", "Badge", "Spinner", "Dialog", "Popover", "Tooltip"].includes(type);
}

function isContentElement(type: string): boolean {
  return ["Heading", "Paragraph", "Text", "Image", "Icon", "List", "Table", "Accordion", "Disclosure", "ActionMenu"].includes(type);
}

function renderActionPartialUpdates(
  result: ReturnType<typeof parseMarkVSpec>,
  action: ReturnType<typeof parseMarkVSpec>["actions"][number]
): string {
  const rows = partialUpdateRowsForAction(result, action, true);
  return rows.length > 0
    ? renderLocalizedTable(result, [label(result, "case"), label(result, "target"), label(result, "fragmentContent")], rows)
    : "";
}

function partialUpdateRowsForAction(
  result: ReturnType<typeof parseMarkVSpec>,
  action: ReturnType<typeof parseMarkVSpec>["actions"][number],
  detailedReferences = false
): string[][] {
  const rows: string[][] = [];

  if (hasUpdateEffect(action)) {
    rows.push(partialUpdateRow(result, "", action, detailedReferences));
  }

  for (const step of action.processSteps) {
    if (hasUpdateEffect(step)) {
      rows.push(partialUpdateRow(result, `process: ${step.name}`, step, detailedReferences));
    }

    for (const outcome of step.outcomes) {
      if (hasUpdateEffect(outcome)) {
        rows.push(partialUpdateRow(result, `process: ${step.name} / ${outcome.result}`, outcome, detailedReferences));
      }
    }
  }

  for (const outcome of action.outcomes) {
    if (hasUpdateEffect(outcome)) {
      rows.push(partialUpdateRow(result, outcome.result, outcome, detailedReferences));
    }
  }

  return rows;
}

function partialUpdateRow(
  result: ReturnType<typeof parseMarkVSpec>,
  caseName: string,
  update: PartialUpdateEffect,
  detailedReferences = false
): string[] {
  return [
    text(caseName),
    detailedReferences ? referenceForDetailId(result, update.target) : referenceForId(result, update.target, "target"),
    renderPartialUpdateContent(result, update)
  ];
}

interface PartialUpdateEffect {
  request?: { method: string; path: string };
  target?: string;
  mode?: string;
  fragment?: string;
  content?: string;
  sideEffects?: string[];
}

function hasUpdateEffect(effect: PartialUpdateEffect): boolean {
  return Boolean(effect.target || effect.mode || effect.fragment || effect.content);
}

function renderPartialUpdateContent(result: ReturnType<typeof parseMarkVSpec>, update: PartialUpdateEffect): string {
  const items = [
    update.fragment ? `${escapeHtml(label(result, "processFragment"))} ${text(update.fragment)}` : "",
    update.content ? `${escapeHtml(label(result, "processContent"))} ${text(update.content)}` : "",
    update.mode ? `${escapeHtml(label(result, "processMode"))} ${text(update.mode)}` : ""
  ].filter(Boolean);

  return renderDetailList(result, items, update.sideEffects ?? []);
}

function renderActionDetailsSpec(
  result: ReturnType<typeof parseMarkVSpec>,
  markdownResult: ReturnType<typeof parseMarkVSpec>,
  composed: ReturnType<typeof parseMarkVSpec>,
  { pdf = false, processSourceLinks = false }: DesignDocumentOptions,
  fieldValidationTrace: FieldValidationTrace,
  views: readonly StateScreenReadModel[]
): string {
  const sectionProse = pdf ? sectionProseForKind(result, "Actions") : [];
  const trace = buildRequestSupersessionTrace(composed, {
    partialPreviews: partialPreviewsForResult(composed)
  });
  const supersession = createRequestSupersessionPresenter(trace, result.actions, rendererMessagesForResult(result),
    pdf ? undefined : sourceAnchorAttributesForProcess, processSourceLinks);
  const rowDetails = createRowActionDetailsPresenter(composed, views, rendererMessagesForResult(result), escapeHtml);
  const cards = result.actions.map((action) => renderActionDetail(result, action, markdownResult, pdf, supersession, fieldValidationTrace, rowDetails)).join("");
  return `<section class="doc-section"${sourceAnchorAttributesForSection(result, "Actions")}>
    <h2>${label(result, "actionDetails")}</h2>
    ${renderSectionOverview(markdownResult, sectionProse)}${cards ? `<div class="action-detail-list">${cards}</div>` : `<p class="spec-empty">${label(result, "none")}</p>`}${renderSectionNotes(markdownResult, sectionProse)}
  </section>`;
}

function renderStateFlowSpec(result: ReturnType<typeof parseMarkVSpec>): string {
  const diagram = renderMermaidStateDiagram(result, rendererMessagesForResult(result));
  if (!diagram) {
    return "";
  }
  const tableReference = label(result, "stateTransitionTableReference");
  return `<section class="doc-section state-flow-section">
    <h2>${label(result, "stateFlow")}</h2>
    <div class="state-flow-diagram">
      <a class="state-flow-table-link" href="#state-transition-table" aria-label="${text(tableReference)}" title="${text(tableReference)}"><span class="state-flow-table-link-icon" aria-hidden="true"></span><span class="state-flow-table-link-label">${text(tableReference)}</span></a>
      <pre class="mermaid-source" data-mermaid-source><code class="language-mermaid">${escapeHtml(diagram)}</code></pre>
      <div class="mermaid-placeholder" data-mermaid-placeholder>${label(result, "mermaidRendering")}</div>
    </div>
  </section>`;
}

function renderActionTransitionsSpec(result: ReturnType<typeof parseMarkVSpec>, markdownResult: ReturnType<typeof parseMarkVSpec> = result): string {
  const sectionProse = sectionProseForKind(result, "States");
  const stateNames = orderedTransitionStateNames(result);
  const matrixStateNames = stateNames;
  const cellEvents = new Map<string, string[]>();

  for (const action of result.actions) {
    for (const transition of action.transitions) {
      if (isTerminalTransitionTarget(transition.to)) {
        continue;
      }

      const key = transitionMatrixKey(transition.from, transition.to);
      const events = cellEvents.get(key) ?? [];
      events.push(renderTransitionMatrixEvent(result, action, transition));
      cellEvents.set(key, events);
    }
  }

  const rows = matrixStateNames.map((from) => [
    renderStateLabel(from),
    ...matrixStateNames.map((to) => renderTransitionMatrixCell(cellEvents.get(transitionMatrixKey(from, to))))
  ]);

  return `<section class="doc-section" id="state-transition-table">
    <h2>${label(result, "actionTransitions")}</h2>
    <div class="transition-by-source">${matrixStateNames.map(from => {
      const entries = matrixStateNames.flatMap(to => {
        const events = cellEvents.get(transitionMatrixKey(from, to));
        return events ? [`<li>→ ${renderStateLabel(to)} ${renderTransitionMatrixCell(events)}</li>`] : [];
      });
      return entries.length ? `<details><summary>${label(result, "from")} ${renderStateLabel(from)}</summary><ul>${entries.join("")}</ul></details>` : "";
    }).join("")}</div>
    ${renderSectionOverview(markdownResult, sectionProse)}
    ${renderTransitionMatrixTable(result, matrixStateNames, rows)}
    ${renderStateTransitionNotes(result, sectionProse, markdownResult)}
  </section>`;
}

function renderTransitionMatrixTable(
  result: ReturnType<typeof parseMarkVSpec>,
  stateNames: string[],
  rows: Array<Array<string | undefined>>
): string {
  if (rows.length === 0) {
    return `<p class="spec-empty">${label(result, "none")}</p>`;
  }

  const headers = [
    `<th class="state-transition-axis-cell" scope="col" aria-label="${text(label(result, "stateTransitionAxisDescription"))}"><span class="state-transition-axis-labels" aria-hidden="true"><span class="from">${label(result, "from")}</span><span class="to">${label(result, "to")}</span></span></th>`,
    ...stateNames.map((state) => `<th>${renderStateLabel(state)}</th>`)
  ].join("");
  return `<div class="spec-table-wrap"><table class="spec-table state-transition-matrix"><thead><tr>${headers}</tr></thead><tbody>${rows.map((row) => `<tr>${row.map((cell, index) => index === 0 ? `<th scope="row">${renderTableMatrixCell(cell)}</th>` : `<td>${renderTableMatrixCell(cell)}</td>`).join("")}</tr>`).join("")}</tbody></table></div>`;
}

function renderStateTransitionNotes(
  result: ReturnType<typeof parseMarkVSpec>,
  sectionProse: ReturnType<typeof parseMarkVSpec>["sectionProse"],
  markdownResult: ReturnType<typeof parseMarkVSpec> = result
): string {
  const notes = renderSectionNotes(markdownResult, sectionProse);
  return notes ? `<h3 class="state-transition-context-heading">${label(result, "stateTransitionNotes")}</h3>${notes}` : "";
}

function renderTableMatrixCell(cell: string | undefined): string {
  return cell && cell.trim().length > 0 ? cell : "-";
}

function orderedTransitionStateNames(result: ReturnType<typeof parseMarkVSpec>): string[] {
  const states = result.states.map((state) => state.name);
  const known = new Set(states);
  for (const action of result.actions) {
    for (const transition of action.transitions) {
      if (!known.has(transition.from)) {
        states.push(transition.from);
        known.add(transition.from);
      }
      if (!isTerminalTransitionTarget(transition.to) && !known.has(transition.to)) {
        states.push(transition.to);
        known.add(transition.to);
      }
    }
  }
  return states;
}

function transitionMatrixKey(from: string, to: string): string {
  return `${from}\u001f${to}`;
}

function renderTransitionMatrixCell(events: string[] | undefined): string {
  if (!events || events.length === 0) {
    return "";
  }
  return events.length === 1 ? events[0] ?? "" : `<ul class="spec-list">${events.map((event) => `<li>${event}</li>`).join("")}</ul>`;
}

function renderTransitionMatrixEvent(
  result: ReturnType<typeof parseMarkVSpec>,
  action: ReturnType<typeof parseMarkVSpec>["actions"][number],
  transition: ReturnType<typeof parseMarkVSpec>["actions"][number]["transitions"][number]
): string {
  const actionReference = referenceForDetailId(result, action.id);
  const notes = [
    isDocumentLifecycleTrigger(action.triggeredBy) ? text(action.triggeredBy) : "",
    transition.result ? text(transition.result) : "",
    renderTransitionOriginChainText(result, action, transition)
  ].filter(Boolean);
  return `${actionReference}${notes.map((note) => `<div class="mm-ref-chip-note">${note}</div>`).join("")}`;
}

function renderScreenTransitionsSpec(result: ReturnType<typeof parseMarkVSpec>): string {
  const rows = result.actions.flatMap((action) => action.transitions
    .filter((transition) => isTerminalTransitionTarget(transition.to))
    .map((transition) => {
      const multiple = multipleResponseSources(action).length > 0;
      const repeated = transition.result && action.processSteps.filter(step =>
        step.outcomes.some(outcome => outcome.result === transition.result)).length > 1;
      const { caseRef, sources } = transitionResponseContext(result, action, transition);
      // The case describes the result of a step, never its trigger. A later
      // step can navigate without receiving any response of its own.
      let origin = "-";
      if (!multiple) {
        origin = actionTriggerLabels(action).map(trigger => renderTrigger(result, trigger)).join("<br>");
      } else if (sources.length) {
        origin = `${escapeHtml(label(result, "responseSource"))}:<br>${sources.map(escapeHtml).join("<br>")}`;
      }
      return [
        origin,
        renderScreenTransitionAction(result, action, transition.result, multiple || repeated ? caseRef : ""),
        renderStateLabel(transition.from),
        renderScreenTransitionTarget(result, transition.to),
        renderScreenTransitionParams(result, action, transition)
      ];
    }));

  return `<section class="doc-section">
    <h2>${label(result, "screenTransitions")}</h2>
    ${renderLocalizedTable(result, [label(result, "trigger"), label(result, "action"), label(result, "from"), label(result, "to"), label(result, "params")], rows)}
  </section>`;
}

function renderScreenTransitionAction(
  result: ReturnType<typeof parseMarkVSpec>,
  action: ReturnType<typeof parseMarkVSpec>["actions"][number],
  resultName: string | undefined,
  caseRef: string
): string {
  const actionRef = referenceForDetailId(result, action.id);
  if (!resultName) {
    return actionRef;
  }
  const address = caseRef ? `<div class="mm-ref-chip-note">${escapeHtml(caseRef)}</div>` : "";
  return `${actionRef}<ul class="spec-list"><li>${label(result, "case")}: ${renderResultLabel(resultName)}${address}</li></ul>`;
}

function renderScreenTransitionTarget(result: ReturnType<typeof parseMarkVSpec>, target: string): string {
  const kind = screenTransitionTargetKind(result, target);
  return `${text(kind)} ${renderNavigationTarget(target)}`;
}

function screenTransitionTargetKind(result: ReturnType<typeof parseMarkVSpec>, target: string): string {
  if (target.startsWith("SCR-")) {
    return label(result, "screen").toLowerCase();
  }

  if (target.startsWith("/")) {
    return label(result, "route").toLowerCase();
  }

  return label(result, "url");
}

function renderScreenTransitionParams(
  result: ReturnType<typeof parseMarkVSpec>,
  action: ReturnType<typeof parseMarkVSpec>["actions"][number],
  transition: ReturnType<typeof parseMarkVSpec>["actions"][number]["transitions"][number]
): string {
  const outcome = transition.result ? findActionOutcomeForTransition(action, transition) : undefined;
  return renderRouteParams(result, outcome?.routeParams ?? action.routeParams, true);
}

function findActionOutcomeForTransition(
  action: ReturnType<typeof parseMarkVSpec>["actions"][number],
  transition: ReturnType<typeof parseMarkVSpec>["actions"][number]["transitions"][number]
): ReturnType<typeof parseMarkVSpec>["actions"][number]["outcomes"][number] | ReturnType<typeof parseMarkVSpec>["actions"][number]["processSteps"][number]["outcomes"][number] | undefined {
  return [
    ...action.outcomes,
    ...action.processSteps.flatMap((step) => step.outcomes)
  ].find((outcome) => isOutcomeForTransition(outcome, transition));
}

function isTerminalTransitionTarget(target: string): boolean {
  return target.startsWith("SCR-") || target.startsWith("/") || /^https?:\/\//.test(target);
}

function renderStatesSpec(result: ReturnType<typeof parseMarkVSpec>, markdownResult: ReturnType<typeof parseMarkVSpec> = result): string {
  const sectionProse = sectionProseForKind(result, "States");
  return `<section class="doc-section"${sourceAnchorAttributesForSection(result, "States")}>
    <h2>${label(result, "states")}</h2>
    ${renderSectionOverview(markdownResult, sectionProse)}
    ${renderLocalizedTable(result,
      [label(result, "state"), label(result, "initial"), label(result, "description")],
      result.states.map((state) => [renderStateLabel(state.name), state.initial ? text(label(result, "requiredYes")) : "-", text(state.message)])
    )}
  </section>`;
}

function renderHistorySpec(result: ReturnType<typeof parseMarkVSpec>): string {
  const sectionProse = result.sectionProse.filter((candidate) => candidate.kind === "History");
  if (result.historyEntries.length === 0 && sectionProse.length === 0) {
    return "";
  }

  const fields = effectiveHistoryFields(result.historyFields);
  const headers = ["Version", ...fields.map((field) => field.label), "Changes"];
  const rows = result.historyEntries.map((entry) => [
    text(entry.version),
    ...fields.map((field) => text(entry.fields[field.key] ?? "")),
    renderMarkdownSectionContent(result, entry.bodyLines)
  ]);

  return `<section class="doc-section history-section">
    <h2>${label(result, "history")}</h2>
    ${renderEntityOverview(result, joinProseLineGroups(sectionProse.map((candidate) => candidate.overview)))}
    ${result.historyEntries.length > 0 ? renderLocalizedTable(result, headers, rows) : `<p class="spec-empty">${label(result, "none")}</p>`}
    ${renderEntityNotes(result, joinProseLineGroups(sectionProse.map((candidate) => candidate.notes)))}
  </section>`;
}

function sectionProseForKind(result: ReturnType<typeof parseMarkVSpec>, kind: string): ReturnType<typeof parseMarkVSpec>["sectionProse"] {
  return result.sectionProse.filter((candidate) => candidate.kind === kind);
}

function renderSectionOverview(result: ReturnType<typeof parseMarkVSpec>, sectionProse: ReturnType<typeof parseMarkVSpec>["sectionProse"]): string {
  return renderEntityOverview(result, joinProseLineGroups(sectionProse.map((candidate) => candidate.overview)));
}

function renderSectionNotes(result: ReturnType<typeof parseMarkVSpec>, sectionProse: ReturnType<typeof parseMarkVSpec>["sectionProse"]): string {
  return renderEntityNotes(result, joinProseLineGroups(sectionProse.map((candidate) => candidate.notes)));
}

function renderNotesSpec(result: ReturnType<typeof parseMarkVSpec>): string {
  if (result.notes.length > 0) {
    return result.notes.map((note) => renderNoteSection(result, note)).join("");
  }

  return "";
}

function renderNoteSection(result: ReturnType<typeof parseMarkVSpec>, note: ReturnType<typeof parseMarkVSpec>["notes"][number]): string {
  const content = renderMarkdownSectionContent(result, trimNoteLines(note.lines));
  return `<section class="doc-section note-section">
    <h2>${text(note.title)} <span class="note-line">line ${note.line}</span></h2>
    ${content || `<p class="spec-empty">${label(result, "none")}</p>`}
  </section>`;
}

function renderDiagnosticsSpec(result: ReturnType<typeof parseMarkVSpec>): string {
  return `<section class="doc-section">
    <h2>${label(result, "diagnostics")}</h2>
    ${renderLocalizedTable(result,
      [label(result, "severity"), label(result, "line"), label(result, "message")],
      result.diagnostics.map((diagnostic) => [
        renderDiagnosticSeverity(diagnostic.severity),
        text([diagnostic.sourcePath?.split(/[\\/]/u).at(-1), diagnostic.line].filter(Boolean).join(":")),
        text(renderDiagnosticMessageForLocale(diagnostic, result.screen.locale))
      ])
    )}
  </section>`;
}

function renderDiagnosticSeverity(severity: string): string {
  if (severity === "error") {
    return `<span class="mm-diagnostic-severity mm-diagnostic-severity-error">${renderPreviewIcon("circle-x")}${text(severity)}</span>`;
  }
  if (severity === "warning") {
    return `<span class="mm-diagnostic-severity mm-diagnostic-severity-warning">${renderPreviewIcon("triangle-alert")}${text(severity)}</span>`;
  }
  if (severity === "info") {
    return `<span class="mm-diagnostic-severity mm-diagnostic-severity-info">${renderPreviewIcon("info")}${text(severity)}</span>`;
  }
  return text(severity);
}

function renderConditionList(result: ReturnType<typeof parseMarkVSpec>, groups: Array<[string, string[]]>): string {
  const items = groups.flatMap(([label, conditions]) => conditions.map((condition) => `<li>${escapeHtml(conditionLabel(result, label))}: ${renderCondition(result, condition)}</li>`));
  return items.length > 0 ? `<ul class="spec-list">${items.join("")}</ul>` : "";
}

function specSectionTitle(value: string): string {
  return /^[a-z]/u.test(value) ? `${value.charAt(0).toUpperCase()}${value.slice(1)}` : value;
}

function renderCondition(result: ReturnType<typeof parseMarkVSpec>, condition: string): string {
  return renderSourceWithReferences(result, condition, false);
}

function renderDetailCondition(result: ReturnType<typeof parseMarkVSpec>, condition: string): string {
  return renderSourceWithReferences(result, condition, true);
}

function renderTrigger(result: ReturnType<typeof parseMarkVSpec>, trigger: string | undefined): string {
  if (!trigger) {
    return "";
  }

  const match = /^((?:E|A)-[\p{L}\p{N}-]+)\.([A-Za-z][A-Za-z0-9_-]*)$/u.exec(trigger);
  if (!match) {
    return renderTriggerLabel(trigger);
  }

  const reference = referenceForId(result, match[1], match[1].startsWith("A-") ? "action" : "element");
  return `${reference || code(match[1])}.${escapeHtml(match[2])}`;
}

function actionDetailReference(result: ReturnType<typeof parseMarkVSpec>, id: string): string {
  return id.startsWith("E-") ? referenceChipForId(result, id, true, false, true) : referenceForDetailId(result, id);
}

function renderActionDetailTrigger(result: ReturnType<typeof parseMarkVSpec>, trigger: string | undefined): string {
  if (!trigger) {
    return "";
  }

  const match = /^((?:E|A)-[\p{L}\p{N}-]+)\.([A-Za-z][A-Za-z0-9_-]*)$/u.exec(trigger);
  if (!match) {
    return renderTriggerLabel(trigger);
  }

  return `${actionDetailReference(result, match[1])}.${escapeHtml(match[2])}`;
}

function renderDocLabel(value: string, kind: "state" | "trigger" | "result", extraClass = ""): string {
  const classes = ["mm-doc-label", `mm-doc-label-${kind}`, extraClass].filter(Boolean).join(" ");
  return `<code class="${classes}">${escapeHtml(value)}</code>`;
}

function renderStateLabel(value: string, extraClass = ""): string {
  return renderDocLabel(value, "state", extraClass);
}

function renderTriggerLabel(value: string): string {
  return renderDocLabel(value, "trigger");
}

function renderResultLabel(value: string | undefined): string {
  return value ? renderDocLabel(value, "result") : text("-");
}

function renderTransitionTarget(result: ReturnType<typeof parseMarkVSpec>, target: string): string {
  const marker = markerBadgeForId(result, target);
  if (marker) {
    return marker;
  }

  return isTerminalTransitionTarget(target) ? renderNavigationTarget(target) : isInternalId(target) ? code(target) : text(target);
}

function renderStateTransitionTarget(result: ReturnType<typeof parseMarkVSpec>, target: string): string {
  if (isTerminalTransitionTarget(target)) {
    return renderNavigationTarget(target);
  }
  const marker = markerBadgeForId(result, target);
  return marker || renderStateLabel(target);
}

function renderActionRequest(action: { request?: { method: string; path: string } }): string {
  return action.request ? `${escapeHtml(action.request.method)} ${escapeHtml(action.request.path)}` : "";
}

function renderRouteParams(
  result: ReturnType<typeof parseMarkVSpec>,
  params: ReturnType<typeof parseMarkVSpec>["actions"][number]["routeParams"],
  detailedReferences = false
): string {
  return renderParams(result, params, detailedReferences);
}

function renderParams(
  result: ReturnType<typeof parseMarkVSpec>,
  params: Array<{ name: string; source: string }>,
  detailedReferences = false
): string {
  if (params.length === 0) {
    return "";
  }

  return `<ul>${params.map((param) => `<li>${escapeHtml(param.name)}: ${detailedReferences ? renderDetailParamSource(result, param.source) : renderParamSource(result, param.source)}</li>`).join("")}</ul>`;
}

function renderParamSource(result: ReturnType<typeof parseMarkVSpec>, source: string): string {
  return renderSourceWithReferences(result, source, false);
}

function renderDetailParamSource(result: ReturnType<typeof parseMarkVSpec>, source: string): string {
  return renderSourceWithReferences(result, source, true);
}

function renderSourceWithReferences(result: ReturnType<typeof parseMarkVSpec>, source: string, detailedReferences: boolean): string {
  return source.split(/(\$\{[^}]+\})/gu).map((part) => {
    if (!part) {
      return "";
    }
    if (isOpaqueExpressionSource(part)) {
      return renderInlineToken(part);
    }
    return escapeHtml(part).replace(/(^|[^\p{L}\p{N}-])((?:ERR|L|E|F|A|R|V)-[\p{L}\p{N}-]+)/gu, (_match, prefix: string, id: string) => {
      const reference = detailedReferences
        ? referenceForDetailId(result, id)
        : id.startsWith("ERR-") || id.startsWith("F-") || id.startsWith("V-") || id.startsWith("R-")
          ? referenceChipForId(result, id) || renderDetailRefId(id)
          : markerBadgeForId(result, id) || renderDetailRefId(id);
      return `${prefix}${reference}`;
    });
  }).join("");
}

function renderExpressionTokens(source: string): string {
  return source.split(/(\$\{[^}]+\})/gu).map((part) => isOpaqueExpressionSource(part) ? renderInlineToken(part) : text(part)).join("");
}

function renderInlineToken(value: string): string {
  return `<span class="mm-inline-token">${escapeHtml(value)}</span>`;
}

function renderResponses(responses: ReturnType<typeof parseMarkVSpec>["actions"][number]["responses"]): string {
  if (responses.length === 0) {
    return "";
  }

  return `<ul>${responses.map((response) => `<li>${renderResultLabel(response.result)}: ${text(response.definition)}</li>`).join("")}</ul>`;
}

function renderActionDetail(
  result: ReturnType<typeof parseMarkVSpec>,
  action: ReturnType<typeof parseMarkVSpec>["actions"][number],
  markdownResult: ReturnType<typeof parseMarkVSpec>,
  pdf: boolean,
  supersession: RequestSupersessionPresenter,
  fieldValidationTrace: FieldValidationTrace,
  rowDetails: RowActionDetailsPresenter
): string {
  const rows = [
    [label(result, "overview"), renderActionOverview(markdownResult, action)],
    ...actionOriginRows(result, action).map(([key, value]) => [
      label(result, key),
      key === "trigger" || key === "responseSource" ? renderActionDetailTrigger(result, value)
        : key === "formSubmission" ? renderTriggerLabel(value) : escapeHtml(value)
    ]),
    [label(result, "actionStartState"), renderFromStates(action.fromStates)],
    [label(result, "process"), renderProcessSteps(result, action, pdf, supersession, fieldValidationTrace, rowDetails)],
    [label(result, "responses"), renderResponses(action.responses)],
    ...renderActionCaseRows(result, action),
    [label(result, "partialUpdates"), renderActionPartialUpdates(result, action)],
    [label(result, "update"), renderUpdateEffect(result, action, true)],
    [label(result, "stateChanges"), renderActionStateChangeList(result, action, pdf)],
    [label(result, "navigation"), renderActionNavigationList(result, action, pdf)],
    [label(result, "routeParameters"), renderRouteParams(result, action.routeParams, true)],
    [label(result, "notes"), renderEntityNotes(markdownResult, action.notes)]
  ].filter(([, value]) => value);

  return `<article class="action-detail"${sourceAnchorAttributesForId(result, action.id)}>
    <h3 id="${actionDetailAnchor(action.id)}">${markerBadgeForId(result, action.id, false) || renderDetailRefId(action.id)} ${text(action.name)}${pdf && action.properties.marker ? " " + code(action.id) : ""}</h3>
    <dl>${rows.map(([label, value]) => `<dt>${escapeHtml(label)}</dt><dd>${value}</dd>`).join("")}</dl>
  </article>`;
}

function renderProcessSteps(
  result: ReturnType<typeof parseMarkVSpec>,
  action: ReturnType<typeof parseMarkVSpec>["actions"][number],
  pdf: boolean,
  supersession: RequestSupersessionPresenter,
  fieldValidationTrace: FieldValidationTrace,
  rowDetails: RowActionDetailsPresenter
): string {
  const steps = action.processSteps;
  if (steps.length === 0) {
    return "";
  }

  const renderedParallelGroups = new Set<string>();
  const parent = pdf ? action.id : undefined;
  const items = steps.map((step) => {
    if (!step.parallelGroup) {
      return renderProcessStepCard(result, action, step, supersession, fieldValidationTrace, rowDetails, "root", parent);
    }
    if (renderedParallelGroups.has(step.parallelGroup)) {
      return "";
    }
    renderedParallelGroups.add(step.parallelGroup);
    const groupSteps = steps.filter((candidate) => candidate.parallelGroup === step.parallelGroup);
    return renderParallelProcessGroupCard(result, action, step.parallelGroup, groupSteps, supersession, fieldValidationTrace, rowDetails, parent);
  }).filter(Boolean);

  return `<div class="process-flow" role="list">${items.join("")}</div>`;
}

function renderParallelProcessGroupCard(
  result: ReturnType<typeof parseMarkVSpec>,
  action: ReturnType<typeof parseMarkVSpec>["actions"][number],
  groupName: string,
  steps: ReturnType<typeof parseMarkVSpec>["actions"][number]["processSteps"],
  supersession: RequestSupersessionPresenter,
  fieldValidationTrace: FieldValidationTrace,
  rowDetails: RowActionDetailsPresenter,
  parent?: string
): string {
  return `<div class="process-card process-parallel-group-card" role="listitem" data-process-group="${escapeHtml(groupName)}">
    <div class="process-card-header"><span class="process-card-title-group">${renderPreviewIcon("split")}<span class="process-card-title">${escapeHtml(label(result, "processParallelGroup"))}: ${text(groupName)}</span></span></div>
    <div class="process-parallel-children">${steps.map((step) => renderProcessStepCard(result, action, step, supersession, fieldValidationTrace, rowDetails, "child", parent)).join("")}</div>
  </div>`;
}

function renderProcessStepCard(
  result: ReturnType<typeof parseMarkVSpec>,
  action: ReturnType<typeof parseMarkVSpec>["actions"][number],
  step: ReturnType<typeof parseMarkVSpec>["actions"][number]["processSteps"][number],
  supersession: RequestSupersessionPresenter,
  fieldValidationTrace: FieldValidationTrace,
  rowDetails: RowActionDetailsPresenter,
  variant: "root" | "child" = "root",
  parent?: string
): string {
  const group = caseGroup(result, step, rendererMessagesForResult(result), escapeHtml, parent ? "print" : "preview",
    id => sourceAnchorAttributesForId(result, id));
  const detailList = renderProcessStepDetailList(result, group.detailStep, true);
  const classes = [
    "process-card",
    "process-step-card",
    variant === "child" ? "process-step-card-child" : "",
    step.resolveGroup ? "process-resolve-card" : ""
  ].filter(Boolean).join(" ");
  const resolveGroup = step.resolveGroup ? `<span class="process-card-meta">${escapeHtml(label(result, "processGroup"))} ${text(step.resolveGroup)}</span>` : "";
  const overview = renderEntityOverview(result, step.overview);
  const notes = renderEntityNotes(result, step.notes);
  return `<div class="${classes}" role="${variant === "root" ? "listitem" : "group"}"${step.resolveGroup ? ` data-resolve-group="${escapeHtml(step.resolveGroup)}"` : ""}>
    <div class="process-card-header"${group.anchor}${supersession.headingAttributes(action, step)}><span class="process-card-title-group">${renderProcessStepIcon(step)}<span class="process-card-title">${renderProcessStepLabel(step)}</span></span>${parent ? code(parent) : ""}${resolveGroup}</div>
    ${overview}
    ${renderRowStepDetails(rowDetails, step, rendererMessagesForResult(result), escapeHtml)}${detailList}
    ${renderFieldValidationSequences(fieldValidationTrace.byStep.get(step), key => label(result, key), {
      validationLink: (validation, name) => validationAnchorLink(validationDefinitionAnchor(result, validation), name),
      candidateId: line => validationCandidateAnchor(result, action, step, line)
    })}
    ${supersession.render(step)}
    ${renderDirectProcessChecks(result, group, rendererMessagesForResult(result), escapeHtml)}
    ${renderProcessCases(result, step, rendererMessagesForResult(result), {
      group,
      text: escapeHtml,
      result: renderResultLabel,
      reference: id => /^(?:R|V|ERR)-/.test(id) ? renderDetailReferences(result, [id]) : actionDetailReference(result, id),
      displayTarget: target => referenceForDisplayTarget(result, target, true),
      message: value => renderDisplayMessageReference(result, value),
      param: value => renderDetailParamSource(result, value),
      rowMatch: rowDetails.match,
      state: value => renderStateTransitionTarget(result, value),
      navigate: renderNavigationTarget,
      contentSource: detail => renderProcessStepDetail(result, detail, true),
      sideEffects: effects => effects.filter(effect => !isModelMutationSideEffect(effect))
        .map(effect => renderDetailParamSource(result, effect)).join("<br>"),
      paperParent: parent
    })}
    ${notes}
  </div>`;
}

function renderProcessStepDetailList(
  result: ReturnType<typeof parseMarkVSpec>,
  step: ReturnType<typeof parseMarkVSpec>["actions"][number]["processSteps"][number],
  detailedReferences: boolean
): string {
  const params = processParameters(step, rendererMessagesForResult(result), escapeHtml, value => renderDetailParamSource(result, value));
  const details = [
    ...step.when.map((condition) => `${escapeHtml(label(result, "processWhen"))} ${detailedReferences ? renderDetailCondition(result, condition) : renderCondition(result, condition)}`),
    ...step.skipWhen.map((condition) => `${escapeHtml(label(result, "processSkipWhen"))} ${detailedReferences ? renderDetailCondition(result, condition) : renderCondition(result, condition)}`),
    renderProcessDataDetails(result, "receive", step.receives, detailedReferences),
    ...renderProcessStepDetails(result, params.step, detailedReferences),
    params.table,
    renderProcessDataDetails(result, "result", step.results, detailedReferences),
    step.to ? `${escapeHtml(label(result, "processEffect"))} ${renderTransitionEffect(result, step.to)}` : "",
    step.display ? `${escapeHtml(label(result, "processDisplay"))} ${renderDisplayEffect(result, step.display, detailedReferences)}` : "",
    step.target ? `${escapeHtml(label(result, "processUpdate"))} ${detailedReferences ? referenceForDetailId(result, step.target) : referenceForId(result, step.target, "target")}` : "",
    step.mode ? `${escapeHtml(label(result, "processMode"))} ${text(step.mode)}` : "",
    step.fragment ? `${escapeHtml(label(result, "processFragment"))} ${text(step.fragment)}` : "",
    step.content ? `${escapeHtml(label(result, "processContent"))} ${text(step.content)}` : ""
  ].filter(Boolean);
  return renderDetailList(result, details, step.sideEffects);
}

function renderProcessStepLabel(
  step: ReturnType<typeof parseMarkVSpec>["actions"][number]["processSteps"][number]
): string {
  return step.marker ? `${renderResultLabel(step.marker)} ${text(step.name)}` : text(step.name);
}

type ProcessIconName = "circle-x" | "cog" | "merge" | "panels-top-left" | "refresh-cw" | "satellite-dish" | "square-check-big" | "unplug" | "waypoints";

function renderProcessStepIcon(
  step: ReturnType<typeof parseMarkVSpec>["actions"][number]["processSteps"][number]
): string {
  const icon = processStepIconName(step);
  return icon ? renderPreviewIcon(icon) : "";
}

function processStepIconName(
  step: ReturnType<typeof parseMarkVSpec>["actions"][number]["processSteps"][number]
): ProcessIconName | undefined {
  if (step.resolveGroup) {
    return "merge";
  }

  if (step.details.some((detail) => processDetailRoot(detail.key) === "request")) {
    return "unplug";
  }
  if (step.details.some((detail) => processDetailRoot(detail.key) === "server")) {
    return "cog";
  }
  if (step.details.some((detail) => processDetailRoot(detail.key) === "validation")) {
    return "square-check-big";
  }
  if (step.receives.length > 0 || step.details.some((detail) => detail.key === "receive" || detail.key === "response")) {
    return "satellite-dish";
  }
  if (step.display || step.target || step.mode || step.fragment || step.content) {
    return "panels-top-left";
  }
  if (step.to) {
    return isTerminalTransitionTarget(step.to) ? "waypoints" : "refresh-cw";
  }
  return undefined;
}

function renderProcessDataDetails(
  result: ReturnType<typeof parseMarkVSpec>,
  labelText: string,
  details: ReturnType<typeof parseMarkVSpec>["actions"][number]["processSteps"][number]["details"],
  detailedReferences: boolean
): string {
  if (details.length === 0) {
    return "";
  }

  if (labelText === "result" && details.every(detail => detail.key === "result")) {
    return escapeHtml(label(result, "result")) + ": " + details.map(detail =>
      detailedReferences ? renderDetailParamSource(result, detail.value) : renderParamSource(result, detail.value)).join("<br>");
  }
  const items = details.map((detail) => `<li>${renderProcessStepDetail(result, detail, detailedReferences)}</li>`).join("");
  return `${escapeHtml(processDataLabel(result, labelText))}<ul class="spec-list spec-nested-list">${items}</ul>`;
}

function processDataLabel(result: ReturnType<typeof parseMarkVSpec>, labelText: string): string {
  if (labelText === "receive") {
    return label(result, "processReceive");
  }
  if (labelText === "result") {
    return label(result, "result");
  }
  return labelText;
}

function renderProcessStepDetails(
  result: ReturnType<typeof parseMarkVSpec>,
  step: ReturnType<typeof parseMarkVSpec>["actions"][number]["processSteps"][number],
  detailedReferences: boolean
): string[] {
  const renderDetail = (detail: typeof step.details[number]) => renderProcessStepDetail(result, detail, detailedReferences);

  const requestDetail = step.details.find((detail) => processDetailRoot(detail.key) === "request");
  if (requestDetail) {
    return renderNestedProcessDetails(result, normalizeHttpRequestDetails(step.details, requestDetail), detailedReferences);
  }

  if (step.details.some((detail) => processDetailRoot(detail.key) === "server")) {
    return renderServerCallDetails(result, step, detailedReferences, renderDetail);
  }

  return renderNestedProcessDetails(result, step.details, detailedReferences);
}

function renderProcessStepDetail(
  result: ReturnType<typeof parseMarkVSpec>,
  detail: ReturnType<typeof parseMarkVSpec>["actions"][number]["processSteps"][number]["details"][number],
  detailedReferences: boolean
): string {
  const key = renderProcessDetailKey(result, detail.key, detailedReferences);
  const value = detailedReferences ? renderDetailParamSource(result, detail.value) : renderParamSource(result, detail.value);
  return `${key}: ${value}`;
}

function renderServerCallDetails(
  result: ReturnType<typeof parseMarkVSpec>,
  step: ReturnType<typeof parseMarkVSpec>["actions"][number]["processSteps"][number],
  detailedReferences: boolean,
  renderDetail: (detail: ReturnType<typeof parseMarkVSpec>["actions"][number]["processSteps"][number]["details"][number]) => string
): string[] {
  const callDetail = step.details.find((detail) => detail.key === "call" || processDetailRoot(detail.key) === "server");
  if (!callDetail) {
    return renderNestedProcessDetails(result, step.details, detailedReferences);
  }

  const parameters = step.details.filter((detail) => detail !== callDetail);
  const call = detailedReferences ? renderDetailParamSource(result, callDetail.value) : renderParamSource(result, callDetail.value);
  const nestedParams = parameters.length > 0
    ? `<ul class="spec-list spec-nested-list">${renderNestedProcessDetails(result, parameters, detailedReferences).map((detail) => `<li>${detail}</li>`).join("")}</ul>`
    : "";
  return [`${escapeHtml(label(result, "processServer"))}: ${call}${nestedParams}`];
}

function normalizeHttpRequestDetails(
  details: ReturnType<typeof parseMarkVSpec>["actions"][number]["processSteps"][number]["details"],
  requestDetail: ReturnType<typeof parseMarkVSpec>["actions"][number]["processSteps"][number]["details"][number]
): ReturnType<typeof parseMarkVSpec>["actions"][number]["processSteps"][number]["details"] {
  return details.map((detail) => {
    if (detail === requestDetail || detail.key.includes(".")) {
      return detail;
    }
    return { ...detail, key: `request.params.${detail.key}` };
  });
}

function processDetailRoot(key: string): string {
  const root = key.split(".")[0]?.trim() ?? "";
  return root === "call" ? "server" : root;
}

interface ProcessDetailNode {
  key: string;
  detail?: ReturnType<typeof parseMarkVSpec>["actions"][number]["processSteps"][number]["details"][number];
  children: ProcessDetailNode[];
}

function renderNestedProcessDetails(
  result: ReturnType<typeof parseMarkVSpec>,
  details: ReturnType<typeof parseMarkVSpec>["actions"][number]["processSteps"][number]["details"],
  detailedReferences: boolean
): string[] {
  const nodes: ProcessDetailNode[] = [];
  for (const detail of details) {
    addProcessDetailNode(nodes, detail.key.split(".").filter(Boolean), detail);
  }
  return nodes.map((node) => renderProcessDetailNode(result, node, detailedReferences));
}

function addProcessDetailNode(
  nodes: ProcessDetailNode[],
  path: string[],
  detail: ReturnType<typeof parseMarkVSpec>["actions"][number]["processSteps"][number]["details"][number]
): void {
  if (path.length === 0) {
    return;
  }

  const [key, ...children] = path;
  let node = nodes.find((candidate) => candidate.key === key);
  if (!node) {
    node = { key, children: [] };
    nodes.push(node);
  }

  if (children.length === 0) {
    node.detail = detail;
    return;
  }

  addProcessDetailNode(node.children, children, detail);
}

function renderProcessDetailNode(
  result: ReturnType<typeof parseMarkVSpec>,
  node: ProcessDetailNode,
  detailedReferences: boolean
): string {
  const key = renderProcessDetailKey(result, node.key, detailedReferences);
  const label = node.detail
    ? `${key}: ${detailedReferences ? renderDetailParamSource(result, node.detail.value) : renderParamSource(result, node.detail.value)}`
    : key;
  const children = node.children.length > 0
    ? `<ul class="spec-list spec-nested-list">${node.children.map((child) => `<li>${renderProcessDetailNode(result, child, detailedReferences)}</li>`).join("")}</ul>`
    : "";
  return `${label}${children}`;
}

function renderProcessDetailKey(result: ReturnType<typeof parseMarkVSpec>, key: string, detailedReferences: boolean): string {
  const localized = processDetailKeyLabel(result, key);
  if (localized) {
    return escapeHtml(localized);
  }
  return detailedReferences ? renderDetailParamSource(result, key) : renderParamSource(result, key);
}

function processDetailKeyLabel(result: ReturnType<typeof parseMarkVSpec>, key: string): string | undefined {
  switch (key) {
    case "request":
      return label(result, "processRequest");
    case "params":
      return label(result, "parameters");
    case "result":
      return label(result, "result");
    case "server":
      return label(result, "processServer");
    case "validation":
      return label(result, "validation");
    case "receive":
      return label(result, "processReceive");
    case "response":
      return label(result, "processResponse");
    case "call":
      return label(result, "run");
    case "group":
      return label(result, "processGroup");
    default:
      return undefined;
  }
}

function renderActionStateChangeList(
  result: ReturnType<typeof parseMarkVSpec>,
  action: ReturnType<typeof parseMarkVSpec>["actions"][number],
  pdf: boolean
): string {
  return renderActionTransitionDetails(result, action, action.transitions.filter((transition) => !isTerminalTransitionTarget(transition.to)), "state", pdf);
}

function renderActionNavigationList(
  result: ReturnType<typeof parseMarkVSpec>,
  action: ReturnType<typeof parseMarkVSpec>["actions"][number],
  pdf: boolean
): string {
  return renderActionTransitionDetails(result, action, action.transitions.filter((transition) => isTerminalTransitionTarget(transition.to)), "navigation", pdf);
}

function renderActionTransitionDetails(
  result: ReturnType<typeof parseMarkVSpec>,
  action: ReturnType<typeof parseMarkVSpec>["actions"][number],
  transitions: ReturnType<typeof parseMarkVSpec>["actions"][number]["transitions"],
  kind: "state" | "navigation",
  pdf: boolean
): string {
  if (transitions.length === 0) {
    return "";
  }

  const rows = sortActionTransitionsByState(result, transitions).map((transition) => {
    // Route parameters are already attached to their individual case below
    // the step (or to the action itself). Keep this index to transitions only.
    const originChain = renderTransitionOriginChainText(result, action, transition, true);
    const details = [
      `${label(result, "from")}: ${renderStateLabel(transition.from)}`,
      transition.result ? `${label(result, "case")}: ${renderResultLabel(transition.result)}` : "",
      `${label(result, "to")}: ${kind === "navigation" ? renderNavigationTarget(transition.to) : renderStateLabel(transition.to)}`,
      originChain
    ].filter(Boolean);
    const summary = details.join("; ");
    if (!pdf) return `<li>${summary}</li>`;
    const step = stepForTransition(action, transition);
    return step
      ? `<tr><th scope="row">${text(step.marker || step.name)}</th><td>${summary}</td></tr>`
      : `<tr><td colspan="2">${summary}</td></tr>`;
  }).join("");
  if (!pdf) return `<ul class="spec-list">${rows}</ul>`;
  const heading = label(result, kind === "state" ? "stateChanges" : "navigation");
  return `<table class="process-summary"><colgroup><col><col></colgroup><thead><tr><th colspan="2">${escapeHtml(heading)} ${code(action.id)}</th></tr></thead><tbody>${rows}</tbody></table>`;
}

function renderTransitionOriginChainText(
  result: ReturnType<typeof parseMarkVSpec>,
  action: ReturnType<typeof parseMarkVSpec>["actions"][number],
  transition: ReturnType<typeof parseMarkVSpec>["actions"][number]["transitions"][number],
  showLabel = false
): string {
  if (multipleResponseSources(action).length) {
    return escapeHtml(responseSourceNote(result, action, label(result, "responseSource"), transition));
  }
  const chain = transitionOriginChain(result, action, transition);
  if (chain.length === 0) {
    return "";
  }
  const prefix = showLabel ? `${escapeHtml(label(result, "triggeredBy"))}: ` : "";
  return prefix + chain.map((part) => escapeHtml(part)).join(" -&gt; ");
}

function sortActionTransitionsByState(
  result: ReturnType<typeof parseMarkVSpec>,
  transitions: ReturnType<typeof parseMarkVSpec>["actions"][number]["transitions"]
): typeof transitions {
  const stateOrder = new Map(result.states.map((state, index) => [state.name, index]));
  const unknownStateRank = result.states.length;
  return transitions
    .map((transition, index) => ({ transition, index }))
    .sort((left, right) => {
      const leftRank = stateOrder.get(left.transition.from) ?? unknownStateRank;
      const rightRank = stateOrder.get(right.transition.from) ?? unknownStateRank;
      return leftRank - rightRank || left.index - right.index;
    })
    .map((entry) => entry.transition);
}

function renderActionCaseRows(
  result: ReturnType<typeof parseMarkVSpec>,
  action: ReturnType<typeof parseMarkVSpec>["actions"][number]
): string[][] {
  return action.outcomes
    .map((outcome) => {
      const response = outcome.response ?? action.responses.find((candidate) => candidate.result === outcome.result);
      const update = outcome ? renderUpdateEffect(result, outcome, true) : "";
      const details = [
        outcome.description ? `${escapeHtml(label(result, "processDescription"))}: ${text(outcome.description)}` : "",
        response ? `${escapeHtml(label(result, "processResponse"))} ${text(response.definition)}` : "",
        outcome?.request ? `${escapeHtml(label(result, "processRequest"))} ${renderActionRequest(outcome)}` : "",
        outcome?.businessRules.length ? `${escapeHtml(label(result, "businessRule"))} ${renderDetailReferences(result, outcome.businessRules)}` : "",
        outcome?.errorCodes.length ? `${escapeHtml(label(result, "errorCodes"))} ${renderDetailReferences(result, outcome.errorCodes)}` : "",
        outcome?.routeParams.length ? `${label(result, "routeParameters")} ${renderRouteParams(result, outcome.routeParams, true)}` : "",
        outcome.to ? `${escapeHtml(label(result, "processEffect"))} ${renderTransitionEffect(result, outcome.to)}` : "",
        outcome.display ? `${escapeHtml(label(result, "processDisplay"))} ${renderDisplayEffect(result, outcome.display, true)}` : "",
        update ? `${escapeHtml(label(result, "processUpdate"))} ${update}` : ""
      ].filter(Boolean);
      return [`${label(result, "case")} ${outcome.result}`, details.length > 0 ? `<ul>${details.map((detail) => `<li>${detail}</li>`).join("")}</ul>` : ""];
    });
}

function renderDetailReferences(result: ReturnType<typeof parseMarkVSpec>, ids: string[]): string {
  const refs = ids.map(id => {
    const ref = resolveMarkVSpecEntityReference(result, id);
    const suffix = ref?.marker && ref.marker !== id && ref.label !== id ? " " + code(id) : "";
    return referenceForDetailId(result, id) + suffix;
  });
  return refs.length === 1 ? refs[0]!
    : `<ul class="spec-list spec-nested-list">${refs.map(ref => `<li>${ref}</li>`).join("")}</ul>`;
}

function renderActionOverview(
  result: ReturnType<typeof parseMarkVSpec>,
  action: ReturnType<typeof parseMarkVSpec>["actions"][number]
): string {
  return renderEntityOverview(result, action.overview);
}

function renderFromStates(states: string[]): string {
  return states.length > 0 ? states.map((state) => renderStateLabel(state)).join(", ") : "";
}

function processStepDetail(
  step: ReturnType<typeof parseMarkVSpec>["actions"][number]["processSteps"][number],
  key: string
): string {
  return step.details.find((detail) => detail.key === key)?.value ?? "";
}

function renderTransitionEffect(result: ReturnType<typeof parseMarkVSpec>, target: string): string {
  if (target.startsWith("SCR-") || target.startsWith("/") || /^https?:\/\//.test(target)) {
    return `${escapeHtml(label(result, "processNavigateTo"))} ${renderNavigationTarget(target)}`;
  }

  return `${escapeHtml(label(result, "processSetState"))} ${renderStateTransitionTarget(result, target)}`;
}

function renderOutcomeEffect(
  result: ReturnType<typeof parseMarkVSpec>,
  transitionTarget: string,
  outcome: ReturnType<typeof parseMarkVSpec>["actions"][number]["outcomes"][number]
): string {
  const update = renderUpdateEffect(result, outcome);
  if (update) {
    return `update ${update}`;
  }

  if (outcome.request) {
    return renderActionRequest(outcome);
  }

  return renderTransitionEffect(result, transitionTarget);
}

function renderUpdateEffect(
  result: ReturnType<typeof parseMarkVSpec>,
  action: Pick<ReturnType<typeof parseMarkVSpec>["actions"][number], "target" | "mode" | "fragment" | "sideEffects"> & { content?: string },
  detailedReferences = false
): string {
  const parts = [
    detailedReferences ? referenceForDetailId(result, action.target) : referenceForId(result, action.target, "target"),
    action.content ? `${escapeHtml(label(result, "processContent"))} ${text(action.content)}` : "",
    action.mode ? `${escapeHtml(label(result, "processMode"))} ${text(action.mode)}` : "",
    action.fragment ? `${escapeHtml(label(result, "processFragment"))} ${text(action.fragment)}` : ""
  ].filter(Boolean);

  return renderDetailList(result, parts, action.sideEffects);
}

function renderDisplayEffect(
  result: ReturnType<typeof parseMarkVSpec>,
  display: NonNullable<ReturnType<typeof parseMarkVSpec>["actions"][number]["outcomes"][number]["display"]>,
  detailedReferences = false
): string {
  const target = display.target
    ? referenceForDisplayTarget(result, display.target, detailedReferences)
    : escapeHtml(targetlessDisplayTargetLabel(result, display.element));
  const contentSource = display.contentSource.length > 0
    ? `<ul class="spec-list spec-nested-list">${display.contentSource.map((detail) => `<li>${renderProcessStepDetail(result, detail, detailedReferences)}</li>`).join("")}</ul>`
    : "";
 const parts = [
    target,
    display.element ? `${escapeHtml(label(result, "processElement"))} ${referenceForDetailId(result, display.element)}${escapeHtml(displayElementDefinition(result, display.element))}` : "",
    display.message ? `${escapeHtml(label(result, "processMessage"))} ${renderDisplayMessageReference(result, display.message)}` : "",
    display.partial ? `${escapeHtml(label(result, "partial"))} ${referenceForDetailId(result, display.partial)}` : "",
    display.content ? `${escapeHtml(label(result, "processContent"))} ${text(display.content)}` : "",
    contentSource ? `${escapeHtml(label(result, "processContent"))} ${contentSource}` : ""
  ].filter(Boolean);

  return renderDetailList(result, parts, []);
}

function referenceForDisplayTarget(
  result: ReturnType<typeof parseMarkVSpec>,
  target: string,
  detailedReferences: boolean
): string {
  const suffix = target.endsWith(".error") ? ".error" : "";
  const id = suffix ? target.slice(0, -suffix.length) : target;
  const reference = detailedReferences ? actionDetailReference(result, id) : referenceForId(result, id, "target");
  return suffix ? `${reference}<span class="mm-detail-ref-suffix">${escapeHtml(suffix)}</span>` : reference;
}

function renderDisplayMessageReference(result: ReturnType<typeof parseMarkVSpec>, message: string): string {
  const reference = resolveDisplayMessageReference(message, result);
  if (!reference) {
    return text(message);
  }
  const summary = reference.textSummary.map(value => `<br>${escapeHtml(value)}`).join("");
  return `${referenceForDetailId(result, reference.sourceId)}<span class="mm-detail-ref-suffix">.messages</span>${summary}`;
}

function targetlessDisplayTargetLabel(result: ReturnType<typeof parseMarkVSpec>, elementId?: string): string {
  const elementType = result.elements.find((element) => element.id === elementId)?.type.toLowerCase();
  if (elementType === "dialog") {
    return label(result, "processModalOverlay");
  }
  if (elementType === "toast") {
    return label(result, "processToastOverlay");
  }
  return label(result, "processOverlay");
}

function renderDetailList(result: ReturnType<typeof parseMarkVSpec>, items: string[], sideEffects: string[]): string {
  const canonicalSideEffects = sideEffects.filter((sideEffect) => !isModelMutationSideEffect(sideEffect));
  const listItems = [
    ...items.filter(Boolean).map((item) => `<li>${item}</li>`),
    canonicalSideEffects.length > 0
      ? `<li><span class="spec-list-label">${escapeHtml(label(result, "sideEffects"))}</span><ul class="spec-list spec-nested-list">${canonicalSideEffects.map((sideEffect) => `<li>${renderDetailParamSource(result, sideEffect)}</li>`).join("")}</ul></li>`
      : ""
  ].filter(Boolean);

  return listItems.length > 0 ? `<ul class="spec-list spec-effect-list">${listItems.join("")}</ul>` : "";
}

function isModelMutationSideEffect(sideEffect: string): boolean {
  return /^model:\s*\$\{model\.[^}]+\}\s*=/u.test(sideEffect.trim());
}

function renderActionDestination(
  result: ReturnType<typeof parseMarkVSpec>,
  action: ReturnType<typeof parseMarkVSpec>["actions"][number]
): string {
  const screenTransition = action.transitions.find((transition) => transition.to.startsWith("SCR-") || transition.to.startsWith("/") || /^https?:\/\//.test(transition.to));
  if (screenTransition) {
    return renderNavigationTarget(screenTransition.to);
  }

  const triggerElementId = action.trigger?.elementId;
  const triggerElement = triggerElementId ? result.elements.find((element) => element.id === triggerElementId) : undefined;
  const href = triggerElement?.properties["href"];
  return typeof href === "string" ? text(href) : "";
}

function referenceForId(
  result: ReturnType<typeof parseMarkVSpec>,
  id: string | undefined,
  category: "action" | "element" | "target"
): string {
  if (!id) {
    return "";
  }

  return referenceChipForId(result, id) || (category === "target" && isDocumentRefId(id) ? renderDocumentRefId(id) : category === "target" && !isInternalId(id) ? text(id) : isInternalId(id) ? renderDetailRefId(id) : text(id));
}

function renderNavigationTarget(target: string): string {
  return isDocumentRefId(target) ? renderDocumentRefId(target) : text(target);
}

function firstStringProperty(value: string | string[] | true | undefined): string | undefined {
  if (typeof value === "string") {
    return value;
  }
  return Array.isArray(value) ? value.find((item) => item.length > 0) : undefined;
}

function renderElementDisplayName(
  result: ReturnType<typeof parseMarkVSpec>,
  element: ReturnType<typeof parseMarkVSpec>["elements"][number]
): string {
  if (element.type === "Badge") {
    return renderElementContentDisplay(element) || referenceForId(result, element.id, "element");
  }

  const domainLabel = displayLabelForElement(element);
  return (domainLabel ? text(domainLabel) : "")
    || renderElementContentSummary(element)
    || referenceForId(result, element.id, "element");
}

function renderElementContentDisplay(element: ReturnType<typeof parseMarkVSpec>["elements"][number]): string {
  const content = renderElementContentSummary(element);
  if (element.type !== "Badge" || !content) {
    return content;
  }

  return renderSemanticChip(content, displaySummaryForElement(element).tone);
}

function renderElementSampleSummary(element: ReturnType<typeof parseMarkVSpec>["elements"][number]): string {
  const { dataSample: sample, tone } = displaySummaryForElement(element);
  if (element.type === "Badge" && sample) {
    return renderSemanticChip(sample, tone);
  }

  return sample ?? "";
}

function renderActionableDisplayValue(
  result: ReturnType<typeof parseMarkVSpec>,
  element: ReturnType<typeof parseMarkVSpec>["elements"][number]
): string {
  return renderElementDisplayValue(result, element);
}

function renderElementDisplayValue(
  result: ReturnType<typeof parseMarkVSpec>,
  element: ReturnType<typeof parseMarkVSpec>["elements"][number]
): string {
  const summary = displaySummaryForElement(element);
  const labelValue = summary.label ?? "";
  const sample = summary.dataSample ?? "";
  const textValue = summary.text ?? "";
  const value = summary.value ?? "";
  const format = summary.format ?? "";
  const rows = [
    labelValue ? `${label(result, "label")}: ${renderValueWithOptionalSource(labelValue, summary.labelSource)}` : "",
    textValue ? `${label(result, "textValue")}: ${renderElementFixedTextDisplayValue(element, textValue)}` : "",
    sample ? `${label(result, "sample")}: ${renderElementSampleDisplayValue(element, sample)}` : "",
    !sample && summary.src ? `${label(result, "src")}: ${renderSourceSummary(summary.src)}` : "",
    value ? `${label(result, "value")}: ${hasOpaqueExpression(value) ? renderExpressionTokens(value) : text(value)}` : "",
    format ? `${label(result, "format")}: ${text(format)}` : "",
    element.type === "Accordion" ? renderAccordionSummary(result, element) : "",
    element.type === "Disclosure" ? renderDisclosureSummary(result, element) : "",
    element.type === "ActionMenu" ? renderActionMenuSummary(result, element) : "",
    element.type === "Popover" || element.type === "Tooltip" ? renderAnchoredOverlaySummary(result, element) : ""
  ].filter(Boolean);

  if (rows.length === 0) {
    return "";
  }

  return rows.length === 1 ? rows[0] ?? "" : `<ul class="spec-list">${rows.map((row) => `<li>${row}</li>`).join("")}</ul>`;
}

function renderElementSampleDisplayValue(element: ReturnType<typeof parseMarkVSpec>["elements"][number], sample: string): string {
  const summary = displaySummaryForElement(element);
  const renderedSample = element.type === "Badge"
    ? renderSemanticChip(sample, summary.tone)
    : text(sample);
  const source = renderSourceSummary(summary.src);
  return source ? `${renderedSample} (${source})` : renderedSample;
}

function renderElementFixedTextDisplayValue(element: ReturnType<typeof parseMarkVSpec>["elements"][number], value: string): string {
  return element.type === "Badge"
    ? renderSemanticChip(value, displaySummaryForElement(element).tone)
    : text(value);
}

function renderAnchoredOverlaySummary(
  result: ReturnType<typeof parseMarkVSpec>,
  element: ReturnType<typeof parseMarkVSpec>["elements"][number]
): string {
  const overlay = anchoredOverlayReference(element);
  const anchor = overlay?.anchorId ?? "";
  const placement = overlay?.placement ?? "";
  return [
    anchor ? `anchor: ${referenceForId(result, anchor, "element")}` : "",
    placement ? `placement: ${text(placement)}` : ""
  ].filter(Boolean).join("<br>");
}

function renderLayoutReferenceForId(result: ReturnType<typeof parseMarkVSpec>, id: string): string {
  const layout = [
    ...result.layoutGroups,
    ...result.slotContents.flatMap((slot) => slot.layoutGroups)
  ].find((group) => group.id === id);
  if (!layout) {
    return renderDetailRefId(id);
  }
  return renderEntityRefChip({
    id: layout.id,
    category: "layout",
    marker: layoutDisplaySettings(layout).marker || layout.id,
    label: layout.name || layout.id,
    sourceAnchorAttributes: sourceAnchorAttributesForId(result, layout.id)
  });
}

function renderAccordionSummary(
  result: ReturnType<typeof parseMarkVSpec>,
  element: ReturnType<typeof parseMarkVSpec>["elements"][number]
): string {
  const open = displaySummaryForElement(element).open ?? "";
  const references = controlledPanelReferences(element).filter((reference) => reference.kind === "accordion");
  const rows = [
    open ? `open: ${text(open)}` : "",
    ...element.accordionItems.map((item, index) => {
      const reference = references[index];
      const details = [
        reference?.panelId ? `panel: ${renderLayoutReferenceForId(result, reference.panelId)}` : "",
        reference?.actionId ? `action: ${referenceForId(result, reference.actionId, "action")}` : ""
      ].filter(Boolean);
      return details.length > 0 ? `${text(item.label)} (${details.join("; ")})` : text(item.label);
    })
  ].filter(Boolean);
  return rows.length > 0 ? renderSpecSections([{ title: "Accordion", rows }]) : "";
}

function renderDisclosureSummary(
  result: ReturnType<typeof parseMarkVSpec>,
  element: ReturnType<typeof parseMarkVSpec>["elements"][number]
): string {
  const summary = displaySummaryForElement(element);
  const reference = controlledPanelReferences(element)[0];
  const rows = [
    summary.open ? `open: ${text(summary.open)}` : "",
    reference?.panelId ? `panel: ${renderLayoutReferenceForId(result, reference.panelId)}` : "",
    summary.actionId ? `action: ${referenceForId(result, summary.actionId, "action")}` : ""
  ].filter(Boolean);
  return rows.length > 0 ? renderSpecSections([{ title: "Disclosure", rows }]) : "";
}

function renderActionMenuSummary(
  result: ReturnType<typeof parseMarkVSpec>,
  element: ReturnType<typeof parseMarkVSpec>["elements"][number]
): string {
  const summary = displaySummaryForElement(element);
  const rows = [
    summary.open ? `open: ${text(summary.open)}` : "",
    summary.placement ? `placement: ${text(summary.placement)}` : "",
    ...element.actionMenuItems.map((item) => {
      const details = [
        item.action ? `action: ${referenceForId(result, item.action, "action")}` : "",
        item.tone ? `tone: ${text(item.tone)}` : "",
        ...item.disabledWhen.map((condition) => `disabled when: ${renderCondition(result, condition)}`)
      ].filter(Boolean);
      return details.length > 0 ? `${text(item.label)} (${details.join("; ")})` : text(item.label);
    })
  ].filter(Boolean);
  return rows.length > 0 ? renderSpecSections([{ title: "Action Menu", rows }]) : "";
}

function renderContentElementState(
  result: ReturnType<typeof parseMarkVSpec>,
  element: ReturnType<typeof parseMarkVSpec>["elements"][number]
): string {
  return renderConditionList(result, [
    ["visible", element.visibleWhen],
    ["hidden", element.hiddenWhen]
  ]) || renderDefaultAlways(result);
}

function renderElementConditionSummary(
  result: ReturnType<typeof parseMarkVSpec>,
  element: ReturnType<typeof parseMarkVSpec>["elements"][number],
  stateNames: ReadonlySet<string>,
  model?: StateScreenReadModel
): string {
  const renderVisibility = (condition: string) => {
    const rendered = renderCondition(result, condition);
    return isStateViewConditionEvaluable(condition, element, stateNames, model) ? rendered : `${rendered} ${text(label(result, "conditionNotEvaluated"))}`;
  };
  const visibleRows = [
    ...element.visibleWhen.map((condition) => `${escapeHtml(conditionLabel(result, "visible"))}: ${renderVisibility(condition)}`),
    ...element.hiddenWhen.map((condition) => `${escapeHtml(conditionLabel(result, "hidden"))}: ${renderVisibility(condition)}`)
  ];
  const enabledRows = element.disabledWhen.map((condition) => `${text(label(result, "conditionNot"))} ${renderCondition(result, condition)}`);
  return renderSpecSections([
    { title: specSectionTitle(conditionLabel(result, "visible")), rows: visibleRows },
    { title: specSectionTitle(conditionLabel(result, "enabled")), rows: enabledRows }
  ]) || renderDefaultAlways(result);
}

function renderActionableElementState(
  result: ReturnType<typeof parseMarkVSpec>,
  element: ReturnType<typeof parseMarkVSpec>["elements"][number]
): string {
  return renderConditionList(result, [
    ["visible", element.visibleWhen],
    ["hidden", element.hiddenWhen],
    ["disabled", element.disabledWhen]
  ]) || renderDefaultAlways(result);
}

function isOpaqueExpressionSource(value: string): boolean {
  return /^\$\{[^}]+\}$/u.test(value.trim());
}

function hasOpaqueExpression(value: string): boolean {
  return /\$\{[^}]+\}/u.test(value);
}

function opaqueExpressionBody(value: string): string | undefined {
  const trimmed = value.trim();
  return isOpaqueExpressionSource(trimmed) ? trimmed.slice(2, -1).trim() : undefined;
}

function renderValueWithOptionalSource(value: string, source: string | true | undefined): string {
  const renderedSource = renderSourceSummary(source);
  return renderedSource ? `${text(value)} (${renderedSource})` : text(value);
}

function renderToneSummary(element: ReturnType<typeof parseMarkVSpec>["elements"][number]): string {
  const tone = displaySummaryForElement(element).tone;
  return tone ? renderSemanticChip(tone, tone) : "";
}

function renderSemanticChip(value: string, tone: string | undefined): string {
  return `<span class="mm-chip mm-chip-tone-${semanticChipTone(tone)}">${text(value)}</span>`;
}

function semanticChipTone(tone: string | undefined): "neutral" | "info" | "success" | "warning" | "danger" {
  if (tone === "info" || tone === "success" || tone === "warning" || tone === "danger") {
    return tone;
  }
  return "neutral";
}

function renderElementContentSummary(element: ReturnType<typeof parseMarkVSpec>["elements"][number]): string {
  return displaySummaryForElement(element).contentSummary ?? "";
}

function renderSourceSummary(value: string | true | undefined): string {
  const source = rawStringProperty(value);
  if (!source) {
    return "";
  }

  if (isMarkVSpecSourceType(source)) {
    return `<span class="mm-chip mm-source-chip mm-source-chip-${source}">${renderSourceKindIcon(source)}${text(source)}</span>`;
  }

  return hasOpaqueExpression(source) ? renderExpressionTokens(source) : code(source);
}


function renderSourceKindIcon(source: string): string {
  if (source === "data") {
    return renderPreviewIcon("database");
  }
  if (source === "route") {
    return renderPreviewIcon("route");
  }
  if (source === "i18n") {
    return renderPreviewIcon("languages");
  }
  return "";
}

function renderValidationList(element: ReturnType<typeof parseMarkVSpec>["elements"][number]): string {
  return element.validations.length > 0
    ? `<ul class="spec-list">${element.validations.map((validation) => `<li>${text(validation)}</li>`).join("")}</ul>`
    : "";
}

function renderElementActionReferences(
  result: ReturnType<typeof parseMarkVSpec>,
  element: ReturnType<typeof parseMarkVSpec>["elements"][number]
): string {
  const actionIds = [
    displaySummaryForElement(element).actionId,
    ...controlledPanelReferences(element).map((reference) => reference.actionId),
    ...element.actionMenuItems.map((item) => item.action),
    ...result.actions
      .filter((action) => action.trigger?.elementId === element.id)
      .map((action) => action.id)
  ].filter((id): id is string => Boolean(id));
  // The composed element list includes shell controls, but the screen's
  // Action Details only contains actions owned by the current document.
  const template = element.documentRole === "template" ? result.screen.template : undefined;
  const refs = [...new Set(actionIds)].map(id => {
    if (template && !result.actions.some(action => action.id === id)) {
      return `<span data-mm-ref-id="${escapeHtml(id)}">${text(template)} / ${text(id)}</span>`;
    }
    return referenceForId(result, id, "action");
  });
  return refs.length ? `<ul class="spec-list">${refs.map(ref => `<li>${ref}</li>`).join("")}</ul>` : "";
}

function renderContentElementNotes(element: ReturnType<typeof parseMarkVSpec>["elements"][number]): string {
  const summary = displaySummaryForElement(element);
  const notes = [
    summary.level ? `level: ${summary.level}` : "",
    summary.src ? `src: ${summary.src}` : "",
    summary.format ? `format: ${summary.format}` : "",
    summary.items ? `items: ${summary.items}` : "",
    element.type === "Tabs" && summary.active ? `active tab: ${summary.active}` : "",
    element.type === "Accordion" && summary.open ? `open item: ${summary.open}` : "",
    element.type === "Accordion" && element.accordionItems.length > 0 ? `items: ${element.accordionItems.map((item) => item.label).join(", ")}` : "",
    element.type === "Disclosure" && summary.open ? `open: ${summary.open}` : "",
    element.type === "Disclosure" && summary.panelId ? `panel: ${summary.panelId}` : "",
    element.type === "ActionMenu" && summary.open ? `open: ${summary.open}` : "",
    element.type === "ActionMenu" && element.actionMenuItems.length > 0 ? `items: ${element.actionMenuItems.map((item) => item.label).join(", ")}` : "",
    element.tableColumns.length > 0 ? `columns: ${element.tableColumns.map((column) => column.label).join(", ")}` : "",
    element.tableRows.length > 0 ? `sample rows: ${element.tableRows.length}` : ""
  ].filter(Boolean);

  return notes.length > 0 ? `<ul class="spec-list">${notes.map((note) => `<li>${text(note)}</li>`).join("")}</ul>` : "";
}

function renderKeyValueTable(rows: Array<[string, string | undefined]>, headers = ["Field", "Value"]): string {
  return renderTable(headers, rows.map(([key, value]) => [text(key), text(value)]));
}


function renderLocalizedTable(
  result: ReturnType<typeof parseMarkVSpec>,
  headers: string[],
  rows: Array<Array<string | undefined>>
): string {
  return renderTable(headers, rows, label(result, "none"));
}

function renderLocalizedTableWithCells(
  result: ReturnType<typeof parseMarkVSpec>,
  headers: string[],
  rows: TableCell[][]
): string {
  return renderTableWithCells(headers, rows, label(result, "none"));
}

export function renderTableOfContentsList(messages: Pick<RendererMessages, "contentsLoading">): string {
  return `<ol class="toc-list" data-toc-list aria-busy="true" aria-live="polite"><li class="toc-status is-loading" data-toc-status>${escapeHtml(messages.contentsLoading)}</li></ol>`;
}
