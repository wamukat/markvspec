import { reportError, reportWarning } from "./report.js";
import { addPropertyLocation, splitKeyValue, splitReferenceList } from "./section-property-accumulator.js";
import { createMarkVSpecDiagnostic } from "./diagnostic-messages.js";
import {
  createRepresentedExtensionItemDiagnostic,
  createUnrepresentedSourceTextDiagnostic,
  createUnsupportedStructuredItemDiagnostic
} from "./source-text-diagnostics.js";
import {
  grammarItemForContext,
  isGrammarStructuredItemCanonical,
  nonCanonicalProcessBlockKeys,
  normalizeGrammarKey,
  processDetailBlockKeys
} from "./grammar-runtime.js";
import { ruleIdRegex } from "./ids.js";
import type { MarkVSpecAction, MarkVSpecActionOutcome, MarkVSpecDiagnostic, MarkVSpecProcessStep, MarkVSpecRouteParam, MarkVSpecRuleCheck, SourceLocation } from "./types.js";

export interface ActionBulletInput {
  text: string;
  sourceLines?: string[];
  hasNestedRuleId?: boolean;
  hasNestedValidationId?: boolean;
  indent: number;
  location: SourceLocation;
}

type ActionBlock =
  | "from"
  | "process"
  | "otherwise";

type ActionNestedBlock = "update" | "params";
type ProcessNestedBlock = ActionNestedBlock | "input" | "receive" | "result" | "display" | "display-content" | string;

export interface ActionParseContext {
  block?: ActionBlock;
  outcome?: string;
  outcomeIndent?: number;
  nestedBlock?: ProcessNestedBlock;
  nestedBlockIndent?: number;
  processStep?: MarkVSpecProcessStep;
  ignoredBlockIndent?: number;
  rejectedProcessStepIndent?: number;
  processOutcome?: string;
  processOutcomeIndent?: number;
  processEffectsIndent?: number;
  rejectedDisplayIndent?: number;
  ruleReferenceBlock?: {
    indent: number;
    check?: MarkVSpecRuleCheck;
    includesViolation?: true;
  };
}

export function createActionParseContext(): ActionParseContext {
  return {};
}

export function applyActionBulletToContext(
  action: MarkVSpecAction,
  bullet: ActionBulletInput,
  context: ActionParseContext,
  diagnostics: MarkVSpecDiagnostic[] = [],
  preserveCases = false,
  deferredDisplayChecks: Array<() => void> = []
): ActionParseContext {
  if (context.ignoredBlockIndent !== undefined && bullet.indent > context.ignoredBlockIndent) {
    return { ignoredBlockIndent: context.ignoredBlockIndent };
  }

  const ruleReferenceContext = applyRuleReferenceBullet(bullet, context, diagnostics);
  if (ruleReferenceContext) return ruleReferenceContext;
  if (context.ruleReferenceBlock) context = { ...context, ruleReferenceBlock: undefined };

  if (bullet.indent === 0) {
    const canonicalProcess = parseCanonicalProcessHeading(bullet.text);
    if (canonicalProcess) {
      const step = createProcessStep(`${canonicalProcess.marker}: ${canonicalProcess.name}`, bullet.indent, bullet.location);
      action.processSteps.push(step);
      return { block: "process", processStep: step };
    }

    const block = parseActionBlock(bullet.text);
    if (block) {
      return { block, outcome: block === "otherwise" ? "otherwise" : undefined };
    }

    diagnostics.push(createUnsupportedStructuredItemDiagnostic({
      context: `Action ${action.id}`,
      text: bullet.text,
      location: bullet.location,
      allowed: "#### From, #### P1: Process <name>, or #### Otherwise"
    }));
    return { ignoredBlockIndent: bullet.indent };
  }

  if (!context.block) {
    diagnostics.push(createUnsupportedStructuredItemDiagnostic({
      context: `Action ${action.id}`,
      text: bullet.text,
      location: bullet.location,
      allowed: "nest items under #### From, #### P1: Process <name>, or #### Otherwise"
    }));
    return { ignoredBlockIndent: Math.max(0, bullet.indent - 1) };
  }

  if (context.block === "from") {
    action.fromStates.push(bullet.text);
    action.properties["from"] = action.fromStates.join(", ");
    addPropertyLocation(action.propertyLocations, "from", bullet.location);
    return { block: context.block };
  }

  if (context.block === "otherwise") {
    applyActionStructuredEffect(action, "otherwise", bullet, activeNestedBlock(context, bullet), diagnostics);
    return { block: context.block, outcome: "otherwise", ...nextNestedContext(bullet, context) };
  }

  if (context.block === "process") {
    if (context.rejectedProcessStepIndent !== undefined && bullet.indent > context.rejectedProcessStepIndent) {
      return { block: context.block, rejectedProcessStepIndent: context.rejectedProcessStepIndent };
    }

    if (context.processStep) {
      if (bullet.indent <= context.processStep.indent) {
        reportWarning(
          diagnostics,
          `Action ${action.id} has malformed Process entry: ${bullet.text}. Nest process details under ${context.processStep.name}.`,
          bullet.location.line
        );
        return { block: context.block, processStep: context.processStep, ...nextNestedContext(bullet, context) };
      }

      if (context.processOutcome && context.processOutcomeIndent !== undefined && bullet.indent > context.processOutcomeIndent) {
        return applyProcessStepDirectCaseBullet(action, context.processStep, bullet, context, diagnostics, deferredDisplayChecks);
      }

      if (context.processEffectsIndent !== undefined && bullet.indent > context.processEffectsIndent) {
        applyProcessStepEffect(action, context.processStep, bullet, activeNestedBlock(context, bullet), diagnostics);
        return {
          block: context.block,
          processStep: context.processStep,
          processEffectsIndent: context.processEffectsIndent,
          ...nextNestedContext(bullet, context)
        };
      }

      const directCaseName = parseDirectCaseName(bullet.text);
      if (directCaseName) {
        if (preserveCases) {
          getOutcome(context.processStep, directCaseName, bullet.location, true);
        } else {
          const outcome = getOutcome(context.processStep, directCaseName, bullet.location);
          if (outcome.location !== bullet.location) {
            (outcome.additionalCaseLocations ??= []).push(bullet.location);
          }
        }
        return {
          block: context.block,
          processStep: context.processStep,
          processOutcome: directCaseName,
          processOutcomeIndent: bullet.indent
        };
      }

      if (normalizeGrammarKey(bullet.text) === "effects") {
        diagnostics.push(createDeprecatedEffectsWrapperDiagnostic(action.id, bullet.location.line));
        return { block: context.block, processStep: context.processStep, processEffectsIndent: bullet.indent };
      }

      applyProcessStepBullet(action, context.processStep, bullet, activeNestedBlock(context, bullet), diagnostics);
      return { block: context.block, processStep: context.processStep, ...nextNestedContext(bullet, context) };
    }
    reportWarning(
      diagnostics,
      `Action ${action.id} has malformed Process entry: ${bullet.text}. Use a process subsection such as #### P1: Process Submit request.`,
      bullet.location.line
    );
    return { block: context.block };
  }

  return { block: context.block, outcome: context.outcome };
}

