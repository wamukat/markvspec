export {
  buildFieldValidationTrace,
  type FieldValidationApplication,
  type FieldValidationCandidate,
  type FieldValidationSequenceTrace,
  type FieldValidationTrace
} from "./field-validation-trace.js";
export { displayReferences, type DisplayContext } from "./display-references.js";
export { requests } from "./sending.js";
export { applyTransfers, transferDiagnostics, type Transfer } from "./handoffs.js";
export { decisions, type DecisionContext, type Decision } from "./decisions.js";
export {
  buildBusinessRuleTrace,
  businessRuleForCheck,
  type BusinessRuleTrace,
  type BusinessRuleTraceApplication,
  type BusinessRuleTraceBranch,
  type BusinessRuleTraceCandidate
} from "./business-rule-trace.js";
export {
  buildRequestSupersessionTrace,
  type RequestSupersessionProcess,
  type RequestSupersessionScope,
  type RequestSupersessionTrace,
  type RequestSupersessionTraceOptions
} from "./request-supersession-trace.js";
export { initialRun, type InitialLink } from "./initial-display.js";
export { evaluateScreen, type Snapshot } from "./evaluation.js";
export { receiveEntry, type EntryPoint, type EntryParam } from "./entry-points.js";
import { parseMarkVSpecProject } from "./project-parser.js";
import { loadMarkVSpecProject, resolveProjectPath } from "./project-loader.js";
import { parseMarkVSpec } from "./parser.js";
import { renderMarkVSpecHtml, renderMarkVSpecHtmlFragments } from "./renderer.js";
import { computeMarkVSpecRenderInvalidation } from "./render-invalidation.js";
import { AI_INPUT_SUPPORTED_DOCUMENT_KINDS, diagnoseAiDesignInputDocument } from "./ai-input-diagnostics.js";
import { resolveRendererMessages } from "./renderer-message-loader.js";
import { messagesForLocale, resolveLocale, supportedRendererMessageKeys } from "./renderer-messages.js";
import type {
  MarkVSpecParseResult,
  MarkVSpecRenderOptions
} from "./types.js";

