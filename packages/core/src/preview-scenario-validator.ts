import { reportError, reportWarning } from "./report.js";
import { actionEffectOwners } from "./action-process-read-model.js";
import { allResolvedLayoutGroups } from "./layout-resolution.js";
import { createMarkVSpecDiagnostic } from "./diagnostic-messages.js";
import type {
  MarkVSpecDiagnostic,
  MarkVSpecElement,
  MarkVSpecLayoutGroup,
  MarkVSpecParseResult,
  MarkVSpecPreviewScenario,
  MarkVSpecViewContextDefinition,
  SourceLocation
} from "./types.js";

export interface PreviewScenarioValidationSupport {
  extractRoutePlaceholders(route: string): Set<string>;
  firstPropertyLine(owner: { propertyLocations: Record<string, SourceLocation[]> }, key: string): number | undefined;
}

export interface ViewContextPreviewScenarioValidationInput {
  result: MarkVSpecParseResult;
  deferSharedViews: boolean;
  viewContextSampleNames: Set<string>;
  stateNames: Set<string>;
  elementsById: Map<string, MarkVSpecElement>;
  diagnostics: MarkVSpecDiagnostic[];
  support: PreviewScenarioValidationSupport;
}

export function validateViewContextsAndPreviewScenarios(input: ViewContextPreviewScenarioValidationInput): void {
  const {
    result,
    deferSharedViews,
    viewContextSampleNames,
    stateNames,
    elementsById,
    diagnostics,
    support
  } = input;
  for (const context of result.viewContexts) {
    if (context.scope === "shared" && result.screen.type !== "template") {
      reportError(
        diagnostics,
        `View Context ${context.name} scope: shared is only allowed in a template.`,
        support.firstPropertyLine(context, "scope") ?? context.location.line
      );
    }
  }

  const references = collectViewReferences(result, stateNames, diagnostics);
  const viewContextByName = new Map(result.viewContexts.map((context) => [context.name, context]));
  validateViewReferences(
    references.filter((reference) => !deferSharedViews || viewContextByName.has(reference.name)),
    viewContextByName,
    diagnostics
  );

  if (result.previewScenarios.length > 0) {
    const scenarioNames = new Set(result.previewScenarios.map((scenario) => scenario.name));
    const layouts = allResolvedLayoutGroups(result);
    for (const scenario of result.previewScenarios) {
      const report = (key: string, message: string, severity: "warning" | "error" = "error") => diagnostics.push({
        severity,
        message: `Preview Scenario ${scenario.name} ${message}`,
        line: support.firstPropertyLine(scenario, key) ?? scenario.location.line
      });
      const scenarioNameIsStateName = stateNames.has(scenario.name);
      const isBaselineStateSample = scenarioNameIsStateName && !scenario.state;
      if (isBaselineStateSample) {
        validateBaselinePreviewScenario(scenario, diagnostics, support);
      } else if (!scenario.state) {
        diagnostics.push(createMarkVSpecDiagnostic(
          "error",
          "previewScenario.missingState",
          { scenario: scenario.name },
          scenario.location.line
        ));
      } else if (!stateNames.has(scenario.state)) {
        report("state", `references missing state ${scenario.state}.`);
      } else if (scenarioNameIsStateName && scenario.state === scenario.name) {
        report("state", `matches a state name and repeats state: ${scenario.state}. Omit state: to define baseline state samples.`, "warning");
      } else if (scenarioNameIsStateName && scenario.state !== scenario.name) {
        report("state", `matches a state name but references state ${scenario.state}. Use a different scenario name or omit state: for baseline state samples.`);
      }

      if (scenario.view && !viewContextSampleNames.has(scenario.view)) {
        report("view", `references missing view context sample ${scenario.view}.`);
      }

      if (scenario.before) {
        if (scenario.before === scenario.name) {
          report("before", `before target cannot reference itself.`);
        } else if (!stateNames.has(scenario.before) && !scenarioNames.has(scenario.before)) {
          report("before", `references missing before target ${scenario.before}.`);
        }
      }

      diagnostics.push(...validatePreviewScenarioCases(result, scenario));
      validateSelectedViewAgainstState(result, scenario, diagnostics);
      validatePreviewScenarioSamples(scenario, elementsById, layouts, diagnostics);
      validatePreviewScenarioRouteSamples(scenario, result.screen.route, diagnostics, support);
    }
  }

  validateDataSourceSampleRows(result, diagnostics, support);
}