function applyRuleReferenceBullet(
  bullet: ActionBulletInput,
  context: ActionParseContext,
  diagnostics: MarkVSpecDiagnostic[]
): ActionParseContext | undefined {
  const [rawKey, value] = splitRuleReferenceField(bullet.text);
  const key = normalizeGrammarKey(rawKey);
  const activeReference = context.ruleReferenceBlock;
  if (activeReference && bullet.indent > activeReference.indent) {
    const check = activeReference.check;
    if (check && bullet.indent === activeReference.indent + 1 && value &&
        (key === "when" || key === "passed" || key === "violation")) {
      if (check[key] === undefined) {
        check[key] = value;
        (check.detailLocations ??= {})[key] = bullet.location;
      } else {
        diagnostics.push(ruleReferenceSyntaxDiagnostic(bullet, `Only one ${key}: is allowed under a check.`));
      }
    } else if (check) {
      diagnostics.push(ruleReferenceSyntaxDiagnostic(bullet, "Use when:, passed:, or violation: directly under check:."));
    } else if (activeReference.includesViolation) {
      diagnostics.push(ruleReferenceSyntaxDiagnostic(bullet, "includes violation: does not accept nested bullets."));
    }
    return context;
  }

  if (value === undefined || (key !== "check" && key !== "includes violation" && key !== "first violation")) return;

  // Request and other detail parameter blocks admit names chosen by the caller.
  const nestedBlock = activeNestedBlock(context, bullet);
  if (nestedBlock === "params" || nestedBlock?.endsWith(".params")) return;

  const step = context.block === "process" ? context.processStep : undefined;
  const isRuleId = ruleIdRegex.test(value);
  const isFirstViolationList = key === "first violation" && value === "" && bullet.hasNestedRuleId;
  const isFreeFormDetail = step && context.processOutcomeIndent === undefined &&
    (nestedBlock === "result" || ((value !== "" || isFirstViolationList || (key === "first violation" && bullet.hasNestedValidationId)) &&
      (nestedBlock === "receive" || isProcessDetailNestedBlock(nestedBlock))));
  // Free-form text can start with an ID. A stand-alone rule ID identifies a declaration.
  if (isFreeFormDetail && !isRuleId && !isFirstViolationList) return;

  if (step && key === "check" && bullet.indent === 1 && !nestedBlock &&
      !/^R-/iu.test(value) && isImplicitProcessParameter(rawKey.trim(), value)) return;

  const caseName = bullet.indent === 2 && context.processOutcomeIndent === 1 ? context.processOutcome : undefined;
  const outcome = step && caseName ? getOutcome(step, caseName, bullet.location) : undefined;
  const owner = key === "check" ? outcome ?? (bullet.indent === 1 ? step : undefined) :
    key === "includes violation" ? outcome : undefined;
  const next: ActionParseContext = {
    ...context,
    nestedBlock: isFreeFormDetail ? nestedBlock : undefined,
    nestedBlockIndent: isFreeFormDetail ? context.nestedBlockIndent : undefined,
    ruleReferenceBlock: { indent: bullet.indent }
  };

  if (!owner) {
    const position = key === "check" ? "directly under a Process or case:" :
      key === "includes violation" ? "directly under a receiving case:" : "directly under a Business Rule";
    diagnostics.push(ruleReferenceSyntaxDiagnostic(bullet, `Place ${key}: ${position}.`));
  } else if (!isRuleId) {
    diagnostics.push(ruleReferenceSyntaxDiagnostic(bullet, `Expected one Business Rule ID (R-*) after ${key}:.`));
  } else {
    const reference = { id: value, line: bullet.location.line };
    if (key === "check") {
      (owner.checks ??= []).push(reference);
      next.ruleReferenceBlock = { indent: bullet.indent, check: reference };
    } else if (outcome) {
      (outcome.includesViolations ??= []).push(reference);
      next.ruleReferenceBlock = { indent: bullet.indent, includesViolation: true };
    }
    addPropertyLocation(owner.propertyLocations, key, bullet.location);
  }

  if (bullet.indent === 1) {
    next.processOutcome = undefined;
    next.processOutcomeIndent = undefined;
    next.processEffectsIndent = undefined;
  }
  return next;
}

function splitRuleReferenceField(text: string): [string, string | undefined] {
  const colon = text.indexOf(":");
  return colon < 0 ? [text, undefined] : [text.slice(0, colon), text.slice(colon + 1).trim()];
}

