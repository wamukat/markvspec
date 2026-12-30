import { reportError, reportWarning } from "./report.js";
import { allResolvedLayoutGroups } from "./layout-resolution.js";
import { validateRepeatLayoutsAndChoices } from "./repeat-validator.js";
import { rowFromPlacementDiagnostics, validateMarkVSpecRowFromReferences } from "./row-from.js";
import { layoutWrapDiagnostics } from "./layout-domain.js";
import { formGroupLayoutTargets } from "./form-group-scope.js";
import { primaryDisplayState } from "./display-state.js";
import {
  actionIdPattern,
  conditionReferenceRegex,
  elementIdPattern,
  formGroupIdPattern,
  isLayoutItemId,
  isLocalId,
  isOpaqueExpression,
  isPresentationPanelId,
  requestParamSourceIdRegex,
  stripOpaqueExpressions
} from "./ids.js";
import { effectiveHistoryFields } from "./history.js";
import { isPreviewEvaluableCondition } from "./preview-condition.js";
import { createMarkVSpecDiagnostic } from "./diagnostic-messages.js";
import { validateBusinessRuleTrace } from "./business-rule-trace.js";
import { validateFieldValidationTrace } from "./field-validation-trace.js";
import {
  isInputElementType,
  isKnownElementType,
  validateElementProperties
} from "./element-validator.js";
import {
  parseDisplayMessageReference
} from "./display-effect.js";
import {
  formGroupUpdateTargetDiagnostic,
  presentationPanelTargetDiagnostic,
  validateDisplayEffectTarget,
  type DisplayEffectTargetValidationSupport
} from "./display-effect-validator.js";
import {
  isExternalTransitionTarget,
  validateViewContextsAndPreviewScenarios,
  type PreviewScenarioValidationSupport
} from "./preview-scenario-validator.js";
import {
  findMarkdownEntityReferencesInLines,
  resolveMarkVSpecEntityReference
} from "./entity-reference.js";
import {
  classifyMarkVSpecProcessStep,
  processParamDetails,
  processRequestDetail
} from "./action-process-read-model.js";
import { actionTriggerReadModel } from "./action-envelope-read-model.js";
import {
  processStepLabel,
  validateProcessBusinessRulePlacement,
  validateProcessCaseFlowPlacement,
  validateProcessDataReferences,
  validateProcessGranularity,
  validateProcessStepReferences,
  validateSuspiciousProcessCaseResponse,
  validateUnsupportedProcessLevelPartial,
  type ActionProcessValidationSupport
} from "./action-process-validator.js";
import {
  splitReferenceList,
  validateBusinessRuleOutcomeCaseName,
  validateValidationErrorCodes,
  validateValidationRules,
  validateValidationScopeAndRun,
  validateValidationTargets,
  validationPropertyValues,
  type BusinessRuleOutcomeDiagnosticSupport,
  type ValidationRuleDiagnosticContext,
  type ValidationTargetDiagnosticContext
} from "./validation-diagnostics-validator.js";
import {
  propertyFirstString,
  propertyList,
  propertyLocation,
  propertyString,
  stringProperty
} from "./property-accessor.js";
import { entityMarkerReadModels } from "./entity-marker-read-model.js";
import {
  anchoredOverlayReference,
  controlledPanelReferences,
  elementDomainFor
} from "./element-domain.js";
import type {
  MarkVSpecActionOutcome,
  MarkVSpecDiagnostic,
  MarkVSpecDiagnosticSeverity,
  MarkVSpecElement,
  MarkVSpecLayoutGroup,
  MarkVSpecParseResult,
  MarkVSpecProcessStep,
  MarkVSpecRouteParam,
  SourceLocation
} from "./types.js";

const layoutKinds = new Set(["stack", "row", "grid", "inline"]);
const partialIdRegex = /^PRT-[\p{L}\p{N}-]+$/u;
const actionEvents = new Set(["click", "change", "submit", "focus", "blur", "open", "close"]);
const actionLifecycleEvents = new Set(["response"]);
const canonicalDocumentLifecycleEvents = new Set(["page.load", "partial.render"]);
const elementIdRegex = new RegExp(String.raw`^${elementIdPattern}$`, "u");
const formGroupIdRegex = new RegExp(String.raw`^${formGroupIdPattern}$`, "u");
const markerRegex = /^[A-Za-z0-9][A-Za-z0-9_-]{0,11}$/u;
const multiInitialValueOptionElementTypes = new Set(["MultiSelect", "CheckboxGroup"]);
const actionProcessValidationSupport: ActionProcessValidationSupport = {
  firstPropertyLocation,
  requestParamSourceId,
  splitReferenceList
};
const displayEffectTargetValidationSupport: DisplayEffectTargetValidationSupport = {
  firstPropertyLine,
  checkLayoutTargetViewportCoverage
};
const previewScenarioValidationSupport: PreviewScenarioValidationSupport = {
  extractRoutePlaceholders,
  firstPropertyLine
};
const businessRuleOutcomeDiagnosticSupport: BusinessRuleOutcomeDiagnosticSupport = {
  firstPropertyLine,
  processStepLabel
};

function indexById<T extends { id: string }>(items: T[]): Map<string, T> {
  return new Map(items.map(item => [item.id, item]));
}

