export {
  buildFieldValidationTrace,
  type FieldValidationApplication,
  type FieldValidationCandidate,
  type FieldValidationSequenceTrace,
  type FieldValidationTrace
} from "./field-validation-trace.js";
export { resolveDisplayMessageReference } from "./display-effect.js";
export { displayEffectsForScenarioCases } from "./state-screen-scenario-model.js";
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
export { actionTriggerLabels } from "./action-envelope-read-model.js";
export { displayReferences, type DisplayContext } from "./display-references.js";
export { requests } from "./sending.js";
export { applyTransfers, transferDiagnostics, type Transfer } from "./handoffs.js";
export { decisions, type DecisionContext, type Decision } from "./decisions.js";
export { initialRun, type InitialLink } from "./initial-display.js";
export { evaluateScreen, type Snapshot } from "./evaluation.js";
export { receiveEntry, type EntryPoint, type EntryParam } from "./entry-points.js";
import { computeMarkVSpecRenderInvalidation } from "./render-invalidation.js";
import { composeMarkVSpecTemplate } from "./project-loader.js";
import { renderMarkVSpecHtml, renderMarkVSpecHtmlFragments } from "./renderer.js";
import { parseMarkVSpec } from "./parser.js";
import type { MarkVSpecRenderOptions } from "./types.js";

export type { RuleResult, RuleReference } from "./rule-results.js";
export { readScreenData, type ScreenDataDeclaration, type DataReference } from "./screen-data.js";
export { isPreviewEvaluableCondition } from "./preview-condition.js";
export {
  messagesForLocale,
  resolveLocale
} from "./renderer-messages.js";
export { effectiveHistoryFields, latestHistoryBasicInfo } from "./history.js";
export { createMarkVSpecDiagnostic, renderDiagnosticMessageForLocale, supportedDiagnosticMessageCodes } from "./diagnostic-messages.js";
export {
  formControlDisplayValue,
  isFormControlElement,
  formControlSpecForElement
} from "./element-domain.js";
export { evaluateMarkVSpecDiagnostics } from "./validation-gate.js";
export { isMarkVSpecSourceType } from "./source-types.js";
export {
  layoutConditionValues,
  layoutDisplaySettings
} from "./layout-domain.js";
export { parseMarkVSpec };
export { resolveMarkVSpecRowFrom, type MarkVSpecRowFromResolution, type MarkVSpecRowFromViewport } from "./row-from.js";
export { composeMarkVSpecTemplate };
export { propertyString } from "./property-accessor.js";
export { tableColumnSampleKeys } from "./table-columns.js";
export { documentDisplayRenderer, renderMarkVSpecHtml, renderMarkVSpecHtmlFragment, renderMarkVSpecHtmlFragments } from "./renderer.js";
export { matchedFieldValidations, resolveDisplayMatchForPreview, type DisplayMatch } from "./display-match.js";
export { resolveMarkVSpecEntityReference } from "./entity-reference.js";
export { defaultDisplayState, resolveDisplayState } from "./display-state.js";
export { resolveViewport } from "./renderer.js";
export { baselineSampleOverridesForState } from "./state-screen-scenario-model.js";
export {
  buildViewportStateScreenReadModels,
  baselineRenderOptions,
  modelValuesForState,
  sampleRowsAnchorId,
  scenarioRouteValues,
  stateScreenControlledPanelPlacementsForModel,
  stateScreenElementGroups,
  stateScreenActionsForModel,
  stateScreenElementsForModel,
  stateScreenLayoutsForModel,
  stateScreenUnplacedLayoutIdsForModel
} from "./state-views-read-model.js";
export { validateMarkVSpec } from "./validator.js";
export type {
  MarkVSpecDiagnostic,
  MarkVSpecElement,
  MarkVSpecChoiceOptions,
  MarkVSpecRepeat,
  MarkVSpecRepeatSampleValue,
  MarkVSpecSampleRow,
  MarkVSpecSampleRows,
  MarkVSpecFieldValidationSequence,
  MarkVSpecParseResult,
  MarkVSpecRenderOptions
} from "./types.js";
export type {
  DisplayContentSpecRow,
  DisplayContentSpecSampleRowsRef
} from "./display-content-spec.js";
export type {
  ControlledPanelPlacement,
  StateScreenReadModel
} from "./state-views-read-model.js";
export type { MarkVSpecLocale, RendererMessages } from "./renderer-messages.js";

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
export { previewLayoutStatus } from "./renderer.js";
export { previewElementStatus } from "./element-renderer.js";
export { ruleVisibility } from "./preview-condition.js";

export {
  businessRuleMarker,
  businessRuleMessages,
  validationErrorCodes,
  validationMarker,
  validationMessages,
  validationRulePropertyValues,
  validationRun,
  validationScope,
  ValidationDomain,
  type ValidationRunKind
} from "./validation-domain.js";

export { appendScenarioDiagnostics, markScenarioDocumentPath, resolveScenarioComposition, scenarioCompositionDiagnostics, scenarioDefinitionDocuments, scenarioDocumentPath, templatePreviewForComposition } from "./scenario-composition.js";
export type { ResolvedPreviewDocument, ResolvedScenarioComposition } from "./scenario-composition.js";

export { formatRepeatScalar, readRepeatRowValue, evaluateRepeatRowCondition, resolveRepeatChoice, repeatRowKey, isRepeatRowCondition } from "./repeat-domain.js";
export type { ResolvedRepeatChoice, ResolvedRepeatChoiceOption } from "./repeat-domain.js";