function ruleReferenceSyntaxDiagnostic(bullet: ActionBulletInput, message: string): MarkVSpecDiagnostic {
  return { severity: "error", code: "ruleCheck.syntax", message, line: bullet.location.line };
}

function parseActionBlock(text: string): ActionBlock | undefined {
  const normalized = normalizeGrammarKey(text);
  const definition = grammarItemForContext("action.top-level", normalized);
  if (definition?.classification !== "canonical") {
    return undefined;
  }
  if (normalized === "from") {
    return "from";
  }
  if (normalized === "otherwise") {
    return "otherwise";
  }
  return undefined;
}

export function parseDirectCaseName(text: string): string | undefined {
  const [key, value] = splitKeyValue(text);
  return normalizeGrammarKey(key) === "case" && value !== undefined && /^[A-Za-z][A-Za-z0-9_-]*$/.test(value.trim())
    ? value.trim()
    : undefined;
}

function parseCanonicalProcess(text: string): { marker: string; name: string } | undefined {
  const match = /^(P[A-Za-z0-9_-]*)\s*:\s*(.+)$/u.exec(text.trim());
  if (!match) {
    return undefined;
  }
  return {
    marker: match[1],
    name: match[2].trim()
  };
}

function parseCanonicalProcessHeading(text: string): { marker: string; name: string } | undefined {
  const match = /^Process\s+(P[A-Za-z0-9_-]*)\s*:\s*(.+)$/u.exec(text.trim());
  if (!match) {
    return undefined;
  }
  return {
    marker: match[1],
    name: match[2].trim()
  };
}

function isProcessCaseFlowDirective(text: string): boolean {
  const normalized = text.trim().toLowerCase();
  return normalized === "stop" || normalized === "continue";
}

export function createProcessStep(name: string, indent: number, location: SourceLocation): MarkVSpecProcessStep {
  const canonical = parseCanonicalProcess(name);
  return {
    name: canonical?.name ?? name,
    marker: canonical?.marker,
    indent,
    when: [],
    skipWhen: [],
    inputs: [],
    receives: [],
    results: [],
    details: [],
    outcomes: [],
    sideEffects: [],
    propertyLocations: {},
    location
  };
}

const paramIndent = new WeakMap<MarkVSpecProcessStep, number>();