function validateSelectedViewAgainstState(
  result: MarkVSpecParseResult,
  scenario: MarkVSpecPreviewScenario,
  diagnostics: MarkVSpecDiagnostic[]
): void {
  if (!scenario.view || !scenario.state) return;
  const state = result.states.find((candidate) => candidate.name === scenario.state);
  const sample = result.viewContextSamples.find((candidate) => candidate.name === scenario.view);
  if (!state?.requires || !sample) return;
  for (const [name, value] of Object.entries(state.requires)) {
    if (Object.hasOwn(sample.values, name) && sample.values[name] !== value) {
      diagnostics.push({
        severity: "error",
        code: "previewScenario.viewConflictsWithRequires",
        message: `Preview Scenario ${scenario.name} selects View Context Sample ${sample.name} with ${name}: ${sample.values[name]}, but state ${state.name} requires ${name}: ${value} (line ${state.requireLocations?.[name]?.[0]?.line ?? state.location.line}).`,
        line: sample.valueLocations[name]?.[0]?.line ?? sample.location.line
      });
    }
  }
}

function validateBaselinePreviewScenario(
  scenario: MarkVSpecParseResult["previewScenarios"][number],
  diagnostics: MarkVSpecDiagnostic[],
  support: PreviewScenarioValidationSupport
): void {
  function disallow(key: string, line?: number) {
    reportError(
      diagnostics,
      `Preview Scenario ${scenario.name} is a baseline state sample and cannot define ${key}. Use samples or route only, or add state: with a distinct scenario name for an additional preview variant.`,
      line ?? scenario.location.line
    );
  }
  for (const key of Object.keys(scenario.properties)) {
    if (key !== "samples" && key !== "route") disallow(key, support.firstPropertyLine(scenario, key));
  }
  if (scenario.cases.length) disallow("cases", scenario.cases[0].location.line);
}

export function isExternalTransitionTarget(value: string): boolean {
  return value.startsWith("SCR-") || value.startsWith("/") || /^https?:\/\//.test(value);
}

export function validatePreviewScenarioCases(
  result: MarkVSpecParseResult,
  scenario: MarkVSpecPreviewScenario,
  strictCaseDestination = false
): MarkVSpecDiagnostic[] {
  const diagnostics: MarkVSpecDiagnostic[] = [];
  const state = result.states.find((candidate) => candidate.name === scenario.state);
  const strict = strictCaseDestination || Boolean(scenario.template || scenario.partials || state?.requires);
  for (const caseRef of scenario.cases) {
    const action = result.actions.find((candidate) => candidate.id === caseRef.actionId);
    if (!action) {
      reportError(
        diagnostics,
        `Preview Scenario ${scenario.name} references missing action ${caseRef.actionId}.`,
        caseRef.location.line
      );
      continue;
    }
    const step = action.processSteps.find((candidate) => candidate.marker === caseRef.processMarker);
    if (!step) {
      reportError(
        diagnostics,
        `Preview Scenario ${scenario.name} references missing process marker ${caseRef.processMarker} on action ${caseRef.actionId}.`,
        caseRef.location.line
      );
      continue;
    }
    const outcomes = step.outcomes.filter((candidate) => candidate.result === caseRef.caseName);
    const [outcome] = outcomes;
    if (!outcome) {
      reportError(
        diagnostics,
        `Preview Scenario ${scenario.name} references missing case ${caseRef.raw}.`,
        caseRef.location.line
      );
      continue;
    }
    if (strict && (outcomes.length > 1 || outcome.additionalCaseLocations?.length)) {
      const lines = outcomes
        .flatMap((candidate) => [candidate.location, ...(candidate.additionalCaseLocations ?? [])])
        .filter((location): location is SourceLocation => location !== undefined)
        .map((location) => location.line);
      diagnostics.push({
        severity: "error",
        code: "previewScenario.ambiguousCase",
        message: `Preview Scenario ${scenario.name} references ambiguous case ${caseRef.raw} declared at lines ${lines.join(", ")}.`,
        line: caseRef.location.line
      });
      continue;
    }
    if (!scenario.state || !outcome.to || outcome.to === scenario.state) continue;
    if (isExternalTransitionTarget(outcome.to)) {
      // The last state or navigate entry supplies outcome.to.
      const stateLine = outcome.propertyLocations["state"]?.at(-1)?.line ?? 0;
      const navigateLine = outcome.propertyLocations["navigate"]?.at(-1)?.line ?? 0;
      if (stateLine <= navigateLine) continue;
    }
    diagnostics.push({
      severity: strict ? "error" : "warning",
      ...(strict ? { code: "previewScenario.caseDestinationMismatch" } : {}),
      message: `Preview Scenario ${scenario.name} state ${scenario.state} does not match case ${caseRef.raw} state effect ${outcome.to}.`,
      line: caseRef.location.line
    });
  }
  return diagnostics;
}