export { defaultDisplayState, primaryDisplayState, resolveDisplayState } from "./display-state.js";
export { resolveViewport } from "./renderer.js";
export { baselineSampleOverridesForState } from "./state-screen-scenario-model.js";
export type { RuleResult, RuleReference } from "./rule-results.js";
export { readScreenData, type ScreenDataDeclaration, type DataReference } from "./screen-data.js";
export { isPreviewEvaluableCondition } from "./preview-condition.js";
export { actionAppliesToState } from "./action-applicability.js";
export type { ActionApplicabilityOptions, UnscopedActionApplicability } from "./action-applicability.js";
export type {
  MarkVSpecAction,
  MarkVSpecActionOutcome,
  MarkVSpecDiagnostic,
  MarkVSpecDiagnosticSeverity,
  MarkVSpecValidationGateOptions,
  MarkVSpecValidationGateResult,
  MarkVSpecDocumentReferences,
  MarkVSpecElement,
  MarkVSpecErrorCode,
  MarkVSpecFieldValidationSequence,
  MarkVSpecFormGroup,
  MarkVSpecHistoryEntry,
  MarkVSpecHistoryFieldSchema,
  MarkVSpecHistoryFieldType,
  MarkVSpecInputRule,
  MarkVSpecLoadedProjectScreen,
  MarkVSpecLayoutGroup,
  MarkVSpecLayoutItem,
  MarkVSpecNoteSection,
  MarkVSpecParseResult,
  MarkVSpecProjectLoadResult,
  MarkVSpecProcessStep,
  MarkVSpecRowFrom,
  MarkVSpecProcessStepEffectsReadModel,
  MarkVSpecProcessStepExecutionReadModel,
  MarkVSpecProcessStepKind,
  MarkVSpecProcessStepReadModel,
  MarkVSpecProjectParseResult,
  MarkVSpecProjectScreen,
  MarkVSpecProjectSummary,
  MarkVSpecProjectTransitionEdge,
  MarkVSpecProjectTransitionGraph,
  MarkVSpecProjectTransitionNode,
  MarkVSpecRenderOptions,
  MarkVSpecResponse,
  MarkVSpecRouteParam,
  MarkVSpecRule,
  MarkVSpecRuleCheck,
  MarkVSpecRuleSourceReference,
  MarkVSpecSampleRow,
  MarkVSpecSampleRows,
  MarkVSpecScreenSummary,
  MarkVSpecSectionProse,
  MarkVSpecSlotContent,
  MarkVSpecSlotDefinition,
  MarkVSpecState,
  MarkVSpecTableCell,
  MarkVSpecTableColumn,
  MarkVSpecTableRow,
  MarkVSpecTransition,
  MarkVSpecValidationRule,
  MarkVSpecViewContextDefinition,
  MarkVSpecViewContextSample,
  MarkVSpecChoiceOptions,
  MarkVSpecRepeat,
  MarkVSpecRepeatSampleValue,
  MarkVSpecPreviewScenario,
  MarkVSpecPreviewScenarioRouteSample,
  MarkVSpecPreviewScenarioSample,
  SourceLocation
} from "./types.js";
export {
  buildMarkVSpecProcessStepReadModel,
  classifyMarkVSpecProcessStep,
  isMarkVSpecProcessStepKind
} from "./action-process-read-model.js";
export { resolveMarkVSpecRowFrom, type MarkVSpecRowFromResolution, type MarkVSpecRowFromViewport } from "./row-from.js";
export {
  actionOutcomeForTransition,
  actionOutcomeSummaries,
  actionTransitionCaseReference,
  actionTriggerLabels,
  actionTriggerReadModel,
  buildMarkVSpecActionEnvelopeReadModel,
  isDocumentLifecycleAction,
  isSystemEventAction,
  processLifecycleTriggerSource
} from "./action-envelope-read-model.js";
export type {
  MarkVSpecActionEnvelopeReadModel,
  MarkVSpecActionOutcomeSummary,
  MarkVSpecActionTriggerKind,
  MarkVSpecActionTriggerReadModel
} from "./action-envelope-read-model.js";
export type {
  AiInputDiagnosticAxis,
  AiInputDiagnosticFinding,
  AiInputDiagnosticQuestion,
  AiInputDiagnosticReport,
  AiInputDiagnosticSeverity,
  AiInputDocumentKind,
  AiInputReadinessLevel
} from "./ai-input-diagnostics.js";
export type {
  MarkVSpecLocale,
  MessageKey,
  RendererMessageDiagnostic,
  RendererMessageKey,
  RendererMessages,
  ResolvedRendererMessages,
  ResolveRendererMessagesOptions
} from "./renderer-messages.js";