function applyProcessStepBullet(
  action: MarkVSpecAction,
  step: MarkVSpecProcessStep,
  bullet: ActionBulletInput,
  currentNestedBlock: ProcessNestedBlock | undefined,
  diagnostics: MarkVSpecDiagnostic[]
): void {
  const [keyPart, valuePart] = splitKeyValue(bullet.text);
  const key = keyPart.trim();
  const value = valuePart?.trim();
  if (key === "send when" || currentNestedBlock === "request.params") {
    const last = step.details.at(-1);
    const indent = paramIndent.get(step);
    if (key === "send when" || (indent !== undefined && bullet.indent > indent)) {
      if (key === "send when" && value && currentNestedBlock === "request.params" &&
          last?.key.startsWith("request.params.") && !last.sendWhen && indent !== undefined && bullet.indent > indent) {
        last.sendWhen = value;
        last.sendWhenLocation = bullet.location;
      } else {
        reportError(
          diagnostics,
          "Only one send when condition may be nested under a request parameter.",
          bullet.location.line
        );
      }
      return;
    }
    paramIndent.set(step, bullet.indent);
  }
  const normalizedStep = normalizeGrammarKey(step.name);
  const normalizedEntryLabel = value === undefined
    ? normalizeGrammarKey(bullet.text)
    : normalizeGrammarKey(key);

  if (currentNestedBlock === undefined && isNonCanonicalProcessBlockLabel(normalizedEntryLabel)) {
    reportWarning(
      diagnostics,
      `Action ${action.id} process step ${step.name} uses non-canonical process entry: ${bullet.text}. Use request: with params: for request input, case: for result branches, when: or skip when: for guards, or receive: for external results.`,
      bullet.location.line
    );
  }

  if (currentNestedBlock === undefined && (value === undefined || value === "")) {
    const unsupportedProcessItem = unsupportedProcessSectionItemMessage(action.id, step.name, bullet.text, normalizedEntryLabel);
    if (unsupportedProcessItem) {
      reportWarning(diagnostics, unsupportedProcessItem, bullet.location.line);
      return;
    }
  }

  if (currentNestedBlock === "receive" && value !== undefined) {
    step.receives.push({ key, value, location: bullet.location });
    addPropertyLocation(step.propertyLocations, `receive ${key}`, bullet.location);
    return;
  }

  if (currentNestedBlock === "result") {
    step.results.push({ key: value === undefined ? "result" : key, value: value ?? bullet.text, location: bullet.location });
    addPropertyLocation(step.propertyLocations, "result", bullet.location);
    return;
  }

  if (isProcessStepDirectEffect(key, value, currentNestedBlock)) {
    applyProcessStepEffect(action, step, bullet, currentNestedBlock, diagnostics);
    return;
  }

  if (isProcessDetailNestedBlock(currentNestedBlock)) {
    if (value === undefined || value === "") {
      const normalized = normalizeGrammarKey(bullet.text);
      if (currentNestedBlock === "server" && isHttpRequestMethodPath(bullet.text)) {
        reportWarning(
          diagnostics,
          `Action ${action.id} process step ${step.name} has HTTP request entry under server: ${bullet.text}. Put HTTP method and path under a request block.`,
          bullet.location.line
        );
      }
      if (!isProcessDetailBlockLabel(normalized) && normalized !== "params") {
        step.details.push({ key: currentNestedBlock, value: bullet.text, location: bullet.location });
        addPropertyLocation(step.propertyLocations, currentNestedBlock, bullet.location);
        if (isCustomProcessDetailKey(currentNestedBlock)) {
          diagnostics.push(processExtensionItemDiagnostic(action, step, bullet));
        }
      }
      return;
    }

    step.details.push({ key: `${currentNestedBlock}.${key}`, value, location: bullet.location });
    addPropertyLocation(step.propertyLocations, currentNestedBlock, bullet.location);
    if (isCustomProcessDetailKey(currentNestedBlock)) {
      diagnostics.push(processExtensionItemDiagnostic(action, step, bullet));
    }
    return;
  }

  if (["request", "server", "response", "validation"].includes(currentNestedBlock ?? "") && value !== undefined) {
    step.details.push({ key: `${currentNestedBlock}.${key}`, value, location: bullet.location });
    addPropertyLocation(step.propertyLocations, currentNestedBlock ?? key, bullet.location);
    return;
  }

  if (normalizedStep.startsWith("resolve") && (key === "resolve" || key === "group") && value !== undefined) {
    step.resolveGroup = value;
    addPropertyLocation(step.propertyLocations, key, bullet.location);
    return;
  }

  if ((key === "parallel" || key === "group") && value !== undefined) {
    step.parallelGroup = value;
    addPropertyLocation(step.propertyLocations, key, bullet.location);
    return;
  }

  if ((value === undefined || value === "") && (isProcessDetailBlockLabel(normalizeGrammarKey(bullet.text)) || isCustomProcessDetailBlockStart(bullet.text) || isProcessSyntaxOnlyBlockLabel(normalizeGrammarKey(bullet.text)))) {
    if (isCustomProcessDetailBlockStart(bullet.text)) {
      addPropertyLocation(step.propertyLocations, `detail ${normalizeGrammarKey(bullet.text)}`, bullet.location);
    }
    return;
  }

  if (value === undefined) {
    const representedDetail = representedValueLessProcessDetail(bullet.text);
    if (representedDetail) {
      step.details.push({ key: representedDetail.key, value: representedDetail.value, location: bullet.location });
      addPropertyLocation(step.propertyLocations, representedDetail.key, bullet.location);
      return;
    }

    diagnostics.push(createUnrepresentedSourceTextDiagnostic({
      text: bullet.text,
      location: bullet.location
    }));
    return;
  }

  if (key === "request" && value.trim()) {
    reportWarning(
      diagnostics,
      `Action ${action.id} process step ${step.name} has unsupported entry: ${bullet.text}. Put request method and path under a request block.`,
      bullet.location.line
    );
    return;
  }

  if (isHttpRequestMethodPath(bullet.text)) {
    step.details.push({ key: "request", value: bullet.text, location: bullet.location });
    addPropertyLocation(step.propertyLocations, "request", bullet.location);
    return;
  }

  if (normalizeGrammarKey(step.name) === "validate" && (key === "Validate" || key === "validate")) {
    step.details.push({
      key: "validation",
      value,
      location: bullet.location
    });
    addPropertyLocation(step.propertyLocations, "validation", bullet.location);
    return;
  }

  if (key === "validate") {
    step.details.push({
      key: "validate",
      value,
      location: bullet.location
    });
    addPropertyLocation(step.propertyLocations, "validate", bullet.location);
    return;
  }

  if (key === "server" && /^[A-Za-z_][A-Za-z0-9_.]*\([^)]*\)$/u.test(value)) {
    step.details.push({
      key: "server",
      value,
      location: bullet.location
    });
    addPropertyLocation(step.propertyLocations, "server", bullet.location);
    return;
  }

  if (key === "when") {
    step.when.push(value);
    addPropertyLocation(step.propertyLocations, "when", bullet.location);
    return;
  }

  if (key === "skip when") {
    step.skipWhen.push(value);
    addPropertyLocation(step.propertyLocations, "skip when", bullet.location);
    return;
  }

  if (key === "target" && normalizeGrammarKey(step.name) === "validate") {
    step.target = value;
    addPropertyLocation(step.propertyLocations, "target", bullet.location);
    return;
  }

  if (key === "update") {
    return;
  }

  if (isUpdateEffectKey(key)) {
    if (currentNestedBlock !== "update") {
      reportWarning(
        diagnostics,
        `Action ${action.id} process step ${step.name} has unsupported entry: ${bullet.text}. Put update details under an update block.`,
        bullet.location.line
      );
      return;
    }

    applyActionEffect(step, key, value, bullet.location);
    return;
  }

  step.details.push({
    key,
    value,
    location: bullet.location
  });
  addPropertyLocation(step.propertyLocations, key, bullet.location);
  if (!isImplicitProcessParameter(key, value)) {
    diagnostics.push(processExtensionItemDiagnostic(action, step, bullet));
  }
}

function processExtensionItemDiagnostic(
  action: MarkVSpecAction,
  step: MarkVSpecProcessStep,
  bullet: ActionBulletInput
): MarkVSpecDiagnostic {
  return createRepresentedExtensionItemDiagnostic({
    context: `Action ${action.id} process step ${step.name}`,
    text: bullet.text,
    location: bullet.location
  });
}

function isCustomProcessDetailKey(key: string): boolean {
  return !isKnownProcessDetailBlock(key) && key !== "params" && key !== "display-content" && !key.includes(".");
}

function unsupportedProcessSectionItemMessage(actionId: string, stepName: string, text: string, normalized: string): string | undefined {
  if (normalized === "params") {
    return `Action ${actionId} process step ${stepName} has params: at the process level. Put params under request:, server:, sync:, response:, validation:, or case-specific params:.`;
  }

  const canonical = [
    "request",
    "receive",
    "sync",
    "server",
    "response",
    "validation",
    "when",
    "skip when",
    "parallel",
    "resolve",
    "case",
    "state",
    "navigate",
    "display",
    "update",
    "model",
    "view",
    "stop",
    "continue"
  ];
  if (canonical.includes(normalized)) {
    return undefined;
  }

  const suggestion = canonical.find((candidate) => editDistance(normalized, candidate) <= 2);
  if (!suggestion) {
    return undefined;
  }

  return `Action ${actionId} process step ${stepName} has unknown process item: ${text}. Did you mean ${suggestion}:?`;
}