export function validateMarkVSpec(
  result: MarkVSpecParseResult,
  defaultStateLine = 1,
  deferSharedViews = false
): MarkVSpecDiagnostic[] {
  const diagnostics = result.diagnostics;
  const layoutIds = new Set(result.layoutGroups.map((group) => group.id));
  const allLayoutGroups = allResolvedLayoutGroups(result);
  const targetLayoutIds = new Set(allLayoutGroups.map(group => group.id).filter(id => !isPresentationPanelId(id)));
  const layoutIdsByViewport = mapLayoutIdsByViewport(result.layoutGroups);
  const elementsById = indexById(result.elements);
  const elementIds = new Set(elementsById.keys());
  const formGroupIds = new Set(result.formGroups.map((formGroup) => formGroup.id));
  const validationTargetDiagnosticContext: ValidationTargetDiagnosticContext = {
    layoutIds: targetLayoutIds,
    elementIds,
    formGroupIds
  };
  const validationRuleDiagnosticContext: ValidationRuleDiagnosticContext = {
    elementIds,
    elementsById,
    formGroupIds
  };
  const actionIds = new Set(result.actions.map((action) => action.id));
  const validationsById = indexById(result.validations);
  const validationIds = new Set(validationsById.keys());
  const rulesById = indexById(result.rules);
  const ruleIds = new Set(rulesById.keys());
  const errorCodeIds = new Set(result.errorCodes.map((errorCode) => errorCode.id));
  const stateNames = new Set(result.states.map((state) => state.name));
  const viewContextSampleNames = new Set(result.viewContextSamples.map((sample) => sample.name));
  const localIds = new Set([...targetLayoutIds, ...elementIds, ...actionIds, ...validationIds, ...ruleIds, ...errorCodeIds]);
  const processMarkersByAction = new Map(result.actions.map((action) => [
    action.id,
    new Set(action.processSteps.map((step) => step.marker).filter((marker): marker is string => Boolean(marker)))
  ]));
  validateControlledPanelLayoutUsage(result, targetLayoutIds, diagnostics);
  const referencedPartialIds = new Map<string, SourceLocation>();
  const layoutsById = indexById(allLayoutGroups);

  function missingParamSourceId(source: string): string | undefined {
    const id = requestParamSourceId(source);
    return id && isLocalId(id) && !layoutIds.has(id) && !elementIds.has(id) ? id : undefined;
  }

  function validateRouteParamSources(owner: string, params: MarkVSpecRouteParam[]): void {
    for (const param of params) {
      const sourceId = missingParamSourceId(param.source);
      if (sourceId) {
        reportError(
          diagnostics,
          `${owner} route parameter ${param.name} references missing source ${sourceId}.`,
          param.location.line
        );
      }
    }
  }

  function validateUpdateTarget(
    label: string,
    owner: { target?: string; propertyLocations: Record<string, SourceLocation[]> },
    fallbackLine: number
  ): void {
    const target = owner.target;
    if (!target) return;
    const line = firstPropertyLine(owner, "target") ?? fallbackLine;
    if (isPresentationPanelId(target)) {
      diagnostics.push(presentationPanelTargetDiagnostic(label, target, line));
    } else if (formGroupIdRegex.test(target)) {
      diagnostics.push(formGroupUpdateTargetDiagnostic(label, target, line));
    } else if (isLocalId(target) && !targetLayoutIds.has(target) && !elementIds.has(target)) {
      diagnostics.push({
        severity: "error",
        message: `${label} targets missing layout or element ${target}.`,
        line
      });
    } else if (layoutIds.has(target)) {
      checkLayoutTargetViewportCoverage(target, layoutIdsByViewport, diagnostics, line, `${label} targets layout`);
    }
  }

  validateTemplateScreenTopLevelLayouts(result, diagnostics);
  validateRepeatLayoutsAndChoices(result, diagnostics);
  validateMarkVSpecRowFromReferences(result, diagnostics);
  const awaitsTemplate = result.screen.type === "screen" && (deferSharedViews || result.screen.template || result.screen.templateSrc);
  if (!awaitsTemplate) diagnostics.push(...rowFromPlacementDiagnostics(result));
  checkDuplicateLayoutGroups(result.layoutGroups, diagnostics);
  checkDuplicates(result.elements, "element", diagnostics);
  checkDuplicates(result.formGroups, "form group", diagnostics);
  checkDuplicates(result.actions, "action", diagnostics);
  checkDuplicates(result.validations, "validation", diagnostics);
  checkDuplicates(result.rules, "rule", diagnostics);
  validateBusinessRuleTrace(result, diagnostics);
  validateFieldValidationTrace(result, diagnostics);
  checkDuplicates(result.errorCodes, "error code", diagnostics);
  checkDuplicates(result.states.map((state) => ({ id: state.name, location: state.location })), "state", diagnostics);
  checkDuplicates(result.viewContexts.map((context) => ({ id: context.name, location: context.location })), "view context", diagnostics);
  checkDuplicates(result.viewContextSamples.map((sample) => ({ id: sample.name, location: sample.location })), "view context sample", diagnostics);
  checkDuplicates(result.previewScenarios.map((scenario) => ({ id: scenario.name, location: scenario.location })), "preview scenario", diagnostics);
  validateViewContextsAndPreviewScenarios({
    result,
    deferSharedViews: result.screen.type === "screen" && Boolean(deferSharedViews || result.screen.template || result.screen.templateSrc),
    viewContextSampleNames,
    stateNames,
    elementsById,
    diagnostics,
    support: previewScenarioValidationSupport
  });
  checkDuplicateLayoutMarkers(result.layoutGroups.filter((group) => !isPresentationPanelId(group.id)), diagnostics);
  checkConsistentLayoutMarkers(result.layoutGroups.filter((group) => !isPresentationPanelId(group.id)), diagnostics);
  checkMarkers(
    entityMarkerReadModels(allLayoutGroups.filter((group) => !isPresentationPanelId(group.id))),
    "layout",
    diagnostics
  );
  checkMarkers(
    entityMarkerReadModels(result.formGroups),
    "form group",
    diagnostics
  );
  checkMarkers(
    [
      ...entityMarkerReadModels(result.validations),
      ...entityMarkerReadModels(result.rules)
    ],
    "message",
    diagnostics
  );
  checkMarkers(
    entityMarkerReadModels(result.errorCodes),
    "error code",
    diagnostics
  );
  checkMarkers(
    entityMarkerReadModels(result.elements),
    "element",
    diagnostics
  );
  checkMarkers(
    entityMarkerReadModels(result.actions),
    "action",
    diagnostics
  );
  checkDuplicateMarkers(
    entityMarkerReadModels(result.formGroups),
    "form group",
    diagnostics
  );
  checkDuplicateMarkers(
    [
      ...entityMarkerReadModels(result.validations),
      ...entityMarkerReadModels(result.rules)
    ],
    "message",
    diagnostics
  );
  checkDuplicateMarkers(
    entityMarkerReadModels(result.errorCodes),
    "error code",
    diagnostics
  );
  checkDuplicateMarkers(
    entityMarkerReadModels(result.elements),
    "element",
    diagnostics
  );
  checkDuplicateMarkers(
    entityMarkerReadModels(result.actions),
    "action",
    diagnostics
  );

  const initialStates = result.states.filter((state) => state.initial);
  const preInitialStates = result.states.filter((state) => state.preInitial);
  const requested = result.screen.defaultState;
  if (requested && (!stateNames.has(requested) || preInitialStates.some(s => s.name === requested))) {
    const fallback = primaryDisplayState(result);
    reportWarning(
      diagnostics,
      stateNames.has(requested)
        ? `Default display state ${requested} is pre-initial.` + (fallback ? ` Using ${fallback.name}.` : "")
        : `Default display state ${requested} is not defined in States.`,
      defaultStateLine
    );
  }

  if (result.screen.route && /\{[A-Za-z][A-Za-z0-9_-]*\}/u.test(result.screen.route)) {
    reportError(
      diagnostics,
      "Screen route uses unsupported {param} placeholder syntax. Use :param, for example /users/:userId.",
      1
    );
  }
  validateRouteParameterReferences(result, diagnostics);
  validateMarkdownEntityReferences(result, diagnostics);

  if (result.states.length > 0 && initialStates.length === 0) {
    const firstDisplayState = result.states.find((state) => !state.preInitial) ?? result.states[0];
    reportWarning(
      diagnostics,
      preInitialStates.length
        ? firstDisplayState?.preInitial ? "No displayable initial state." : `No initial state is marked; using ${firstDisplayState.name}.`
        : "No initial state is marked; the first state will be treated as initial.",
      firstDisplayState?.location.line
    );
  } else if (initialStates.length > 1) {
    reportWarning(diagnostics, "Multiple states are marked initial.", initialStates[1]?.location.line);
  }
  if (preInitialStates.length > 1) {
    reportWarning(
      diagnostics,
      "Multiple states are marked pre-initial; only the first pre-initial state is used for page.load entry checks.",
      preInitialStates[1]?.location.line
    );
  }
  validatePageLoadPreInitialState(result, diagnostics);

  validateLayoutGroups(result.layoutGroups, layoutIdsByViewport, elementIds, localIds, stateNames, diagnostics, referencedPartialIds, "document");

  const slotContentScopes = new Map<string, MarkVSpecParseResult["slotContents"][number]>();
  for (const slot of result.slotContents) {
    const scopeKey = `${slot.name}:${slot.viewport ?? ""}`;
    const existing = slotContentScopes.get(scopeKey);
    if (existing) {
      reportWarning(
        diagnostics,
        `Duplicate slot content for ${slot.name}${slot.viewport ? ` in viewport ${slot.viewport}` : ""}.`,
        slot.location.line
      );
    } else {
      slotContentScopes.set(scopeKey, slot);
    }
    validateLayoutGroups(slot.layoutGroups, mapLayoutIdsByViewport(slot.layoutGroups), elementIds, localIds,
      stateNames, diagnostics, referencedPartialIds, "slot");
  }

  for (const element of result.elements) {
    if (!isKnownElementType(element.type)) {
      diagnostics.push(createMarkVSpecDiagnostic(
        "warning",
        "element.unknownType",
        { type: element.type },
        element.location.line
      ));
    } else {
      validateElementProperties(element, result, diagnostics);
    }

    const action = element.properties["action"];
    if (typeof action === "string" && !actionIds.has(action)) {
      reportError(
        diagnostics,
        `Element ${element.id} references missing action ${action}.`,
        firstPropertyLine(element, "action") ?? element.location.line
      );
    }
    validateDialogActions(element, elementsById, actionIds, diagnostics);
    validateSelectInitialValue(element, diagnostics);
    validatePanelItemElement(element, targetLayoutIds, actionIds, stateNames, diagnostics);
    validateAnchoredOverlayElement(element, elementIds, diagnostics);
    validateDisclosureElement(element, targetLayoutIds, stateNames, diagnostics);
    validateActionMenuElement(element, actionIds, stateNames, diagnostics);

    validateRouteParamSources(`Element ${element.id}`, element.routeParams);

    for (const [key, conditions] of [
      ["visible when", element.visibleWhen],
      ["hidden when", element.hiddenWhen],
      ["disabled when", element.disabledWhen],
      ["open when", element.openWhen]
    ] as const) {
      conditions.forEach((condition, index) => {
        const line = element.propertyLocations[key]?.[index]?.line ?? element.location.line;
        if (key !== "open when") warnCommaSeparatedStates(key, condition, stateNames, diagnostics, line);
        checkConditionReferences(condition, localIds, diagnostics, line, "warning");
      });
    }
  }

  for (const event of result.events) {
    if (!actionIds.has(event.actionId)) {
      reportError(
        diagnostics,
        `Event ${event.event} references missing action ${event.actionId}.`,
        event.location.line
      );
    }
    if (!canonicalDocumentLifecycleEvents.has(event.event)) {
      const severity = /^[A-Za-z][A-Za-z0-9_-]*\.[A-Za-z][A-Za-z0-9_-]*$/u.test(event.event) ? "error" : "warning";
      diagnostics.push({
        severity,
        message: `Event ${event.event} is not supported. Use page.load or partial.render.`,
        line: event.location.line
      });
    }
    if (/^E-[\p{L}\p{N}-]+\.[A-Za-z][A-Za-z0-9_-]*$/u.test(event.event)) {
      reportError(
        diagnostics,
        `Event ${event.event} is a user operation. Connect user operations with Element action: instead of ## Events.`,
        event.location.line
      );
    }
  }

  for (const action of result.actions) {
    function validateOutcome(outcome: MarkVSpecActionOutcome, step?: MarkVSpecProcessStep) {
      const location = step?.location ?? action.location;
      const prefix = step ? `process step ${step.name} ` : "";
      const displayPrefix = step ? `process step ${processStepLabel(step)} ` : "";
      validateUpdateTarget(`Action ${action.id} ${prefix}${outcome.result} outcome`, outcome, location.line);
      validateOutcomeTransitionTarget(outcome, stateNames, diagnostics);
      validateUpdateMode(action.id, outcome, diagnostics, `${prefix}case ${outcome.result}`);
      validateOutcomeReferences(action.id, outcome, errorCodeIds, ruleIds, diagnostics);
      collectPartialReference(outcome.content, firstPropertyLocation(outcome, "content") ?? outcome.location ?? location, referencedPartialIds);
      validateDisplayEffect(action.id, `${displayPrefix}case ${outcome.result}`, outcome.display, targetLayoutIds, elementIds,
        layoutsById, elementsById, validationsById, rulesById, layoutIdsByViewport, diagnostics, referencedPartialIds);
    }

    const trigger = actionTriggerReadModel(action);
    const triggerLine = action.triggeredByLocation?.line ?? action.location.line;
    if (trigger.kind === "missing") {
      diagnostics.push(createMarkVSpecDiagnostic(
        "warning",
        "action.missingTrigger",
        { actionId: action.id },
        action.location.line
      ));
    } else if (trigger.kind === "invalid-element") {
      reportError(
        diagnostics,
        `Action ${action.id} has invalid trigger ${trigger.raw}. Expected E-*.event.`,
        triggerLine
      );
    } else if (trigger.kind === "process-lifecycle" || trigger.kind === "action-lifecycle") {
      const sourceActionId = trigger.sourceActionId ?? "";
      const processMarker = trigger.processMarker ?? "";
      const event = trigger.lifecycleEvent ?? "";
      if (!actionIds.has(sourceActionId)) {
        reportError(
          diagnostics,
          `Action ${action.id} trigger references missing action ${sourceActionId}.`,
          triggerLine
        );
      } else if (trigger.kind === "process-lifecycle" && !result.actions.find((candidate) => candidate.id === sourceActionId)
        ?.processSteps.some((step) => step.marker === processMarker)) {
        reportError(
          diagnostics,
          `Action ${action.id} trigger references missing process ${sourceActionId}.${processMarker}.`,
          triggerLine
        );
      } else if (trigger.kind === "action-lifecycle" && event === "response") {
        reportError(
          diagnostics,
          `Action ${action.id} trigger ${action.triggeredBy} is ambiguous. Use A-ActionId.P-marker.response.`,
          triggerLine
        );
      } else if (!actionLifecycleEvents.has(event)) {
        reportWarning(
          diagnostics,
          `Action ${action.id} uses unsupported action lifecycle event ${event}.`,
          triggerLine
        );
      }
    } else if (trigger.kind === "element" && trigger.elementId && !elementIds.has(trigger.elementId)) {
      reportError(
        diagnostics,
        `Action ${action.id} trigger references missing element ${trigger.elementId}.`,
        triggerLine
      );
    } else if (trigger.kind === "element" && trigger.elementEvent && !actionEvents.has(trigger.elementEvent)) {
      reportWarning(
        diagnostics,
        `Action ${action.id} uses unsupported event ${trigger.elementEvent}.`,
        triggerLine
      );
    } else if (trigger.raw && trigger.kind === "unknown") {
      diagnostics.push(createMarkVSpecDiagnostic(
        "warning",
        "action.invalidTrigger",
        { actionId: action.id, trigger: trigger.raw },
        triggerLine
      ));
    }

    if (trigger.kind === "process-lifecycle" && trigger.sourceActionId && trigger.processMarker
      && trigger.lifecycleEvent === "response") {
      const receivesTriggeredResponse = action.processSteps.some((step) => step.receives.some((receive) => receive.value === trigger.raw));
      if (!receivesTriggeredResponse) {
        reportWarning(
          diagnostics,
          `Action ${action.id} is triggered by ${trigger.raw} but no process receives that response.`,
          triggerLine
        );
      }
    }

    validateUpdateTarget(`Action ${action.id}`, action, action.location.line);

    validateRouteParamSources(`Action ${action.id}`, action.routeParams);

    for (const outcome of action.outcomes) {
      validateRouteParamSources(`Action ${action.id} case ${outcome.result}`, outcome.routeParams);
    }
    for (const step of action.processSteps) {
      for (const outcome of step.outcomes) {
        validateRouteParamSources(`Action ${action.id} process step ${step.name} case ${outcome.result}`, outcome.routeParams);
      }
    }

    const parallelGroups = new Set(action.processSteps.map((step) => step.parallelGroup).filter((group): group is string => Boolean(group)));
    const seenProcessMarkers = new Set<string>();

    for (const step of action.processSteps) {
      if (step.marker) {
        if (seenProcessMarkers.has(step.marker)) {
          reportError(
            diagnostics,
            `Action ${action.id} has duplicate process marker ${step.marker}.`,
            step.location.line
          );
        }
        seenProcessMarkers.add(step.marker);
      }

      const kind = classifyMarkVSpecProcessStep(step);
      if (kind === "HttpRequest" && !processRequestDetail(step, kind)) {
        reportWarning(
          diagnostics,
          `Action ${action.id} request process step has no request line such as POST /path.`,
          step.location.line
        );
      }
      for (const detail of processParamDetails(step, kind)) {
        const sourceId = missingParamSourceId(detail.value);
        if (sourceId) {
          reportError(
            diagnostics,
            `Action ${action.id} process step ${processStepLabel(step)} parameter ${detail.key} references missing source ${sourceId}.`,
            detail.location.line
          );
        }
      }

      if (kind === "Resolve") {
        if (!step.resolveGroup) {
          reportWarning(
            diagnostics,
            `Action ${action.id} Resolve step must specify a parallel group with group: initial-load.`,
            step.location.line
          );
        } else if (!parallelGroups.has(step.resolveGroup)) {
          reportError(
            diagnostics,
            `Action ${action.id} Resolve step references missing parallel group ${step.resolveGroup}.`,
            firstPropertyLine(step, "resolve") ?? step.location.line
          );
        }
      }
    }

    const transitionResults = new Set(action.transitions.map((transition) => transition.result).filter((result): result is string => Boolean(result)));
    const responseResults = new Set(action.responses.map((response) => response.result));
    for (const response of action.responses) {
      if (!transitionResults.has(response.result)) {
        reportWarning(
          diagnostics,
          `Action ${action.id} defines ${response.result} response but has no ${response.result} transition.`,
          response.location.line
        );
      }
    }

    for (const outcome of action.outcomes) {
      validateBusinessRuleOutcomeCaseName(action.id, undefined, outcome, diagnostics, businessRuleOutcomeDiagnosticSupport);

      if (!hasActionOutcomeDetails(outcome) && !outcome.to && !transitionResults.has(outcome.result) && !responseResults.has(outcome.result)) {
        reportWarning(
          diagnostics,
          `Action ${action.id} defines ${outcome.result} case but it has no response, state, navigate, or update details.`,
          outcome.location?.line ?? firstOutcomeLine(outcome) ?? action.location.line
        );
      }

      if (hasOutcomeDetailsThatRequireTransition(outcome) && !outcome.to && !transitionResults.has(outcome.result)) {
        reportWarning(
          diagnostics,
          `Action ${action.id} defines ${outcome.result} outcome details but has no ${outcome.result} transition.`,
          firstOutcomeLine(outcome) ?? action.location.line
        );
      }

      validateOutcome(outcome);
    }

    for (const step of action.processSteps) {
      const kind = classifyMarkVSpecProcessStep(step);
      if (step.supersedeRequestsIn && !targetLayoutIds.has(step.supersedeRequestsIn.layoutId)) {
        const { layoutId, location } = step.supersedeRequestsIn;
        diagnostics.push(createMarkVSpecDiagnostic("error", "action.request.supersedeMissingLayout", { layoutId }, location.line));
      }
      for (const [key, conditions] of [
        ["when", step.when],
        ["skip when", step.skipWhen]
      ] as const) {
        conditions.forEach((condition, index) => {
          checkConditionReferences(
            condition,
            localIds,
            diagnostics,
            step.propertyLocations[key]?.[index]?.line ?? step.location.line,
            "warning"
          );
        });
      }

      validateUpdateTarget(`Action ${action.id} process step ${step.name}`, step, step.location.line);

      validateUpdateMode(action.id, step, diagnostics, `process step ${step.name}`);
      validateProcessStepReferences(action.id, step, validationIds, errorCodeIds, diagnostics, actionProcessValidationSupport);
      validateProcessGranularity(action.id, step, diagnostics, actionProcessValidationSupport);
      validateUnsupportedProcessLevelPartial(action.id, step, diagnostics);
      validateProcessBusinessRulePlacement(action.id, step, diagnostics);
      validateProcessDataReferences(action.id, step, actionIds, processMarkersByAction, layoutIds, elementIds, diagnostics, actionProcessValidationSupport);
      collectPartialReference(step.content, firstPropertyLocation(step, "content") ?? step.location, referencedPartialIds);
      validateDisplayEffect(action.id, `process step ${processStepLabel(step)}`, step.display, targetLayoutIds, elementIds, layoutsById, elementsById, validationsById, rulesById, layoutIdsByViewport, diagnostics, referencedPartialIds);

      for (const outcome of step.outcomes) {
        validateBusinessRuleOutcomeCaseName(action.id, step, outcome, diagnostics, businessRuleOutcomeDiagnosticSupport);
        validateProcessCaseFlowPlacement(action.id, step, outcome, diagnostics);
        validateSuspiciousProcessCaseResponse(action.id, step, outcome, diagnostics);

        if (step.parallelGroup && outcome.flow === "stop") {
          reportWarning(
            diagnostics,
            `Action ${action.id} parallel process step ${step.name} case ${outcome.result} should continue and leave final state decisions to a Resolve step.`,
            firstPropertyLine(outcome, "flow") ?? outcome.location?.line ?? step.location.line
          );
        }

        if (step.parallelGroup && outcome.to) {
          diagnostics.push(createMarkVSpecDiagnostic(
            "warning",
            "action.parallelProcess.caseShouldNotSetStateOrNavigate",
            { actionId: action.id, stepName: step.name, result: outcome.result },
            firstPropertyLine(outcome, "state") ?? firstPropertyLine(outcome, "navigate") ?? firstOutcomeLine(outcome) ?? step.location.line
          ));
        }

        if (!hasActionOutcomeDetails(outcome) && !outcome.to) {
          reportWarning(
            diagnostics,
            `Action ${action.id} process step ${step.name} defines ${outcome.result} case but it has no response, state, navigate, or update details.`,
            outcome.location?.line ?? firstOutcomeLine(outcome) ?? step.location.line
          );
        }

        if (!step.parallelGroup && hasOutcomeDetailsThatRequireTransition(outcome) && !outcome.to) {
          reportWarning(
            diagnostics,
            `Action ${action.id} process step ${step.name} defines ${outcome.result} outcome details but has no ${outcome.result} transition.`,
            firstOutcomeLine(outcome) ?? step.location.line
          );
        }

        if (kind === "Immediate" && outcome.response && !transitionResults.has(outcome.result)) {
          reportWarning(
            diagnostics,
            `Action ${action.id} process step ${step.name} defines ${outcome.result} response but has no ${outcome.result} transition.`,
            outcome.response.location.line
          );
        }

        validateOutcome(outcome, step);
      }
    }

    for (const transition of action.transitions) {
      if (!stateNames.has(transition.from)) {
        reportError(
          diagnostics,
          `Transition references missing source state ${transition.from}.`,
          transition.location.line
        );
      }

      if (!isExternalTransitionTarget(transition.to) && !stateNames.has(transition.to)) {
        reportError(
          diagnostics,
          `Transition references missing target state ${transition.to}.`,
          transition.location.line
        );
      }
    }
  }

  validateFormGroups(result, elementsById, actionIds, diagnostics);

  for (const validation of result.validations) {
    validateValidationTargets(validation, validationTargetDiagnosticContext, diagnostics);
    validateValidationRules(validation, validationRuleDiagnosticContext, diagnostics);
    validateValidationErrorCodes(validation, errorCodeIds, diagnostics);
    validateValidationScopeAndRun(validation, diagnostics);
  }

  for (const errorCode of result.errorCodes) {
    validateErrorCode(errorCode, ruleIds, targetLayoutIds, elementIds, diagnostics);
  }

  validateHistory(result, diagnostics);

  validateReferencedPartialIds(result, referencedPartialIds, diagnostics);

  return diagnostics;
}