function validatePreviewScenarioSamples(
  scenario: MarkVSpecParseResult["previewScenarios"][number],
  elementsById: Map<string, MarkVSpecElement>,
  layouts: MarkVSpecLayoutGroup[],
  diagnostics: MarkVSpecDiagnostic[]
): void {
  for (const sample of scenario.samples) {
    if (sample.elementId.startsWith("V-")) continue;
    if (sample.elementId.startsWith("L-")) {
      const matches = layouts.filter(layout => layout.id === sample.elementId);
      const code = matches.length === 0 ? "previewScenario.samplesMissingLayout"
        : matches.some(layout => layout.repeat) ? undefined : "previewScenario.samplesNonRepeatingLayout";
      if (code) {
        diagnostics.push(createMarkVSpecDiagnostic("error", code,
          { scenario: scenario.name, layoutId: sample.elementId }, sample.location.line));
      }
      continue;
    }
    const element = elementsById.get(sample.elementId);
    if (!element) {
      diagnostics.push(createMarkVSpecDiagnostic(
        "error",
        "previewScenario.samplesMissingElement",
        { scenario: scenario.name, elementId: sample.elementId },
        sample.location.line
      ));
      continue;
    }
    if (sample.rows && element.type !== "Table" && element.type !== "List") {
      reportWarning(
        diagnostics,
        `Preview Scenario ${scenario.name} rows sample target ${sample.elementId} must be a Table or List element.`,
        sample.rows.location.line
      );
    }
    if (sample.value !== undefined && (element.type === "Table" || element.type === "List")) {
      reportWarning(
        diagnostics,
        `Preview Scenario ${scenario.name} scalar sample target ${sample.elementId} should not be a Table or List element. Use rows instead.`,
        sample.location.line
      );
    }
  }
}

function validatePreviewScenarioRouteSamples(
  scenario: MarkVSpecParseResult["previewScenarios"][number],
  screenRoute: string | undefined,
  diagnostics: MarkVSpecDiagnostic[],
  support: PreviewScenarioValidationSupport
): void {
  if (scenario.route.length === 0) {
    return;
  }
  if (!screenRoute) {
    reportWarning(
      diagnostics,
      `Preview Scenario ${scenario.name} defines route samples, but screen route is not defined.`,
      scenario.route[0]?.location.line ?? scenario.location.line
    );
    return;
  }

  const declared = support.extractRoutePlaceholders(screenRoute);
  for (const routeSample of scenario.route) {
    if (routeSample.key !== "hash" && !declared.has(routeSample.key)) {
      reportWarning(
        diagnostics,
        `Preview Scenario ${scenario.name} route sample ${routeSample.key} does not match any :param in screen route.`,
        routeSample.location.line
      );
    }
  }
}

function validateDataSourceSampleRows(
  result: MarkVSpecParseResult,
  diagnostics: MarkVSpecDiagnostic[],
  support: PreviewScenarioValidationSupport
): void {
  const scenarioRowElementIds = new Set(
    result.previewScenarios.flatMap((scenario) => scenario.samples.filter((sample) => sample.rows).map((sample) => sample.elementId))
  );
  for (const element of result.elements) {
    if (element.type !== "Table" && element.type !== "List") {
      continue;
    }
    if (element.properties["source"] !== "data") {
      continue;
    }
    if (element.sampleRows || scenarioRowElementIds.has(element.id)) {
      continue;
    }
    reportWarning(
      diagnostics,
      `Element ${element.id} source data should define sample rows or Preview Scenario rows.`,
      support.firstPropertyLine(element, "source") ?? element.location.line
    );
  }
}

interface ViewReference {
  name: string;
  value?: string;
  kind: string;
  line?: number;
}

export function validateDeferredSharedViewReferences(
  result: MarkVSpecParseResult,
  sharedViewContexts: MarkVSpecViewContextDefinition[] = []
): MarkVSpecDiagnostic[] {
  const diagnostics: MarkVSpecDiagnostic[] = [];
  const localNames = new Set(result.viewContexts.map((context) => context.name));
  const sharedByName = new Map(sharedViewContexts.filter((context) => context.scope === "shared").map((context) => [context.name, context]));
  const references = collectViewReferences(result).filter((reference) => !localNames.has(reference.name));
  validateViewReferences(references, sharedByName, diagnostics);
  return diagnostics;
}