function editDistance(left: string, right: string): number {
  const previous = Array.from({ length: right.length + 1 }, (_value, index) => index);
  for (let leftIndex = 0; leftIndex < left.length; leftIndex += 1) {
    let diagonal = previous[0];
    previous[0] = leftIndex + 1;
    for (let rightIndex = 0; rightIndex < right.length; rightIndex += 1) {
      const insert = previous[rightIndex + 1] + 1;
      const deleteCost = previous[rightIndex] + 1;
      const replace = diagonal + (left[leftIndex] === right[rightIndex] ? 0 : 1);
      diagonal = previous[rightIndex + 1];
      previous[rightIndex + 1] = Math.min(insert, deleteCost, replace);
    }
  }
  return previous[right.length];
}

function isImplicitProcessParameter(key: string, value: string): boolean {
  const trimmedValue = value.trim();
  return /^[A-Za-z_][A-Za-z0-9_-]*$/u.test(key) &&
    (trimmedValue.startsWith("${") || /^[A-Z]+-[\p{L}\p{N}_-]+(?:\.[A-Za-z][A-Za-z0-9_]*)?$/u.test(trimmedValue));
}

function applyProcessStepDirectCaseBullet(
  action: MarkVSpecAction,
  step: MarkVSpecProcessStep,
  bullet: ActionBulletInput,
  context: ActionParseContext,
  diagnostics: MarkVSpecDiagnostic[],
  deferredDisplayChecks: Array<() => void>
): ActionParseContext {
  const outcomeName = context.processOutcome;
  if (!outcomeName || context.processOutcomeIndent === undefined) {
    return { block: "process", processStep: step };
  }

  if (bullet.indent <= context.processOutcomeIndent) {
    return { block: "process", processStep: step };
  }

  const normalized = normalizeGrammarKey(bullet.text);
  if (normalized === "effects") {
    diagnostics.push(createDeprecatedEffectsWrapperDiagnostic(action.id, bullet.location.line));
    return {
      block: "process",
      processStep: step,
      processOutcome: outcomeName,
      processOutcomeIndent: context.processOutcomeIndent,
      processEffectsIndent: bullet.indent
    };
  }

  const nestedBlock = activeNestedBlock(context, bullet);
  const params = { actionId: action.id, step: step.marker ?? step.name, result: outcomeName };
  // A rejected display does not turn its child fields into case-level updates.
  const rejectedDisplayIndent = context.rejectedDisplayIndent;
  if (rejectedDisplayIndent !== undefined && bullet.indent === rejectedDisplayIndent + 1 &&
      /^(?:target|element|message|partial)\s*:\s*\S/u.test(bullet.text)) {
    return context;
  }
  if (!nestedBlock && /^display\s*:\s*\S/u.test(bullet.text)) {
    diagnostics.push(createMarkVSpecDiagnostic("warning", "action.process.inlineDisplay", params, bullet.location.line));
    return { ...context, rejectedDisplayIndent: bullet.indent, nestedBlock: undefined, nestedBlockIndent: undefined };
  }

  const outcome = getOutcome(step, outcomeName, bullet.location);
  const effect = checkCaseEffectBullet(bullet, nestedBlock, params, diagnostics, outcome, deferredDisplayChecks);
  if (effect) {
    const flowUnderEffects = context.processEffectsIndent !== undefined && bullet.indent > context.processEffectsIndent;
    applyStructuredEffectToOutcome(action, outcome, outcomeName, effect, nestedBlock, diagnostics, `process step ${step.name} case ${outcomeName}`, flowUnderEffects);
  }
  return {
    block: "process",
    processStep: step,
    processOutcome: outcomeName,
    processOutcomeIndent: context.processOutcomeIndent,
    processEffectsIndent: context.processEffectsIndent,
    rejectedDisplayIndent: rejectedDisplayIndent !== undefined && bullet.indent > rejectedDisplayIndent ? rejectedDisplayIndent : undefined,
    ...nextNestedContext(effect ?? bullet, context)
  };
}

function checkCaseEffectBullet(
  bullet: ActionBulletInput,
  nestedBlock: ProcessNestedBlock | undefined,
  params: { actionId: string; step: string; result: string },
  diagnostics: MarkVSpecDiagnostic[],
  outcome: MarkVSpecActionOutcome,
  deferredDisplayChecks: Array<() => void>
): ActionBulletInput | undefined {
  const line = bullet.location.line;
  if (nestedBlock === "update" && /^element\s*:/u.test(bullet.text)) {
    diagnostics.push(createMarkVSpecDiagnostic("warning", "action.process.updateElement", params, line));
    return undefined;
  }

  // Markdown can join hard breaks and separate paragraphs into the item text.
  // Use the original lines to locate an unmarked element before parsing a value.
  const lines = bullet.sourceLines;
  if (!lines || lines.length < 2) return bullet;
  const offset = lines.findIndex((text, index) => index > 0 && text.trim() !== "");
  if (offset < 0 || !/^\s*element\s*:/u.test(lines[offset])) return bullet;

  const first = lines[0].replace(/^\s*(?:[-+*]|\d+[.)])\s+/u, "").replace(/\\$/u, "").trimEnd();
  const [key, value] = splitKeyValue(first);
  if (nestedBlock === "display" && key.trim() === "target") {
    const target = value?.trim();
    // Markdown folds hard breaks into the target but leaves soft breaks
    // unparseable. Preserve the validation failure on the malformed line.
    const folded = splitKeyValue(bullet.text)[1] !== undefined;
    deferredDisplayChecks.push(() => {
      const display = outcome.display;
      const hasContent = Boolean(display?.element || display?.message || display?.partial);
      const restoreTarget = hasContent && !display?.target && !!target;
      if (restoreTarget) applyDisplayEffect(outcome, "target", target, bullet.location);

      const missingContent = folded && !display;
      const missingTarget = !folded && restoreTarget;
      diagnostics.push(createMarkVSpecDiagnostic(
        missingContent || missingTarget ? "error" : "warning",
        "action.process.missingElementBullet",
        hasContent ? { ...params, hasContent } : params,
        line + offset
      ));
    });
    return undefined;
  }
  if ((!nestedBlock && /^update\s*:$/u.test(first)) || (nestedBlock === "update" && isUpdateEffectKey(key.trim()))) {
    diagnostics.push(createMarkVSpecDiagnostic("warning", "action.process.updateElement", params, line + offset));
    return { ...bullet, text: first };
  }
  return bullet;
}