export { validateMarkVSpec } from "./validator.js";
export { parseMarkVSpec } from "./parser.js";
export { evaluateMarkVSpecDiagnostics } from "./validation-gate.js";
export { AI_INPUT_SUPPORTED_DOCUMENT_KINDS, diagnoseAiDesignInputDocument };
export { resolveRendererMessages } from "./renderer-message-loader.js";
export { messagesForLocale, resolveLocale, supportedRendererMessageKeys };
export { createMarkVSpecDiagnostic, renderDiagnosticMessageForLocale, supportedDiagnosticMessageCodes } from "./diagnostic-messages.js";
export { effectiveHistoryFields, latestHistoryBasicInfo, standardHistoryFields } from "./history.js";
export { isMarkVSpecSourceType, markVSpecSourceTypes, sourceTypeForElement } from "./source-types.js";
export {
  actionProcessDetailItemDefinitions,
  actionTopLevelItemDefinitions,
  commonElementPropertyKeys,
  grammarAllowedStructuredItemKeys,
  grammarDefinitionHardCodeInventory,
  grammarSectionDefinitions,
  grammarSectionForTitle,
  grammarSectionOrderRank,
  grammarSectionOrderText,
  grammarStructuredItem,
  grammarStructuredItemContexts,
  grammarStructuredItemForContext,
  layoutGroupMetadataPropertyKeys,
  isGrammarStructuredItemCanonical,
  normalizeGrammarKey,
  processDetailBlockKeys,
  processSyntaxOnlyBlockKeys,
  slotDefinitionPropertyKeys
} from "./grammar-definition.js";
export type {
  GrammarHardCodeInventoryEntry,
  GrammarItemClassification,
  GrammarSectionDefinition,
  GrammarSectionKind,
  GrammarStructuredItemContext,
  GrammarStructuredItemDefinition,
  GrammarStructuredItemQueryResult
} from "./grammar-definition.js";
export {
  anchoredOverlayReference,
  commonElementProperties,
  controlledPanelReferences,
  displaySummaryForElement,
  displaySummaryForElementProperties,
  displayLabelForElement,
  elementAcceptsOptions,
  elementAllowedProperties,
  elementDomainFor,
  elementKindForType,
  elementSizePreset,
  elementTypeRegistry,
  elementWidthPreset,
  formControlDisplayValue,
  formControlSpecForElement,
  isChoiceControlElement,
  isContentDisplayElement,
  isControlledPanelElement,
  isElementDisplaySampleValue,
  isFormControlElement,
  isKnownElementType,
  isOverlayElement
} from "./element-domain.js";
export type {
  AnchoredOverlayReference,
  ControlledPanelReference,
  ElementDisplaySummary,
  ElementFormControlSpec,
  ElementFormControlSpecProperty,
  ElementTypeDefinition,
  MarkVSpecElementKind
} from "./element-domain.js";
export {
  businessRuleDomainFor,
  businessRuleMarker,
  businessRuleMessages,
  businessRuleResult,
  businessRuleViolation,
  businessRuleViolationCaseName,
  validationDisplayMessageSource,
  validationDomainFor,
  validationErrorCodes,
  validationHasRuleProperty,
  validationMarker,
  validationMessages,
  validationRuleChildProperty,
  validationRulePropertyValues,
  validationRuleTargets,
  validationRun,
  validationScope,
  validationTargets
} from "./validation-domain.js";
export type {
  BusinessRuleDomain,
  BusinessRuleViolation,
  ValidationDisplayMessageSource,
  ValidationDomain,
  ValidationRuleProperty,
  ValidationRunKind,
  ValidationScopeKind
} from "./validation-domain.js";
export {
  propertyBoolean,
  propertyFirstString,
  propertyList,
  propertyLocation,
  propertyLocations,
  propertyMarker,
  propertyString
} from "./property-accessor.js";
export {
  layoutConditionValues,
  layoutDisplaySettings,
  layoutDomainFor,
  layoutHasVisibilityConditions,
  layoutMetadataPropertyValues,
  layoutPropertyValue,
  LayoutDomain
} from "./layout-domain.js";
export type {
  LayoutConditionKey,
  LayoutDisplaySettingKey,
  LayoutDisplaySettings
} from "./layout-domain.js";
export type {
  MarkVSpecPropertyOwner,
  MarkVSpecPropertyValue
} from "./property-accessor.js";
export {
  entityMarkerReadModel,
  entityMarkerReadModels
} from "./entity-marker-read-model.js";
export type {
  EntityMarkerReadModel,
  MarkVSpecMarkerEntity
} from "./entity-marker-read-model.js";
export { tableColumnSampleKeys } from "./table-columns.js";
export { renderMarkVSpecHtml };
export { renderDefaultStyles, renderMarkVSpecHtmlFragment, renderMarkVSpecHtmlFragments } from "./renderer.js";
export { computeMarkVSpecRenderInvalidation };
export { parseMarkVSpecProject } from "./project-parser.js";
export { affectedProjectScreenPathsForDocumentChange, composeMarkVSpecTemplate, isProjectReferenceAllowed, loadMarkVSpecProject, resolveProjectPath } from "./project-loader.js";
export { buildProjectTransitionGraph, renderProjectTransitionMermaid } from "./project-graph.js";
export { partialStateDiagnostics } from "./partial-state-diagnostics.js";
export { allResolvedLayoutGroups, preferredLayoutGroupForViewport, resolveLayoutGroupsForViewport } from "./layout-resolution.js";
export type { MarkVSpecLayoutResolutionOptions } from "./layout-resolution.js";
export {
  stateViewLayoutSignature,
  STATE_VIEW_AFFECTING_LAYOUT_PROPERTY_KEYS
} from "./state-view-signatures.js";
export {
  buildStateScreenReadModels,
  buildViewportStateScreenReadModels,
  baselineRenderOptions,
  modelValuesForState,
  stateScreenActionsForModel,
  stateScreenElementGroups,
  stateScreenElementsForModel,
  stateScreenControlledPanelPlacementsForModel,
  stateScreenLayoutsForModel,
  stateScreenUnplacedLayoutIdsForModel,
  sampleRowsAnchorId,
  scenarioRouteValues,
  systemEventActionsForState
} from "./state-views-read-model.js";
export {
  displayMessageExplanationKind,
  displayMessageMarker,
  displayMessageTextSummary,
  isInvalidFieldErrorElement,
  isTargetlessOverlayDisplay,
  parseDisplayMessageReference,
  documentDisplayPlan,
  parseFieldErrorTarget,
  resolveDisplayMessageReference,
  resolveDisplayTarget
} from "./display-effect.js";
export {
  findMarkdownEntityReferences,
  findMarkdownEntityReferencesInLines,
  resolveMarkVSpecEntityReference
} from "./entity-reference.js";
export type {
  DisplayContentSpecRow,
  DisplayContentSpecSampleRowsRef
} from "./display-content-spec.js";
export type {
  DisplayMessageReference,
  DisplayMessageSourceKind,
  DisplayTargetKind,
  DisplayTargetResolution,
  ResolvedDisplayMessageReference
} from "./display-effect.js";
export type {
  MarkVSpecEntityReference,
  MarkVSpecEntityReferenceKind
} from "./entity-reference.js";
export type {
  FocusScope,
  ControlledPanelPlacement,
  RenderedIds,
  StateScreenReadModel,
  StateScreenReadModelOptions,
  StateScreenRepeatedContent,
  StateViewportReadModel
} from "./state-views-read-model.js";
export {
  buildMarkVSpecDocumentComposition,
  documentCompositionItemIds,
  resolveDocumentCompositionLayoutsForViewport
} from "./document-composition.js";
export type {
  BuildMarkVSpecDocumentCompositionOptions,
  MarkVSpecDocumentComposition,
  MarkVSpecDocumentCompositionItem,
  MarkVSpecDocumentCompositionItemIds,
  MarkVSpecDocumentCompositionItemKind,
  MarkVSpecDocumentCompositionLayoutOptions,
  MarkVSpecDocumentCompositionOrigin,
  MarkVSpecDocumentCompositionOriginKind
} from "./document-composition.js";