function validateViewReferences(
  references: ViewReference[],
  definitions: Map<string, MarkVSpecViewContextDefinition>,
  diagnostics: MarkVSpecDiagnostic[]
): void {
  for (const { name, value, kind, line } of references) {
    const definition = definitions.get(name);
    if (!definition) {
      diagnostics.push({ severity: "error", message: `${kind} references missing view context ${name}.`, line });
    } else if (value !== undefined && !definition.values.some((candidate) => candidate.value === value)) {
      diagnostics.push({ severity: "error", message: `${kind} sets ${name} to unsupported value ${value}.`, line });
    }
  }
}

function collectViewReferences(
  result: MarkVSpecParseResult,
  stateNames?: Set<string>,
  diagnostics?: MarkVSpecDiagnostic[]
): ViewReference[] {
  const references: ViewReference[] = [];
  for (const sample of result.viewContextSamples) {
    for (const [name, value] of Object.entries(sample.values)) {
      references.push({
        name,
        value,
        kind: `View Context Sample ${sample.name}`,
        line: sample.valueLocations[name]?.[0]?.line ?? sample.location.line
      });
    }
  }
  for (const state of result.states) {
    for (const [name, value] of Object.entries(state.requires ?? {})) {
      references.push({
        name,
        value,
        kind: `State ${state.name} requirement`,
        line: state.requireLocations?.[name]?.[0]?.line ?? state.location.line
      });
    }
  }
  collectConditionViewReferences(result, references, stateNames, diagnostics);
  collectEffectViewReferences(result, references);
  return references;
}

function collectConditionViewReferences(
  result: MarkVSpecParseResult,
  references: ViewReference[],
  stateNames?: Set<string>,
  diagnostics?: MarkVSpecDiagnostic[]
): void {
  const check = (condition: string, line: number): void => {
    for (const reference of condition.matchAll(/\$\{(state|view)\.([^}]+)\}/gu)) {
      const [, namespace, name] = reference;
      const trimmed = name.trim();
      if (namespace === "state" && stateNames && !stateNames.has(trimmed)) {
        diagnostics?.push({
          severity: "error",
          message: `Condition references missing state ${trimmed}.`,
          line
        });
      }
      if (namespace === "view") {
        references.push({ name: trimmed, kind: "Condition", line });
      }
    }
  };

  for (const element of result.elements) {
    for (const [key, conditions] of [
      ["visible when", element.visibleWhen],
      ["hidden when", element.hiddenWhen],
      ["disabled when", element.disabledWhen],
      ["open when", element.openWhen]
    ] as const) {
      conditions.forEach((condition, index) => check(condition, element.propertyLocations[key]?.[index]?.line ?? element.location.line));
    }
    for (const item of element.tabs) {
      item.activeWhen.forEach((condition, index) => check(condition, item.propertyLocations["active when"]?.[index]?.line ?? item.location.line));
    }
    for (const item of element.accordionItems) {
      item.openWhen.forEach((condition, index) => check(condition, item.propertyLocations["open when"]?.[index]?.line ?? item.location.line));
    }
    for (const item of element.actionMenuItems) {
      item.disabledWhen.forEach((condition, index) => check(condition, item.propertyLocations["disabled when"]?.[index]?.line ?? item.location.line));
    }
  }
  for (const layout of allResolvedLayoutGroups(result)) {
    for (const key of ["visible when", "hidden when", "disabled when", "enabled when", "selected when", "active when"]) {
      layoutPropertyValues(layout, key).forEach((value, index) => check(value, layout.propertyLocations[key]?.[index]?.line ?? layout.location.line));
    }
  }
}

function layoutPropertyValues(group: MarkVSpecLayoutGroup, key: string): string[] {
  const values = group.items
    .filter((item) => item.type === "property" && item.scope === "metadata" && item.key === key)
    .map((item) => item.type === "property" ? item.value : "");
  if (values.length > 0) {
    return values;
  }
  const value = group.properties[key];
  return typeof value === "string" ? [value] : [];
}

function collectEffectViewReferences(result: MarkVSpecParseResult, references: ViewReference[]): void {
  const check = (sideEffect: string, line: number | undefined): void => {
    const match = /^view:\s*\$\{view\.([^}]+)\}\s*=\s*(.+)$/u.exec(sideEffect.trim());
    if (match) {
      const [, name, rawValue] = match;
      references.push({ name: name.trim(), value: rawValue.trim(), kind: "View effect", line });
    }
  };

  for (const action of result.actions) {
    for (const owner of actionEffectOwners(action)) {
      owner.sideEffects.forEach((sideEffect, index) => {
        check(sideEffect, owner.propertyLocations.view?.[index]?.line ?? owner.location?.line);
      });
    }
  }
}