function createDeprecatedEffectsWrapperDiagnostic(actionId: string, line: number): MarkVSpecDiagnostic {
  return {
    severity: "warning",
    message: `Action ${actionId} uses non-canonical Effects wrapper. Put state, display, navigate, view, or other effects directly under #### Pn: Process ... or case:.`,
    line
  };
}

function applyProcessStepEffect(
  action: MarkVSpecAction,
  step: MarkVSpecProcessStep,
  bullet: ActionBulletInput,
  currentNestedBlock: ProcessNestedBlock | undefined,
  diagnostics: MarkVSpecDiagnostic[]
): void {
  const [keyPart, valuePart] = splitKeyValue(bullet.text);
  const key = keyPart.trim();
  const value = valuePart?.trim();

  if (key === "display") {
    ensureDisplayEffect(step, bullet.location);
    return;
  }

  if (value === undefined) {
    return;
  }

  const sideEffect = structuredSideEffect(key, value);
  if (sideEffect) {
    step.sideEffects.push(sideEffect);
    addPropertyLocation(step.propertyLocations, key, bullet.location);
    return;
  }

  if (key === "state" || key === "navigate") {
    step.to = value;
    addPropertyLocation(step.propertyLocations, key, bullet.location);
    for (const from of action.fromStates) {
      action.transitions.push({
        from,
        to: value,
        location: bullet.location,
        raw: `${key}: ${value}`
      });
    }
    return;
  }

  if (value !== undefined && (currentNestedBlock === "display" || currentNestedBlock === "display-content")) {
    applyDisplayEffect(step, key, value, bullet.location, currentNestedBlock === "display-content");
    return;
  }

  if (key === "update") {
    return;
  }

  if (isUpdateEffectKey(key)) {
    if (currentNestedBlock === "update") {
      applyActionEffect(step, key, value, bullet.location);
      return;
    }

    reportWarning(
      diagnostics,
      `Action ${action.id} process step ${step.name} has unsupported effect entry: ${bullet.text}. Put update details under an update block.`,
      bullet.location.line
    );
    return;
  }

  reportWarning(
    diagnostics,
    `Action ${action.id} process step ${step.name} has unsupported effect entry: ${bullet.text}. Use model, view, state, navigate, or update.`,
    bullet.location.line
  );
}

function isProcessStepDirectEffect(key: string, value: string | undefined, currentNestedBlock: ProcessNestedBlock | undefined): boolean {
  if (currentNestedBlock === "display" || currentNestedBlock === "display-content" || currentNestedBlock === "update") {
    return true;
  }

  if (value === undefined) {
    return false;
  }

  return key === "state" || key === "navigate" || key === "display" || key === "update" || structuredSideEffect(key, value) !== undefined;
}

function applyActionStructuredEffect(
  action: MarkVSpecAction,
  result: string | undefined,
  bullet: ActionBulletInput,
  currentNestedBlock: ProcessNestedBlock | undefined,
  diagnostics: MarkVSpecDiagnostic[]
): void {
  const [keyPart, valuePart] = splitKeyValue(bullet.text);
  const key = keyPart.trim();
  const value = valuePart?.trim();

  if (value === undefined && result && isProcessCaseFlowDirective(key)) {
    reportWarning(
      diagnostics,
      `Action ${action.id} case ${result} has unsupported flow directive ${key}. Use stop or continue only under a process case block.`,
      bullet.location.line
    );
    return;
  }

  if (value === undefined) {
    return;
  }

  if (result) {
    const outcome = getOutcome(action, result, bullet.location);
    applyStructuredEffectToOutcome(action, outcome, result, bullet, currentNestedBlock, diagnostics, `case ${result}`);
    return;
  }

  if (currentNestedBlock === "params") {
    applyRouteParam(action.routeParams, key, value, bullet.location);
    action.properties[`route param ${key}`] = value;
    addPropertyLocation(action.propertyLocations, `route param ${key}`, bullet.location);
    return;
  }

  if (key === "state" || key === "navigate") {
    for (const from of action.fromStates) {
      action.transitions.push({
        from,
        to: value,
        location: bullet.location,
        raw: `${key}: ${value}`
      });
    }
    return;
  }

  if (key === "update") {
    return;
  }

  if (key === "params") {
    return;
  }

  if (isUpdateEffectKey(key)) {
    if (result && currentNestedBlock === "update") {
      const outcome = getOutcome(action, result, bullet.location);
      applyActionEffect(outcome, key, value, bullet.location);
      return;
    }

    reportWarning(
      diagnostics,
      `Action ${action.id} has unsupported ${result ? `case ${result}` : "effect"} entry: ${bullet.text}. Put update details under an update block.`,
      bullet.location.line
    );
    return;
  }

  reportWarning(
    diagnostics,
    `Action ${action.id} has unsupported effect entry: ${bullet.text}. Use description, state, navigate, response, from, params, or update.`,
    bullet.location.line
  );
}