function validateHistory(result: MarkVSpecParseResult, diagnostics: MarkVSpecDiagnostic[]): void {
  const schema = effectiveHistoryFields(result.historyFields);
  const schemaByKey = new Map(schema.map((field) => [field.key, field]));

  checkDuplicates(result.historyFields.map((field) => ({ id: field.key, location: field.location })), "history field", diagnostics);

  for (const field of result.historyFields) {
    if (field.rawType && field.rawType !== "string" && field.rawType !== "date") {
      reportWarning(
        diagnostics,
        `History field ${field.key} type ${field.rawType} is not recognized. Use string or date.`,
        field.location.line
      );
    }
  }

  for (const entry of result.historyEntries) {
    for (const field of schema) {
      if (field.required && !entry.fields[field.key]) {
        reportError(
          diagnostics,
          `History ${entry.version} is missing required field ${field.key}.`,
          entry.location.line
        );
      }
    }

    for (const [key, value] of Object.entries(entry.fields)) {
      const field = schemaByKey.get(key);
      const line = entry.fieldLocations[key]?.[0]?.line ?? entry.location.line;
      if (!field) {
        diagnostics.push({
          severity: "warning",
          message: `History ${entry.version} uses undefined field ${key}.`,
          line
        });
        continue;
      }
      if (field.type === "date" && value && !isIsoDate(value)) {
        diagnostics.push({
          severity: "warning",
          message: `History ${entry.version} field ${key} must be a date in YYYY-MM-DD format.`,
          line
        });
      }
    }
  }
}

