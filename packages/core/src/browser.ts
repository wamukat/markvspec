export { resolveDisplayMessageReference } from "./display-effect.js";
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
export { composeMarkVSpecTemplate };
export { propertyString } from "./property-accessor.js";
export { tableColumnSampleKeys } from "./table-columns.js";
export { documentDisplayRenderer, renderMarkVSpecHtml, renderMarkVSpecHtmlFragment, renderMarkVSpecHtmlFragments } from "./renderer.js";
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