function applyStructuredEffectToOutcome(
  action: MarkVSpecAction,
  outcome: MarkVSpecActionOutcome,
  result: string,
  bullet: ActionBulletInput,
  currentNestedBlock: ProcessNestedBlock | undefined,
  diagnostics: MarkVSpecDiagnostic[],
  contextLabel: string,
  flowUnderEffects = false
): void {
  const [keyPart, valuePart] = splitKeyValue(bullet.text);
  const key = keyPart.trim();
  const value = valuePart?.trim();

  if (["save", "restore", "consume", "discard"].includes(key) && !currentNestedBlock && contextLabel.startsWith("process step ")) {
    (outcome.transfers ??= []).push({ key, value: value ?? "", location: bullet.location });
    return;
  }
  if (key === "after initial display" && !currentNestedBlock && contextLabel.startsWith("process step ")) {
    outcome.afterInitialDisplay = value ?? "";
    addPropertyLocation(outcome.propertyLocations, key, bullet.location);
    return;
  }
  if (value === undefined && isProcessCaseFlowDirective(key) && contextLabel.startsWith("process step ")) {
    const flow = key.trim().toLowerCase() as "stop" | "continue";
    outcome.flow = flow;
    outcome.flowDirectives.push({ value: flow, location: bullet.location, underEffects: flowUnderEffects });
    addPropertyLocation(outcome.propertyLocations, "flow", bullet.location);
    return;
  }

  if (value !== undefined && (currentNestedBlock === "display" || currentNestedBlock === "display-content")) {
    applyDisplayEffect(outcome, key, value, bullet.location, currentNestedBlock === "display-content");
    return;
  }

  if (currentNestedBlock === "params" && value !== undefined) {
    applyRouteParam(outcome.routeParams, key, value, bullet.location);
    addPropertyLocation(outcome.propertyLocations, `route param ${key}`, bullet.location);
    return;
  }

  if (value === undefined) {
    return;
  }

  if (key === "response") {
    outcome.response = {
      result,
      definition: value,
      location: bullet.location
    };
    if (action.outcomes.includes(outcome)) {
      action.responses.push(outcome.response);
      action.properties[`response ${result}`] = value;
      addPropertyLocation(action.propertyLocations, `response ${result}`, bullet.location);
    }
    addPropertyLocation(outcome.propertyLocations, "response", bullet.location);
    return;
  }

  if (key === "description") {
    outcome.description = value;
    addPropertyLocation(outcome.propertyLocations, "description", bullet.location);
    return;
  }

  if (key === "result") {
    addPropertyLocation(outcome.propertyLocations, "result", bullet.location);
    reportWarning(
      diagnostics,
      `Action ${action.id} has unsupported ${contextLabel} entry: ${bullet.text}. Use description for case-level explanatory text; keep result at the Process level.`,
      bullet.location.line
    );
    return;
  }

  const sideEffect = structuredSideEffect(key, value);
  if (sideEffect) {
    outcome.sideEffects.push(sideEffect);
    addPropertyLocation(outcome.propertyLocations, key, bullet.location);
    return;
  }

  if (key === "from") {
    outcome.from = value;
    addPropertyLocation(outcome.propertyLocations, "from", bullet.location);
    return;
  }

  if (key === "error code" || key === "error codes") {
    outcome.errorCodes.push(...splitReferenceList(value));
    addPropertyLocation(outcome.propertyLocations, key, bullet.location);
    return;
  }

  if (key === "business rule" || key === "business rules") {
    outcome.businessRules.push(...splitReferenceList(value));
    addPropertyLocation(outcome.propertyLocations, key, bullet.location);
    return;
  }

  if (key === "state" || key === "navigate") {
    outcome.to = value;
    addPropertyLocation(outcome.propertyLocations, key, bullet.location);
    const fromStates = outcome.from ? [outcome.from] : action.fromStates;
    for (const from of fromStates) {
      action.transitions.push({
        from,
        result,
        to: value,
        location: bullet.location,
        raw: `${key}: ${value}`
      });
    }
    return;
  }

  if (key === "update") {
    return;
  }

  if (key === "display") {
    return;
  }

  if (key === "params") {
    return;
  }

  if (isUpdateEffectKey(key)) {
    if (currentNestedBlock === "update") {
      applyActionEffect(outcome, key, value, bullet.location);
      return;
    }

    reportWarning(
      diagnostics,
      `Action ${action.id} has unsupported ${contextLabel} entry: ${bullet.text}. Put update details under an update block.`,
      bullet.location.line
    );
    return;
  }

  reportWarning(
    diagnostics,
    `Action ${action.id} has unsupported ${contextLabel} entry: ${bullet.text}. Use description, state, navigate, response, from, params, update, stop, or continue.`,
    bullet.location.line
  );
}

function ensureDisplayEffect(owner: MarkVSpecProcessStep | MarkVSpecActionOutcome, location: SourceLocation) {
  owner.display ??= {
    contentSource: [],
    location,
    propertyLocations: {}
  };
  return owner.display;
}

function applyDisplayEffect(owner: MarkVSpecProcessStep | MarkVSpecActionOutcome, key: string, value: string, location: SourceLocation, nestedContent = false): void {
  const display = ensureDisplayEffect(owner, location);
  if (nestedContent) {
    display.contentSource.push({ key, value, location });
    addPropertyLocation(display.propertyLocations, `content.${key}`, location);
    return;
  }
  if (key === "target" || key === "element" || key === "message" || key === "partial" || key === "content") {
    display[key] = value;
  } else if (key === "match by") {
    display.matchBy = value;
  } else {
    display.contentSource.push({ key, value, location });
  }
  addPropertyLocation(display.propertyLocations, key, location);
}

function applyRouteParam(params: MarkVSpecRouteParam[], name: string, source: string, location: SourceLocation): void {
  params.push({
    name,
    source,
    location
  });
}

function isUpdateEffectKey(key: string): boolean {
  return key === "target" || key === "mode" || key === "fragment" || key === "content" || key === "side effect";
}