function validateMarkdownEntityReferences(
  result: MarkVSpecParseResult,
  diagnostics: MarkVSpecDiagnostic[]
): void {
  const proseBlocks: string[][] = [];
  const pushLines = (lines: string[] | undefined): void => {
    if (lines && lines.length > 0) {
      proseBlocks.push(lines);
    }
  };

  if (result.screen.description) {
    pushLines(result.screen.description.split(/\r?\n/u));
  }
  for (const section of result.sectionProse) {
    pushLines(section.overview);
    pushLines(section.notes);
  }
  for (const note of result.notes) {
    pushLines(note.lines);
  }
  for (const entity of [
    ...result.layoutGroups,
    ...result.slotContents.flatMap((slot) => slot.layoutGroups),
    ...result.slotDefinitions,
    ...result.elements,
    ...result.formGroups,
    ...result.actions,
    ...result.validations,
    ...result.rules,
    ...result.errorCodes
  ]) {
    pushLines(entity.overview);
    pushLines(entity.notes);
  }
  for (const rule of result.rules) {
    pushLines(rule.bodyLines);
    pushLines(rule.bullets.map((bullet) => bullet.text));
  }
  for (const errorCode of result.errorCodes) {
    pushLines(errorCode.bullets.map((bullet) => bullet.text));
  }
  for (const entry of result.historyEntries) {
    pushLines(entry.bodyLines);
  }

  const missingIds = new Set<string>();
  for (const lines of proseBlocks) {
    for (const id of findMarkdownEntityReferencesInLines(lines)) {
      if (!resolveMarkVSpecEntityReference(result, id)) {
        missingIds.add(id);
      }
    }
  }

  for (const id of missingIds) {
    diagnostics.push({
      severity: "warning",
      message: `Reference #{${id}} does not match any MarkVSpec entity.`
    });
  }
}

function isIsoDate(value: string): boolean {
  const match = /^(\d{4})-(\d{2})-(\d{2})$/u.exec(value);
  if (!match) {
    return false;
  }
  const year = Number(match[1]);
  const month = Number(match[2]);
  const day = Number(match[3]);
  const date = new Date(Date.UTC(year, month - 1, day));
  return date.getUTCFullYear() === year && date.getUTCMonth() === month - 1 && date.getUTCDate() === day;
}

function validateFormGroups(
  result: MarkVSpecParseResult,
  elementsById: Map<string, MarkVSpecElement>,
  actionIds: Set<string>,
  diagnostics: MarkVSpecDiagnostic[]
): void {
  if (result.formGroups.length === 0) {
    return;
  }

  const layoutsByViewport = new Map<string, MarkVSpecLayoutGroup[]>();
  for (const layout of result.layoutGroups) {
    const layouts = layoutsByViewport.get(layout.viewport) ?? [];
    layouts.push(layout);
    layoutsByViewport.set(layout.viewport, layouts);
  }
  const resolvedFormGroups = new Set([
    ...layoutsByViewport.values(),
    ...result.slotContents.map((slot) => slot.layoutGroups)
  ].flatMap((layouts) => [...formGroupLayoutTargets(result.formGroups, layouts).keys()]));

  for (const formGroup of result.formGroups) {
    let hasMissingField = false;
    for (const field of formGroup.fields) {
      const element = elementsById.get(field.elementId);
      if (!element) {
        hasMissingField = true;
        reportError(
          diagnostics,
          `FormGroup ${formGroup.id} field references missing element ${field.elementId}.`,
          field.location.line
        );
        continue;
      }
      if (!elementDomainFor(element).isFormControl()) {
        reportWarning(
          diagnostics,
          `FormGroup ${formGroup.id} field ${field.elementId} is ${element.type}, which is not an input element.`,
          field.location.line
        );
      }
    }

    if (formGroup.submit && !actionIds.has(formGroup.submit.actionId)) {
      reportError(
        diagnostics,
        `FormGroup ${formGroup.id} submit references missing action ${formGroup.submit.actionId}.`,
        formGroup.submit.location.line
      );
    }

    if (!hasMissingField && formGroup.fields.length > 0 && !resolvedFormGroups.has(formGroup)) {
      reportWarning(
        diagnostics,
        `FormGroup ${formGroup.id} scope cannot be resolved to a layout group. Preview will show the form group only in details.`,
        formGroup.location.line
      );
    }
  }
}

function validateErrorCode(
  errorCode: MarkVSpecParseResult["errorCodes"][number],
  ruleIds: Set<string>,
  layoutIds: Set<string>,
  elementIds: Set<string>,
  diagnostics: MarkVSpecDiagnostic[]
): void {
  for (const key of ["business rule", "target", "message", "display"]) {
    if (validationPropertyValues(errorCode, key).length === 0) {
      reportError(diagnostics, `Error code ${errorCode.id} must define ${key}.`, errorCode.location.line);
    }
  }

  validationPropertyValues(errorCode, "business rule").forEach((rule, index) => {
    if (rule && !ruleIds.has(rule)) {
      reportError(
        diagnostics,
        `Error code ${errorCode.id} references missing business rule ${rule}.`,
        errorCode.propertyLocations["business rule"]?.[index]?.line ?? errorCode.location.line
      );
    }
  });

  validationPropertyValues(errorCode, "target").forEach((target, index) => {
    if (isPresentationPanelId(target)) {
      diagnostics.push(presentationPanelTargetDiagnostic(`Error code ${errorCode.id}`, target, errorCode.propertyLocations["target"]?.[index]?.line ?? errorCode.location.line));
    } else if (isLocalId(target) && !layoutIds.has(target) && !elementIds.has(target)) {
      reportError(
        diagnostics,
        `Error code ${errorCode.id} targets missing layout or element ${target}.`,
        errorCode.propertyLocations["target"]?.[index]?.line ?? errorCode.location.line
      );
    }
  });

  const displays = new Set(["inline", "form", "global", "banner", "toast", "dialog", "none"]);
  validationPropertyValues(errorCode, "display").forEach((display, index) => {
    if (!displays.has(display)) {
      reportWarning(
        diagnostics,
        `Error code ${errorCode.id} display ${display} is not recognized. Use inline, form, global, banner, toast, dialog, or none.`,
        errorCode.propertyLocations["display"]?.[index]?.line ?? errorCode.location.line
      );
    }
  });
}

function collectPartialReference(
  value: string | undefined,
  location: SourceLocation | undefined,
  referencedPartialIds: Map<string, SourceLocation>
): void {
  if (!value || !partialIdRegex.test(value) || referencedPartialIds.has(value)) {
    return;
  }

  referencedPartialIds.set(value, location ?? { line: 1 });
}

function validateReferencedPartialIds(
  result: MarkVSpecParseResult,
  referencedPartialIds: Map<string, SourceLocation>,
  diagnostics: MarkVSpecDiagnostic[]
): void {
  for (const [partialId, location] of referencedPartialIds) {
    if (result.screen.references.partials[partialId]) {
      continue;
    }

    diagnostics.push(createMarkVSpecDiagnostic(
      "error",
      "partial.referenceMissing",
      { partialId },
      location.line
    ));
  }
}

function validateUpdateMode(
  actionId: string,
  owner: Pick<MarkVSpecActionOutcome | MarkVSpecProcessStep, "mode" | "propertyLocations">,
  diagnostics: MarkVSpecDiagnostic[],
  context: string
): void {
  if (owner.mode && owner.mode !== "replace") {
    reportWarning(
      diagnostics,
      `Action ${actionId} ${context} update mode ${owner.mode} is not supported yet. Use replace.`,
      firstPropertyLine(owner, "mode")
    );
  }
}