export function renderMarkVSpecHtmlWithInvalidation(
  previousSource: string,
  currentSource: string,
  options: MarkVSpecRenderOptions = {}
): { html: string; invalidation: ReturnType<typeof computeMarkVSpecRenderInvalidation>; fragments: ReturnType<typeof renderMarkVSpecHtmlFragments> } {
  const result = parseMarkVSpec(currentSource);
  const invalidation = computeMarkVSpecRenderInvalidation(previousSource, currentSource);
  return {
    html: renderMarkVSpecHtml(result, options),
    invalidation,
    fragments: invalidation.requiresFullRender ? [] : renderMarkVSpecHtmlFragments(result, invalidation.wireframeRenderKeys, options)
  };
}

export { buildReaderModel, readerPartialViews } from "./reader-model.js";
export type { ReaderInput, ReaderResult, ReaderCoverage, ReaderCaseReference, ReaderModel, ReaderDocument, ReaderOrigin, ReaderUse } from "./reader-model.js";
export type { ReaderSource, ReaderSourceLine, ReaderSourceKind } from "./reader-source.js";
export type { ReaderAction, ReaderStep, ReaderBranch, ReaderActionContext } from "./reader-actions.js";
export type { ReaderSurface, ReaderPlacementView, ReaderPlacement, ReaderTrigger, ReaderAncestor, ReaderCondition } from "./reader-placements.js";

export { appendScenarioDiagnostics, markScenarioDocumentPath, resolveScenarioComposition, scenarioCompositionDiagnostics, scenarioDefinitionDocuments, scenarioDocumentPath, templatePreviewForComposition } from "./scenario-composition.js";
export type { ResolvedPreviewDocument, ResolvedScenarioComposition } from "./scenario-composition.js";

export { readRepeatRowValue, evaluateRepeatRowCondition, resolveRepeatChoice, repeatRowKey, isRepeatRowCondition } from "./repeat-domain.js";
export type { ResolvedRepeatChoice, ResolvedRepeatChoiceOption } from "./repeat-domain.js";