function structuredSideEffect(key: string, value: string): string | undefined {
  if (key === "model" && /^\$\{model\.[^}]+\}\s*=/.test(value)) {
    return `${key}: ${value}`;
  }
  if (key === "view" && /^\$\{view\.[^}]+\}\s*=/.test(value)) {
    return `${key}: ${value}`;
  }
  return undefined;
}

function applyActionEffect(
  target: {
    request?: { method: string; path: string };
    target?: string;
    mode?: string;
    fragment?: string;
    content?: string;
    sideEffects: string[];
    propertyLocations: Record<string, SourceLocation[]>;
  },
  key: string,
  value: string,
  location: SourceLocation
): void {
  if (key === "request") {
    const request = /^([A-Z]+)\s+(.+)$/.exec(value);
    if (request) {
      target.request = {
        method: request[1],
        path: request[2]
      };
    }
  } else if (key === "target" || key === "mode" || key === "fragment" || key === "content") {
    target[key] = value;
  } else if (key === "side effect") {
    target.sideEffects.push(value);
  }

  addPropertyLocation(target.propertyLocations, key, location);
}

function activeNestedBlock(context: ActionParseContext, bullet: ActionBulletInput): ProcessNestedBlock | undefined {
  return context.nestedBlockIndent !== undefined && bullet.indent > context.nestedBlockIndent
    ? context.nestedBlock
    : undefined;
}

function nextNestedContext(bullet: ActionBulletInput, context: ActionParseContext): Pick<ActionParseContext, "nestedBlock" | "nestedBlockIndent"> {
  const normalized = normalizeGrammarKey(bullet.text);
  if (isProcessDetailNestedBlock(context.nestedBlock) && normalized === "params") {
    return {
      nestedBlock: `${context.nestedBlock}.params`,
      nestedBlockIndent: bullet.indent
    };
  }

  if (normalized === "update" || normalized === "params" || normalized === "receive" || normalized === "result" || isKnownProcessDetailBlock(normalized) || normalized === "display") {
    return {
      nestedBlock: normalized,
      nestedBlockIndent: bullet.indent
    };
  }

  if (context.nestedBlock === "display" && normalized === "content") {
    return {
      nestedBlock: "display-content",
      nestedBlockIndent: bullet.indent
    };
  }

  if (context.block === "process" && isCustomProcessDetailBlockStart(bullet.text)) {
    return {
      nestedBlock: normalized,
      nestedBlockIndent: bullet.indent
    };
  }

  if (context.nestedBlockIndent !== undefined && bullet.indent > context.nestedBlockIndent) {
    return {
      nestedBlock: context.nestedBlock,
      nestedBlockIndent: context.nestedBlockIndent
    };
  }

  return {};
}

export function isKnownProcessDetailBlock(normalized: string): boolean {
  return processDetailBlockKeys.has(normalized) && isGrammarStructuredItemCanonical("action.process-detail", normalized);
}

function isProcessDetailBlockLabel(normalized: string): boolean {
  return isKnownProcessDetailBlock(normalized);
}

export function isCustomProcessDetailBlockStart(text: string): boolean {
  const trimmed = text.trim();
  if (!trimmed.endsWith(":")) {
    return false;
  }
  const normalized = normalizeGrammarKey(trimmed);
  return /^[a-z][a-z0-9_-]*$/u.test(normalized)
    && !["triggered", "from", "process", "otherwise", "case", "effects", "receive", "result", "params"].includes(normalized)
    && !isProcessSyntaxOnlyBlockLabel(normalized)
    && !isKnownProcessDetailBlock(normalized);
}

function isProcessSyntaxOnlyBlockLabel(normalized: string): boolean {
  return grammarItemForContext("action.process-syntax", normalized)?.represented ?? false;
}

function isNonCanonicalProcessBlockLabel(normalized: string): boolean {
  return nonCanonicalProcessBlockKeys.has(normalizeGrammarKey(normalized));
}

function representedValueLessProcessDetail(text: string): { key: string; value: string } | undefined {
  const trimmed = text.trim();
  if (isHttpRequestMethodPath(trimmed)) {
    return { key: "request", value: trimmed };
  }

  if (/^[A-Za-z_][A-Za-z0-9_.]*\([^)]*\)$/u.test(trimmed)) {
    return { key: "server", value: trimmed };
  }

  return undefined;
}

function isHttpRequestMethodPath(text: string): boolean {
  return /^(?:GET|POST|PUT|PATCH|DELETE|HEAD|OPTIONS)\s+\/\S*$/u.test(text.trim());
}

function isProcessDetailNestedBlock(block: ProcessNestedBlock | undefined): block is string {
  if (!block) {
    return false;
  }
  if (["input", "receive", "result", "update", "params", "display", "display-content"].includes(block)) {
    return false;
  }
  return isKnownProcessDetailBlock(block) || block.includes(".") || /^[a-z][a-z0-9_-]*$/u.test(block);
}

function getOutcome(
  owner: MarkVSpecAction | MarkVSpecProcessStep, result: string, location: SourceLocation, startOccurrence = false
): MarkVSpecActionOutcome {
  // Child bullets belong to the most recent occurrence. The legacy projection
  // still creates exactly one outcome per name, even for interleaved cases.
  const last = "processSteps" in owner ? undefined : owner.outcomes.at(-1);
  const existing = startOccurrence ? undefined :
    last?.result === result ? last : owner.outcomes.find((outcome) => outcome.result === result);
  if (existing) {
    existing.location ??= location;
    return existing;
  }

  const outcome: MarkVSpecActionOutcome = {
    result,
    location,
    flowDirectives: [],
    sideEffects: [],
    errorCodes: [],
    businessRules: [],
    routeParams: [],
    propertyLocations: {}
  };
  owner.outcomes.push(outcome);
  return outcome;
}