function validateDisplayPartialEffect(
  actionId: string,
  context: string,
  display: MarkVSpecActionOutcome["display"],
  layoutIds: Set<string>,
  elementIds: Set<string>,
  layoutsById: Map<string, MarkVSpecLayoutGroup>,
  diagnostics: MarkVSpecDiagnostic[]
): void {
  if (!display?.partial) {
    return;
  }

  const partialLine = firstPropertyLine(display, "partial") ?? display.location.line;
  const targetLine = firstPropertyLine(display, "target") ?? display.location.line;
  const target = display.target;

  if (display.element) {
    reportWarning(
      diagnostics,
      `Action ${actionId} ${context} display.partial ${display.partial} cannot be combined with display.element ${display.element}. Use exactly one display content source.`,
      firstPropertyLine(display, "element") ?? partialLine
    );
  }

  if (display.message) {
    reportWarning(
      diagnostics,
      `Action ${actionId} ${context} display.partial ${display.partial} cannot be combined with display.message ${display.message}. Use exactly one display content source.`,
      firstPropertyLine(display, "message") ?? partialLine
    );
  }

  if (!partialIdRegex.test(display.partial)) {
    return;
  }

  if (!target) {
    reportError(
      diagnostics,
      `Action ${actionId} ${context} display.partial ${display.partial} requires target to reference an L-* partial host.`,
      partialLine
    );
    return;
  }

  if (!layoutIds.has(target)) {
    const targetKind = elementIds.has(target) ? "element" : "missing layout";
    reportError(
      diagnostics,
      `Action ${actionId} ${context} display.partial ${display.partial} targets ${target}, but target must be an existing L-* partial host (${targetKind}).`,
      targetLine
    );
    return;
  }

  const targetLayout = layoutsById.get(target);
  const targetPartialId = targetLayout?.partial?.id;
  if (!targetPartialId) {
    reportError(
      diagnostics,
      `Action ${actionId} ${context} display.partial ${display.partial} targets ${target}, but layout ${target} is not a partial host with partial.id.`,
      targetLine
    );
    return;
  }

  if (targetPartialId !== display.partial) {
    reportError(
      diagnostics,
      `Action ${actionId} ${context} display.partial ${display.partial} targets ${target}, but layout ${target} declares partial.id ${targetPartialId}.`,
      partialLine
    );
  }
}

function validateDisplayEffect(
  actionId: string,
  context: string,
  display: MarkVSpecActionOutcome["display"],
  layoutIds: Set<string>,
  elementIds: Set<string>,
  layoutsById: Map<string, MarkVSpecLayoutGroup>,
  elementsById: Map<string, MarkVSpecElement>,
  validationsById: Map<string, MarkVSpecParseResult["validations"][number]>,
  rulesById: Map<string, MarkVSpecParseResult["rules"][number]>,
  layoutIdsByViewport: Map<string, Set<string>>,
  diagnostics: MarkVSpecDiagnostic[],
  referencedPartialIds: Map<string, SourceLocation>
): void {
  if (!display) {
    return;
  }
  validateDisplayEffectTarget({
    actionId,
    context,
    display,
    layoutIds,
    elementIds,
    elementsById,
    layoutIdsByViewport,
    diagnostics,
    support: displayEffectTargetValidationSupport
  });

  if (!display.element && !display.message && !display.partial) {
    reportError(
      diagnostics,
      `Action ${actionId} ${context} display effect must define element, message, or partial. Use element: for authored UI, message: for a V-*.messages/R-*.messages reference, or partial: for a PRT-* partial document.`,
      display.location.line
    );
  } else if (display.element && display.message) {
    reportWarning(
      diagnostics,
      `Action ${actionId} ${context} display effect defines both element and message. Use element: for rich UI or message: for simple validation text, but not both.`,
      firstPropertyLine(display, "message") ?? display.location.line
    );
  }

  validateDisplayPartialEffect(actionId, context, display, layoutIds, elementIds, layoutsById, diagnostics);

  if (display.element && (display.propertyLocations["element"]?.length ?? 0) > 1) {
    reportError(
      diagnostics,
      `Action ${actionId} ${context} display effect must define exactly one element.`,
      firstPropertyLine(display, "element") ?? display.location.line
    );
  } else if (display.element && (!isLayoutItemId(display.element) || (!display.element.startsWith("E-") && !display.element.startsWith("L-")))) {
    reportError(
      diagnostics,
      `Action ${actionId} ${context} display effect element must reference one E-* element or L-* layout.`,
      firstPropertyLine(display, "element") ?? display.location.line
    );
  } else if (display.element && !layoutIds.has(display.element) && !elementIds.has(display.element)) {
    reportError(
      diagnostics,
      `Action ${actionId} ${context} display effect references missing element or layout ${display.element}.`,
      firstPropertyLine(display, "element") ?? display.location.line
    );
  } else if (display.element && layoutIds.has(display.element)) {
    checkLayoutTargetViewportCoverage(
      display.element,
      layoutIdsByViewport,
      diagnostics,
      firstPropertyLine(display, "element") ?? display.location.line,
      `Action ${actionId} ${context} display effect references layout`
    );
  }

  if (display.message) {
    validateDisplayMessage(actionId, context, display, validationsById, rulesById, diagnostics);
  }

  if (display.partial) {
    if ((display.propertyLocations["partial"]?.length ?? 0) > 1) {
      reportError(
        diagnostics,
        `Action ${actionId} ${context} display effect must define exactly one partial.`,
        firstPropertyLine(display, "partial") ?? display.location.line
      );
    } else if (!partialIdRegex.test(display.partial)) {
      reportError(
        diagnostics,
        `Action ${actionId} ${context} display.partial ${display.partial} must use a PRT-* partial ID.`,
        firstPropertyLine(display, "partial") ?? display.location.line
      );
    } else {
      const partialLine = display.propertyLocations["partial"]?.[0] ?? display.location;
      collectPartialReference(display.partial, partialLine, referencedPartialIds);
    }
  }

  if (display.content) {
    reportError(
      diagnostics,
      `Action ${actionId} ${context} display.content is not supported. Define an E-* or L-* object and reference it with element:.`,
      firstPropertyLine(display, "content") ?? display.location.line
    );
  }

  if (display.contentSource.length > 0) {
    for (const source of display.contentSource) {
      const propertyName = source.key === "elements" ? "display.elements" : `display.content.${source.key}`;
      const guidance = source.key === "elements"
        ? "Use singular element: with one E-* element or L-* layout."
        : "Define an E-* or L-* object and reference it with element:.";
      reportError(
        diagnostics,
        `Action ${actionId} ${context} ${propertyName} is not supported. ${guidance}`,
        source.location.line
      );
    }
  }

  for (const source of display.contentSource) {
    if (source.key === "partial") {
      collectPartialReference(source.value, source.location, referencedPartialIds);
    }
  }
}

function validateDisplayMessage(
  actionId: string,
  context: string,
  display: MarkVSpecActionOutcome["display"],
  validationsById: Map<string, MarkVSpecParseResult["validations"][number]>,
  rulesById: Map<string, MarkVSpecParseResult["rules"][number]>,
  diagnostics: MarkVSpecDiagnostic[]
): void {
  if (!display?.message) {
    return;
  }

  const line = firstPropertyLine(display, "message") ?? display.location.line;
  const warn = (message: string) => diagnostics.push({
    severity: "warning", message: `Action ${actionId} ${context} display.message ${message}`, line
  });
  const reference = parseDisplayMessageReference(display.message);
  if (!reference) {
    warn(`${display.message} is not recognized. Use V-*.messages or R-*.messages.`);
    return;
  }

  const { sourceId, sourceKind } = reference;
  const validation = sourceKind === "validation";
  const label = validation ? "validation" : "business rule";
  const source = validation ? validationsById.get(sourceId) : rulesById.get(sourceId);
  if (!source) {
    warn(`references missing ${label} ${sourceId}.`);
    return;
  }
  const prefix = `references ${label} ${sourceId}, but it defines no`;
  const checkMarker = () => {
    if (!validationPropertyValues(source, "marker").length) {
      warn(`${prefix} marker. Preview will use the ${label} ID as the display marker.`);
    }
  };
  // Validation and rule diagnostics have different established orders.
  if (validation) checkMarker();
  if ((validation || !validationPropertyValues(source, "messages").length) && !validationPropertyValues(source, "message").length) {
    warn(`${prefix} message${validation ? "" : " text"}.`);
  }
  if (!validation) checkMarker();
}

function validateDialogActions(
  element: MarkVSpecElement,
  elementsById: Map<string, MarkVSpecElement>,
  actionIds: Set<string>,
  diagnostics: MarkVSpecDiagnostic[]
): void {
  if (element.type !== "Dialog") {
    return;
  }

  const actionButtonIds = commaListProperty(element, "actions");
  if (actionButtonIds.length === 0) {
    reportWarning(
      diagnostics,
      `Dialog ${element.id} should define actions with at least one Button element.`,
      element.location.line
    );
    return;
  }

  for (const buttonId of actionButtonIds) {
    const button = elementsById.get(buttonId);
    if (!button) {
      reportError(
        diagnostics,
        `Dialog ${element.id} actions references missing button element ${buttonId}.`,
        firstPropertyLine(element, "actions") ?? element.location.line
      );
      continue;
    }
    if (button.type !== "Button") {
      reportWarning(
        diagnostics,
        `Dialog ${element.id} actions should reference Button elements; ${buttonId} is ${button.type}.`,
        firstPropertyLine(element, "actions") ?? element.location.line
      );
      continue;
    }
    const action = stringProperty(button, "action");
    if (!action) {
      reportWarning(
        diagnostics,
        `Dialog ${element.id} button ${buttonId} should reference an action.`,
        button.location.line
      );
    } else if (!actionIds.has(action)) {
      reportError(
        diagnostics,
        `Dialog ${element.id} button ${buttonId} references missing action ${action}.`,
        firstPropertyLine(button, "action") ?? button.location.line
      );
    }
  }
}

function validateOutcomeReferences(
  actionId: string,
  outcome: MarkVSpecActionOutcome,
  errorCodeIds: Set<string>,
  ruleIds: Set<string>,
  diagnostics: MarkVSpecDiagnostic[]
): void {
  for (const [key, references, ids] of [
    ["error code", outcome.errorCodes, errorCodeIds],
    ["business rule", outcome.businessRules, ruleIds]
  ] as const) {
    references.forEach((id, index) => {
      if (!ids.has(id)) {
        reportError(
          diagnostics,
          `Action ${actionId} case ${outcome.result} references missing ${key} ${id}.`,
          outcome.propertyLocations[key]?.[index]?.line
            ?? outcome.propertyLocations[key + "s"]?.[index]?.line ?? outcome.location?.line
        );
      }
    });
  }
}

function validateOutcomeTransitionTarget(
  outcome: MarkVSpecActionOutcome,
  stateNames: Set<string>,
  diagnostics: MarkVSpecDiagnostic[]
): void {
  if (!outcome.to || isExternalTransitionTarget(outcome.to) || stateNames.has(outcome.to)) {
    return;
  }

  reportError(
    diagnostics,
    `Transition references missing target state ${outcome.to}.`,
    firstPropertyLine(outcome, "state") ?? firstPropertyLine(outcome, "navigate") ?? outcome.location?.line ?? 1
  );
}

function validateLayoutGroups(
  groups: MarkVSpecLayoutGroup[],
  layoutIdsByViewport: Map<string, Set<string>>,
  elementIds: Set<string>,
  localIds: Set<string>,
  stateNames: Set<string>,
  diagnostics: MarkVSpecDiagnostic[],
  referencedPartialIds: Map<string, SourceLocation>,
  scope: "document" | "slot"
): void {
  for (const group of groups) {
    validatePresentationPanelProperties(group, diagnostics);
    if (group.kind && !layoutKinds.has(group.kind)) {
      diagnostics.push(layoutKindDiagnostic(group));
    }
    diagnostics.push(...layoutWrapDiagnostics(group));
    validateLayoutPartialProperties(group, stateNames, diagnostics);
    if (!isPresentationPanelId(group.id)) {
      collectPartialReference(group.partial?.id, group.partial?.location ?? group.location, referencedPartialIds);
    }

    for (const item of group.items) {
      if (item.type === "contains" && !(layoutIdsByViewport.get(group.viewport)?.has(item.targetId)) && !elementIds.has(item.targetId)) {
        reportError(
          diagnostics,
          `Layout ${group.id} contains missing target ${item.targetId}.`,
          item.location.line
        );
      } else if (item.type === "field" && !elementIds.has(item.elementId)) {
        reportError(
          diagnostics,
          `Field ${item.label} references missing element ${item.elementId}.`,
          item.location.line
        );
      } else if (item.type === "property") {
        if (scope === "document" && item.key === "contains") {
          if (item.scope === "items") {
            reportWarning(
              diagnostics,
              `Layout ${group.id} uses contains inside Items; use a bare child reference such as - ${item.value}.`,
              item.location.line
            );
          } else {
            reportWarning(
              diagnostics,
              `Layout ${group.id} uses direct contains; place child references under #### Items.`,
              item.location.line
            );
          }
        } else if (scope === "document" && /^".+"$/.test(item.key)) {
          reportWarning(
            diagnostics,
            `Layout ${group.id} uses a direct field mapping; place field mappings under #### Items.`,
            item.location.line
          );
        } else if (isConditionProperty(item.key)) {
          warnCommaSeparatedStates(item.key, item.value, stateNames, diagnostics, item.location.line);
          checkConditionReferences(item.value, localIds, diagnostics, item.location.line, "warning");
        }
      } else if (scope === "document" && item.type === "flag" && item.scope === "metadata" && isLayoutItemId(item.value)) {
        reportWarning(
          diagnostics,
          `Layout ${group.id} uses a direct child reference; place ${item.value} under #### Items.`,
          item.location.line
        );
      } else if (item.type === "flag" && item.scope === "items" && !isLayoutItemId(item.value)) {
        if (scope === "document") {
          diagnostics.push(createMarkVSpecDiagnostic(
            "warning",
            "layout.unsupportedItemsEntry",
            { layoutId: group.id, entry: item.value },
            item.location.line
          ));
        } else {
          reportWarning(
            diagnostics,
            `Layout ${group.id} has unsupported Items entry: ${item.value}.`,
            item.location.line
          );
        }
      }
    }
  }
}

function validatePresentationPanelProperties(
  group: MarkVSpecLayoutGroup,
  diagnostics: MarkVSpecDiagnostic[]
): void {
  if (!isPresentationPanelId(group.id)) {
    return;
  }

  const markerLine = firstPropertyLine(group, "marker");
  if (markerLine !== undefined) {
    reportWarning(
      diagnostics,
      `Presentation panel ${group.id} ignores marker. Use an L-* Layout when a layout marker is needed.`,
      markerLine
    );
  }

  if (group.partial) {
    reportError(
      diagnostics,
      `Presentation panel ${group.id} cannot host a partial. Use an L-* Layout for partial hosts.`,
      firstPropertyLine(group, "partial") ?? group.location.line
    );
  }

  for (const key of ["visible when", "hidden when", "disabled when", "enabled when"]) {
    const lines = group.propertyLocations[key] ?? [];
    for (const location of lines) {
      reportError(
        diagnostics,
        `Presentation panel ${group.id} cannot use ${key}. Use an L-* Layout when visibility or disabled control is needed.`,
        location.line
      );
    }
  }
}

function validateLayoutPartialProperties(
  group: MarkVSpecLayoutGroup,
  stateNames: Set<string>,
  diagnostics: MarkVSpecDiagnostic[]
): void {
  if (group.partial) {
    const partialId = group.partial.id;
    if (!partialId) {
      reportError(
        diagnostics,
        `Layout ${group.id} partial block must define id.`,
        firstPropertyLine(group, "partial") ?? group.location.line
      );
    } else if (!partialIdRegex.test(partialId)) {
      reportError(
        diagnostics,
        `Layout ${group.id} partial id must use a PRT-* partial ID.`,
        firstPropertyLine(group, "partial id") ?? group.location.line
      );
    }

    for (const [screenState, partialState] of Object.entries(group.partial.states)) {
      validateScreenStateName(group, screenState, stateNames, firstPropertyLine(group, `partial states ${screenState}`) ?? group.location.line, diagnostics);
      if (!partialState.trim()) {
        reportWarning(
          diagnostics,
          `Layout ${group.id} partial state mapping has an empty partial state.`,
          firstPropertyLine(group, `partial states ${screenState}`) ?? group.location.line
        );
      }
    }
  }

}

function validateScreenStateName(
  group: MarkVSpecLayoutGroup,
  stateName: string,
  stateNames: Set<string>,
  line: number | undefined,
  diagnostics: MarkVSpecDiagnostic[]
): void {
  if (stateNames.size > 0 && !stateNames.has(stateName)) {
    diagnostics.push({
      severity: "warning",
      message: `Layout ${group.id} partial state mapping references missing screen state ${stateName}.`,
      line
    });
  }
}

function requestParamSourceId(source: string): string | undefined {
  if (isOpaqueExpression(source)) {
    return undefined;
  }
  const match = requestParamSourceIdRegex.exec(source);
  return match?.[1];
}

function checkDuplicates<T extends { id: string; location: SourceLocation }>(
  items: T[],
  label: string,
  diagnostics: MarkVSpecDiagnostic[]
): void {
  const seen = new Map<string, T>();
  for (const item of items) {
    if (seen.has(item.id)) {
      reportError(diagnostics, `Duplicate ${label} ID: ${item.id}.`, item.location.line);
    } else {
      seen.set(item.id, item);
    }
  }
}

function mapLayoutIdsByViewport(groups: MarkVSpecLayoutGroup[]): Map<string, Set<string>> {
  const idsByViewport = new Map<string, Set<string>>();
  for (const group of groups) {
    const ids = idsByViewport.get(group.viewport) ?? new Set<string>();
    ids.add(group.id);
    idsByViewport.set(group.viewport, ids);
  }
  return idsByViewport;
}

function checkDuplicateLayoutGroups(groups: MarkVSpecLayoutGroup[], diagnostics: MarkVSpecDiagnostic[]): void {
  const seen = new Map<string, MarkVSpecLayoutGroup>();
  for (const group of groups) {
    const key = `${group.viewport}\u001f${group.id}`;
    if (seen.has(key)) {
      reportError(diagnostics, `Duplicate layout ID in ${group.viewport}: ${group.id}.`, group.location.line);
    } else {
      seen.set(key, group);
    }
  }
}

function checkDuplicateLayoutMarkers(groups: MarkVSpecLayoutGroup[], diagnostics: MarkVSpecDiagnostic[]): void {
  const seen = new Map<string, string>();
  for (const group of groups) {
    const marker = propertyString(group, "marker")?.trim();
    if (!marker) {
      continue;
    }

    const key = `${group.viewport}\u001f${marker}`;
    const existingId = seen.get(key);
    if (existingId) {
      reportWarning(
        diagnostics,
        `Duplicate layout marker ${marker} in ${group.viewport}: ${existingId} and ${group.id}.`,
        firstPropertyLine(group, "marker") ?? group.location.line
      );
    } else {
      seen.set(key, group.id);
    }
  }
}

function checkConsistentLayoutMarkers(groups: MarkVSpecLayoutGroup[], diagnostics: MarkVSpecDiagnostic[]): void {
  const markerById = new Map<string, string>();
  for (const group of groups) {
    const marker = propertyString(group, "marker")?.trim() || group.id;
    const existingMarker = markerById.get(group.id);
    if (existingMarker && existingMarker !== marker) {
      reportWarning(
        diagnostics,
        `Layout ${group.id} uses inconsistent markers across viewports: ${existingMarker} and ${marker}.`,
        firstPropertyLine(group, "marker") ?? group.location.line
      );
    } else {
      markerById.set(group.id, marker);
    }
  }
}

function checkMarkers(
  items: Array<{ id: string; marker?: string; location: SourceLocation }>,
  label: string,
  diagnostics: MarkVSpecDiagnostic[]
): void {
  for (const item of items) {
    const marker = item.marker?.trim();
    if (!marker || markerRegex.test(marker)) {
      continue;
    }

    reportWarning(
      diagnostics,
      `Invalid ${label} marker ${marker} on ${item.id}. Use 1-12 ASCII letters, numbers, underscores, or hyphens, starting with a letter or number.`,
      item.location.line
    );
  }
}

function checkLayoutTargetViewportCoverage(
  layoutId: string,
  layoutIdsByViewport: Map<string, Set<string>>,
  diagnostics: MarkVSpecDiagnostic[],
  line: number,
  context: string
): void {
  const missingViewports = [...layoutIdsByViewport]
    .filter(([, ids]) => !ids.has(layoutId))
    .map(([viewport]) => viewport);
  if (missingViewports.length === 0) {
    return;
  }

  diagnostics.push({
    severity: "warning",
    message: `${context} ${layoutId}, but it is missing from viewport${missingViewports.length === 1 ? "" : "s"} ${missingViewports.join(", ")}.`,
    line
  });
}

function checkDuplicateMarkers(
  items: Array<{ id: string; marker?: string; location: SourceLocation }>,
  label: string,
  diagnostics: MarkVSpecDiagnostic[]
): void {
  const seen = new Map<string, string>();
  for (const item of items) {
    const marker = item.marker?.trim();
    if (!marker) {
      continue;
    }

    const existingId = seen.get(marker);
    if (existingId) {
      reportWarning(
        diagnostics,
        `Duplicate ${label} marker ${marker}: ${existingId} and ${item.id}.`,
        item.location.line
      );
    } else {
      seen.set(marker, item.id);
    }
  }
}

function warnCommaSeparatedStates(
  key: string,
  condition: string,
  stateNames: ReadonlySet<string>,
  diagnostics: MarkVSpecDiagnostic[],
  line: number | undefined
): boolean {
  if (!condition.includes(",") || isPreviewEvaluableCondition(condition, stateNames)) return false;
  const names = condition.split(",").map(name => name.trim());
  if (!names.every(name => name && stateNames.has(name))) return false;
  diagnostics.push(createMarkVSpecDiagnostic("warning", "condition.commaSeparatedStates", { key, condition }, line));
  return true;
}

function checkConditionReferences(
  condition: string,
  localIds: Set<string>,
  diagnostics: MarkVSpecDiagnostic[],
  line: number,
  severity: MarkVSpecDiagnosticSeverity
): void {
  const references = stripOpaqueExpressions(condition).match(conditionReferenceRegex) ?? [];
  for (const reference of references) {
    if (!localIds.has(reference)) {
      diagnostics.push({
        severity,
        message: `Condition references missing ID ${reference}.`,
        line
      });
    }
  }
}

function validateTemplateScreenTopLevelLayouts(result: MarkVSpecParseResult, diagnostics: MarkVSpecDiagnostic[]): void {
  if (result.screen.type !== "screen" || (!result.screen.template && !result.screen.templateSrc)) {
    return;
  }

  for (const group of result.layoutGroups) {
    const sectionLabel = group.viewport ? `## Layout: ${group.viewport}` : "## Layout";
    reportWarning(
      diagnostics,
      `Screen ${result.screen.id ?? "screen"} references a template but defines top-level ${sectionLabel}. Use canonical ## Slot:<name> / ## Slot:<name>:<viewport> sections for template content; top-level Layout sections are ignored in composed screen preview.`,
      group.location.line
    );
  }
}

function validatePageLoadPreInitialState(result: MarkVSpecParseResult, diagnostics: MarkVSpecDiagnostic[]): void {
  const pageLoadEvents = result.events.filter((event) => event.event === "page.load");
  if (pageLoadEvents.length === 0) {
    return;
  }

  const preInitialState = result.states.find((state) => state.preInitial);
  if (!preInitialState) {
    for (const event of pageLoadEvents) {
      reportWarning(
        diagnostics,
        "page.load event has no pre-initial state. Add a + state such as before-load+ to show lifecycle entry transitions.",
        event.location.line
      );
    }
    return;
  }

  const initialState = result.states.find((state) => state.initial) ?? result.states.find((state) => !state.preInitial);
  for (const event of pageLoadEvents) {
    const action = result.actions.find((candidate) => candidate.id === event.actionId);
    if (!action) {
      continue;
    }
    if (!action.fromStates.includes(preInitialState.name)) {
      reportWarning(
        diagnostics,
        `page.load action ${action.id} should include pre-initial state ${preInitialState.name} in From.`,
        event.location.line
      );
    }
    if (initialState && !action.transitions.some((transition) => transition.from === preInitialState.name && transition.to === initialState.name)) {
      reportWarning(
        diagnostics,
        `page.load action ${action.id} should transition from ${preInitialState.name} to initial state ${initialState.name}.`,
        event.location.line
      );
    }
  }
}

function isConditionProperty(key: string): boolean {
  return key === "visible when" || key === "hidden when" || key === "disabled when" || key === "enabled when";
}

function layoutKindDiagnostic(group: MarkVSpecLayoutGroup): MarkVSpecDiagnostic {
  return {
    severity: "warning",
    message: `Unknown layout kind: ${group.kind}.`,
    line: group.location.line
  };
}

function validateRouteParameterReferences(result: MarkVSpecParseResult, diagnostics: MarkVSpecDiagnostic[]): void {
  if (result.screen.type !== "screen") {
    return;
  }

  const declared = extractRoutePlaceholders(result.screen.route ?? "");
  const reported = new Set<string>();

  const checkValue = (value: unknown, line: number | undefined): void => {
    if (typeof value !== "string") {
      return;
    }
    for (const match of value.matchAll(/\$\{\s*route\.([A-Za-z][A-Za-z0-9_-]*)\s*\}/gu)) {
      const name = match[1];
      if (declared.has(name)) {
        continue;
      }
      const key = `${name}:${line ?? ""}`;
      if (reported.has(key)) {
        continue;
      }
      reported.add(key);
      diagnostics.push({
        severity: "warning",
        message: `Route parameter reference \${route.${name}} does not match any :param in screen route.`,
        line
      });
    }
  };

  const checkProperties = (owner: { properties: Record<string, string | true | string[]>; propertyLocations: Record<string, SourceLocation[]> }): void => {
    for (const [key, value] of Object.entries(owner.properties)) {
      if (Array.isArray(value)) {
        value.forEach((item, index) => checkValue(item, owner.propertyLocations[key]?.[index]?.line ?? firstPropertyLine(owner, key)));
      } else {
        checkValue(value, firstPropertyLine(owner, key));
      }
    }
  };

  function checkRouteParams(params: MarkVSpecRouteParam[]): void {
    for (const param of params) {
      checkValue(param.source, param.location.line);
    }
  }

  for (const group of result.layoutGroups) {
    checkProperties(group);
  }
  for (const slot of result.slotDefinitions) {
    checkProperties(slot);
  }
  for (const slotContent of result.slotContents) {
    for (const group of slotContent.layoutGroups) {
      checkProperties(group);
    }
  }

  for (const element of result.elements) {
    checkProperties(element);
    for (const option of element.selectOptions) {
      checkValue(option.source, option.location.line);
    }
    for (const column of element.tableColumns) {
      checkValue(column.source, column.location.line);
      for (const metadata of column.metadata ?? []) {
        checkValue(metadata.value, metadata.location.line);
      }
    }
    for (const row of element.tableRows) {
      for (const cell of row.cells) {
        checkValue(cell.value, cell.location.line);
      }
    }
    for (const rule of element.inputRules) {
      checkValue(rule.value, rule.location.line);
    }
    checkRouteParams(element.routeParams);
  }

  for (const action of result.actions) {
    checkProperties(action);
    checkRouteParams(action.routeParams);
    for (const step of action.processSteps) {
      const kind = classifyMarkVSpecProcessStep(step);
      if (kind === "HttpRequest") {
        for (const detail of processParamDetails(step, kind)) {
          checkValue(detail.value, detail.location.line);
        }
      }
    }
    for (const outcome of action.outcomes) {
      checkRouteParams(outcome.routeParams);
      for (const sideEffect of outcome.sideEffects) {
        checkValue(sideEffect, firstPropertyLine(outcome, "side effect") ?? outcome.location?.line);
      }
    }
    for (const step of action.processSteps) {
      for (const detail of step.details) {
        checkValue(detail.value, detail.location.line);
      }
      for (const sideEffect of step.sideEffects) {
        checkValue(sideEffect, firstPropertyLine(step, "side effect") ?? step.location.line);
      }
      for (const outcome of step.outcomes) {
        if (outcome.response) {
          checkValue(outcome.response.definition, outcome.response.location.line);
        }
        checkRouteParams(outcome.routeParams);
        for (const sideEffect of outcome.sideEffects) {
          checkValue(sideEffect, firstPropertyLine(outcome, "side effect") ?? outcome.location?.line);
        }
      }
    }
  }

  for (const validation of result.validations) {
    checkProperties(validation);
    for (const bullet of validation.bullets) {
      checkValue(bullet.text, bullet.location.line);
    }
  }
  for (const rule of result.rules) {
    for (const bullet of rule.bullets) {
      checkValue(bullet.text, bullet.location.line);
    }
  }
  for (const errorCode of result.errorCodes) {
    checkProperties(errorCode);
    for (const bullet of errorCode.bullets) {
      checkValue(bullet.text, bullet.location.line);
    }
  }
}

function extractRoutePlaceholders(route: string): Set<string> {
  const placeholders = new Set<string>();
  const path = route.split("#", 1)[0] ?? route;
  for (const match of path.matchAll(/:([A-Za-z][A-Za-z0-9_-]*)/gu)) {
    placeholders.add(match[1]);
  }
  return placeholders;
}

function firstStringProperty(value: string | string[] | true | undefined): string | undefined {
  return propertyFirstString({ properties: { value } }, "value");
}

function commaListProperty(element: MarkVSpecElement, key: string): string[] {
  return propertyList(element, key);
}

function validateSelectInitialValue(element: MarkVSpecElement, diagnostics: MarkVSpecDiagnostic[]): void {
  if (element.selectOptions.length === 0) {
    return;
  }
  const initialValue = stringProperty(element, "initial value").trim();
  if (!initialValue) {
    return;
  }

  const optionLabels = element.selectOptions.map((option) => option.label.trim());
  const optionLabelSet = new Set(optionLabels);
  const values = multiInitialValueOptionElementTypes.has(element.type)
    ? initialValue.split(",").map((value) => value.trim()).filter(Boolean)
    : [initialValue];

  for (const value of values) {
    if (optionLabelSet.has(value)) {
      continue;
    }
    reportWarning(
      diagnostics,
      `Element ${element.id} initial value "${value}" does not match any options.`,
      firstPropertyLine(element, "initial value") ?? element.location.line
    );
  }
}

function validatePanelItemElement(
  element: MarkVSpecElement,
  layoutIds: Set<string>,
  actionIds: Set<string>,
  stateNames: Set<string>,
  diagnostics: MarkVSpecDiagnostic[]
): void {
  if (element.type !== "Tabs" && element.type !== "Accordion") return;

  const tabs = element.type === "Tabs";
  const property = tabs ? "active" : "open";
  const conditionKey = tabs ? "active when" : "open when";
  const itemKind = tabs ? "tab item" : "accordion item";
  const items = tabs ? element.tabs : element.accordionItems;
  const label = stringProperty(element, property).trim();
  if (label && !items.some((item) => item.label === label)) {
    reportWarning(
      diagnostics,
      `Element ${element.id} ${tabs ? "active tab" : "open item"} "${label}" does not match any items.`,
      firstPropertyLine(element, property) ?? element.location.line
    );
  }

  const matchedConditions = [];
  for (const item of items) {
    for (const [key, ids] of [["panel", layoutIds], ["action", actionIds]] as const) {
      const id = item[key];
      if (id && !ids.has(id)) {
        reportError(
          diagnostics,
          `Element ${element.id} ${itemKind} ${item.label} references missing ${key} ${id}.`,
          item.propertyLocations[key][0]?.line ?? item.location.line
        );
      }
    }
    const conditions = tabs ? item.activeWhen : item.openWhen;
    const locations = item.propertyLocations[conditionKey];
    validateControlledConditions(element.id, itemKind, item.label, conditionKey, conditions, locations, stateNames, diagnostics);
    matchedConditions.push({ label: item.label, conditions, locations });
  }
  validateSingleMatchedCondition(element.id, `${element.type} ${conditionKey}`, matchedConditions, stateNames, diagnostics);
}

function validateControlledPanelLayoutUsage(
  result: MarkVSpecParseResult,
  layoutIds: Set<string>,
  diagnostics: MarkVSpecDiagnostic[]
): void {
  const normalLayoutReferences = new Set<string>();
  for (const group of result.layoutGroups) {
    for (const item of group.items) {
      if (item.type === "contains" && layoutIds.has(item.targetId)) {
        normalLayoutReferences.add(item.targetId);
      }
    }
  }
  const panelReferences: Array<{ layoutId: string; elementId: string; line: number }> = [];
  for (const element of result.elements) {
    for (const reference of controlledPanelReferences(element)) {
      if (reference.panelId) {
        panelReferences.push({ layoutId: reference.panelId, elementId: element.id, line: reference.location?.line ?? element.location.line });
      }
    }
  }

  for (const reference of panelReferences) {
    if (!normalLayoutReferences.has(reference.layoutId)) {
      continue;
    }
    reportWarning(
      diagnostics,
      `Layout ${reference.layoutId} is used both as a controlled panel for Element ${reference.elementId} and as a normal layout item. Preview keeps the normal layout display and does not expand it inside the component.`,
      reference.line
    );
  }
}

function validateAnchoredOverlayElement(
  element: MarkVSpecElement,
  elementIds: Set<string>,
  diagnostics: MarkVSpecDiagnostic[]
): void {
  const overlay = anchoredOverlayReference(element);
  if (!overlay) {
    return;
  }

  const anchor = overlay.anchorId?.trim() ?? "";
  const line = firstPropertyLine(element, "anchor") ?? element.location.line;
  if (!anchor) {
    diagnostics.push({
      severity: "error",
      message: `Element ${element.id} ${element.type} requires anchor: E-*.`,
      line
    });
    return;
  }

  if (!new RegExp(String.raw`^${elementIdPattern}$`, "u").test(anchor)) {
    diagnostics.push({
      severity: "error",
      message: `Element ${element.id} anchor must reference an E-* element.`,
      line
    });
    return;
  }

  if (!elementIds.has(anchor)) {
    diagnostics.push({
      severity: "error",
      message: `Element ${element.id} anchor references missing element ${anchor}.`,
      line
    });
  }
}

function validateBooleanOpen(element: MarkVSpecElement, diagnostics: MarkVSpecDiagnostic[]): void {
  const open = stringProperty(element, "open").trim();
  if (open && !["true", "false"].includes(open.toLowerCase())) {
    reportWarning(
      diagnostics,
      `Element ${element.id} ${element.type} open must be true or false.`,
      firstPropertyLine(element, "open") ?? element.location.line
    );
  }
}

function validateDisclosureElement(
  element: MarkVSpecElement,
  layoutIds: Set<string>,
  stateNames: Set<string>,
  diagnostics: MarkVSpecDiagnostic[]
): void {
  if (element.type !== "Disclosure") {
    return;
  }

  validateBooleanOpen(element, diagnostics);

  const panel = stringProperty(element, "panel").trim();
  if (!panel) {
    reportError(diagnostics, `Element ${element.id} Disclosure requires panel: L-*.`, element.location.line);
    return;
  }

  if (!layoutIds.has(panel)) {
    reportError(
      diagnostics,
      `Element ${element.id} references missing panel ${panel}.`,
      firstPropertyLine(element, "panel") ?? element.location.line
    );
  }
  validateControlledConditions(element.id, "Disclosure", element.id, "open when", element.openWhen, element.propertyLocations["open when"] ?? [], stateNames, diagnostics);
}

function validateActionMenuElement(
  element: MarkVSpecElement,
  actionIds: Set<string>,
  stateNames: Set<string>,
  diagnostics: MarkVSpecDiagnostic[]
): void {
  if (element.type !== "ActionMenu") {
    return;
  }

  validateBooleanOpen(element, diagnostics);

  for (const item of element.actionMenuItems) {
    if (!item.action) {
      reportError(
        diagnostics,
        `Element ${element.id} action menu item ${item.label} requires action: A-*.`,
        item.location.line
      );
      continue;
    }

    if (!new RegExp(String.raw`^${actionIdPattern}$`, "u").test(item.action)) {
      reportError(
        diagnostics,
        `Element ${element.id} action menu item ${item.label} action must reference an A-* action.`,
        item.propertyLocations.action[0]?.line ?? item.location.line
      );
      continue;
    }

    if (!actionIds.has(item.action)) {
      reportError(
        diagnostics,
        `Element ${element.id} action menu item ${item.label} references missing action ${item.action}.`,
        item.propertyLocations.action[0]?.line ?? item.location.line
      );
    }
    validateControlledConditions(element.id, "action menu item", item.label, "disabled when", item.disabledWhen, item.propertyLocations["disabled when"], stateNames, diagnostics);
  }
  validateControlledConditions(element.id, "ActionMenu", element.id, "open when", element.openWhen, element.propertyLocations["open when"] ?? [], stateNames, diagnostics);
}

function validateControlledConditions(
  elementId: string,
  ownerKind: string,
  ownerLabel: string,
  property: "active when" | "open when" | "disabled when",
  conditions: string[],
  locations: SourceLocation[],
  stateNames: Set<string>,
  diagnostics: MarkVSpecDiagnostic[]
): void {
  conditions.forEach((condition, index) => {
    if (warnCommaSeparatedStates(property, condition, stateNames, diagnostics, locations[index]?.line ?? locations[0]?.line)) return;
    if (!isPreviewEvaluableControlledCondition(condition, stateNames)) {
      reportWarning(
        diagnostics,
        `Element ${elementId} ${ownerKind} ${ownerLabel} ${property} condition "${condition}" cannot be evaluated in preview. Use a state name, state is ..., or a namespaced condition such as \${state.*}, \${view.*}, or \${route.*}.`,
        locations[index]?.line ?? locations[0]?.line
      );
    }
  });
}

function validateSingleMatchedCondition(
  elementId: string,
  label: string,
  items: Array<{ label: string; conditions: string[]; locations: SourceLocation[] }>,
  stateNames: Set<string>,
  diagnostics: MarkVSpecDiagnostic[]
): void {
  for (const stateName of stateNames) {
    const matched = items.filter((item) => item.conditions.some((condition) => isActiveControlledStateCondition(condition, stateName, stateNames)));
    if (matched.length > 1) {
      reportWarning(
        diagnostics,
        `Element ${elementId} ${label} matches multiple items for state ${stateName}: ${matched.map((item) => item.label).join(", ")}. Preview uses the first matching item.`,
        matched[1]?.locations[0]?.line ?? matched[0]?.locations[0]?.line
      );
    }
  }
}

function isPreviewEvaluableControlledCondition(condition: string, stateNames: Set<string>): boolean {
  const normalized = condition.trim();
  return /^(not\s+)?\$\{(?:model|view|state|route)\.[^}]+\}(?:\s*=\s*[^=].*)?$/u.test(normalized)
    || normalized.startsWith("state is ")
    || stateNames.has(normalized);
}

function isActiveControlledStateCondition(condition: string, activeState: string, stateNames: Set<string>): boolean {
  const normalized = condition.trim();
  if (!stateNames.has(activeState)) {
    return false;
  }
  return normalized === activeState || normalized === `state is ${activeState}` || normalized === `\${state.${activeState}}`;
}

function firstPropertyLine(
  owner: { propertyLocations: Record<string, SourceLocation[]> },
  key: string
): number | undefined {
  return propertyLocation(owner, key)?.line;
}

function firstPropertyLocation(
  owner: { propertyLocations: Record<string, SourceLocation[]> },
  key: string
): SourceLocation | undefined {
  return propertyLocation(owner, key);
}

function firstOutcomeLine(outcome: MarkVSpecActionOutcome): number | undefined {
  return ["description", "response", "request", "target", "mode", "fragment", "content", "side effect", "from", "state", "navigate", "business rule", "business rules", "error code", "error codes", "flow"]
    .map((key) => firstPropertyLine(outcome, key))
    .find((line): line is number => typeof line === "number") ?? outcome.routeParams[0]?.location.line;
}

function hasActionOutcomeDetails(outcome: MarkVSpecActionOutcome): boolean {
  return Boolean(
    outcome.request ??
      outcome.response ??
      outcome.to ??
      outcome.description ??
      outcome.target ??
      outcome.mode ??
      outcome.fragment ??
      outcome.content ??
      outcome.display ??
      outcome.flow
  ) || Boolean(outcome.checks?.length || outcome.includesViolations?.length) ||
    outcome.sideEffects.length > 0 || outcome.businessRules.length > 0 || outcome.errorCodes.length > 0 || outcome.routeParams.length > 0;
}

function hasOutcomeDetailsThatRequireTransition(outcome: MarkVSpecActionOutcome): boolean {
  return Boolean(
    outcome.request ??
      outcome.to ??
      outcome.target ??
      outcome.mode ??
      outcome.fragment ??
      outcome.content
  ) || outcome.sideEffects.length > 0 || outcome.errorCodes.length > 0 || outcome.routeParams.length > 0;
}
