import { primaryDisplayState, resolveDisplayState } from "./display-state.js";
import { allResolvedLayoutGroups } from "./layout-resolution.js";
import { PARTIAL_REFERENCE_MAX_DEPTH } from "./partial-reference-limit.js";
import { validateDeferredSharedViewReferences, validatePreviewScenarioCases } from "./preview-scenario-validator.js";
import { ruleVisibility } from "./preview-condition.js";
import { documentDisplayRenderer, layoutViewports, renderMarkVSpecHtml, resolveViewport } from "./renderer.js";
import { mapSlotContentsByName, resolveSlotContent } from "./renderer-slot-orchestration.js";
import {
  baselinePreviewScenarioRouteByState,
  baselinePreviewScenarioSamplesByState,
  displayEffectsForScenarioCases,
  mergeScenarioRoute,
  mergeScenarioSamples,
  screenRouteSamplesFor
} from "./state-screen-scenario-model.js";
import { modelValuesForState, scenarioRouteValues } from "./state-views-read-model.js";
import type {
  MarkVSpecDiagnostic,
  MarkVSpecLayoutGroup,
  MarkVSpecParseResult,
  MarkVSpecPartialReference,
  MarkVSpecPreviewScenario,
  MarkVSpecRenderOptions,
  MarkVSpecViewContextDefinition,
  SourceLocation
} from "./types.js";

type Spec = MarkVSpecParseResult;
type Scenario = MarkVSpecPreviewScenario;
type ViewValues = Record<string, boolean | string>;

export interface ResolvedPreviewDocument {
  result: Spec;
  sourcePath?: string;
  stateName: string | undefined;
  scenario?: Scenario;
  viewValues: ViewValues;
  samples: Scenario["samples"];
  route: Scenario["route"];
  placement?: MarkVSpecLayoutGroup;
}

export interface ResolvedScenarioComposition {
  screen: ResolvedPreviewDocument;
  template?: ResolvedPreviewDocument;
  partials: Map<string, ResolvedPreviewDocument>;
  /** Exact placement, including when different Slots reuse a Layout ID. */
  partialsByPlacement: Map<MarkVSpecPartialReference, ResolvedPreviewDocument>;
  diagnostics: MarkVSpecDiagnostic[];
}

// A bundle may load core through both its Node and browser entry points.
// Keep origin metadata on the parse result so both can read it, without
// including entire source documents or local paths in exported JSON.
const origin = Symbol.for("@markvspec/core/scenario-origin");
interface ScenarioOrigin { screen?: Spec; template?: Spec; path?: string }
function originOf(result: Spec): ScenarioOrigin | undefined {
  return (result as Spec & { [origin]?: ScenarioOrigin })[origin];
}
function setOrigin(result: Spec, metadata: ScenarioOrigin): void {
  Object.defineProperty(result, origin, { value: metadata, configurable: true });
}

export function markScenarioDocumentPath(result: Spec, path: string | undefined): void {
  if (path !== undefined) setOrigin(result, { ...originOf(result), path });
}

export function registerScenarioTemplate(composed: Spec, screen: Spec, template: Spec, screenPath?: string, templatePath?: string): void {
  setOrigin(composed, { screen, template, path: screenPath });
  markScenarioDocumentPath(screen, screenPath);
  markScenarioDocumentPath(template, templatePath);
}

export function scenarioDefinitionDocuments(result: Spec) {
  return [originOf(result)?.screen ?? result, originOf(result)?.template]
    .filter((document): document is Spec => document !== undefined);
}

export function scenarioDocumentPath(result: Spec): string | undefined {
  return originOf(result)?.path;
}

export function sharedViewContractDiagnostics(screen: Spec, template?: Spec): MarkVSpecDiagnostic[] {
  const shared = template?.viewContexts.filter(context => context.scope === "shared") ?? [];
  const diagnostics = validateDeferredSharedViewReferences(screen, shared);
  for (const context of screen.viewContexts) {
    const inherited = shared.find(definition => definition.name === context.name);
    if (inherited) diagnostics.push({
      severity: "error",
      line: context.location.line,
      message: `View Context ${context.name} redeclares a shared key from ${definitionLabel(template!, inherited.location)}.`
    });
  }
  return diagnostics.map(diagnostic => ({ ...diagnostic, sourcePath: scenarioDocumentPath(screen) }));
}

export function resolveScenarioComposition(
  result: Spec,
  stateName: string | undefined,
  scenario?: Scenario,
  partialPreviews?: ReadonlyMap<string, Spec>,
  viewport?: string
): ResolvedScenarioComposition {
  return resolveScenarioBranch(result, stateName, scenario, partialPreviews, viewport, new Set([result]));
}

function resolveScenarioBranch(
  result: Spec,
  stateName: string | undefined,
  scenario: Scenario | undefined,
  partialPreviews: ReadonlyMap<string, Spec> | undefined,
  viewport: string | undefined,
  ancestors: ReadonlySet<Spec>
): ResolvedScenarioComposition {
  const screenDefinition = originOf(result)?.screen ?? result;
  const templateDefinition = originOf(result)?.template;
  const diagnostics: MarkVSpecDiagnostic[] = [];
  const independent = templateDefinition && usesIndependentTemplatePreview(screenDefinition, templateDefinition);
  const shared = templateDefinition?.viewContexts.filter(context => context.scope === "shared") ?? [];
  // Legacy compositions use the combined preview scenarios for baseline samples,
  // route data and named views. Keep the selected scenario's source separate.
  const screen = resolveDocument(independent ? screenDefinition : result, stateName, scenario, diagnostics, shared, templateDefinition);
  const scenarioOwner = !independent && scenario && templateDefinition?.previewScenarios.includes(scenario)
    ? templateDefinition : screenDefinition;
  screen.result = scenarioOwner;
  screen.sourcePath = scenarioDocumentPath(scenarioOwner);
  if (scenario) diagnostics.push(...validatePreviewScenarioCases(screenDefinition, scenario)
    .filter(diagnostic => diagnostic.severity === "error" && (scenario.partials || scenario.template || screenDefinition.states.find(state => state.name === stateName)?.requires))
    .map(diagnostic => ({ ...diagnostic, sourcePath: scenarioDocumentPath(screenDefinition) })));
  const composition: ResolvedScenarioComposition = {
    screen, diagnostics, partials: new Map(), partialsByPlacement: new Map()
  };

  const templateSelection = scenario?.template;
  if (templateDefinition) {
    const selection = selectedScenario(screenDefinition, templateDefinition, templateSelection, diagnostics);
    const templateState = independent ? selection?.state ?? primaryDisplayState(templateDefinition)?.name ?? stateName : stateName;
    composition.template = resolveDocument(templateDefinition, templateState, selection, diagnostics,
      [], undefined, { screen, selection: templateSelection });
  } else if (templateSelection) {
    report(diagnostics, screenDefinition, templateSelection.location,
      `Preview Scenario ${scenario.name} selects template scenario ${templateSelection.scenario} without a resolved template.`);
  }

  resolvePartialPlacements(result, composition, screenDefinition, scenario, partialPreviews, viewport, ancestors);
  return composition;
}

function resolvePartialPlacements(
  result: Spec,
  composition: ResolvedScenarioComposition,
  owner: Spec,
  scenario: Scenario | undefined,
  partialPreviews: ReadonlyMap<string, Spec> | undefined,
  viewport: string | undefined,
  ancestors: ReadonlySet<Spec>
): void {
  if (!partialPreviews && !scenario?.partials) return;
  const { screen, diagnostics, partials, partialsByPlacement } = composition;
  const layoutHosts = allResolvedLayoutGroups(result).filter(layout => layout.partial?.id);
  const activeViewport = resolveViewport(result, viewport);
  const slots = mapSlotContentsByName(result.slotContents);
  const hostsForViewport = (width: string | undefined) => [
    ...result.layoutGroups.filter(layout => layout.viewport === width),
    ...[...slots.keys()].flatMap(name => resolveSlotContent(slots, name, width ?? "")?.layoutGroups ?? [])
  ].filter(layout => layout.partial?.id);
  const activeHosts = hostsForViewport(activeViewport);
  const visiblePlacements = new Map<MarkVSpecPartialReference, string | undefined>();
  if (activeHosts.length) {
    const templatePreview = templatePreviewForComposition(composition);
    // Use the wireframe's actual traversal, including Slot fallback and parent visibility.
    const options: MarkVSpecRenderOptions = {
      viewport: activeViewport,
      state: screen.stateName,
      modelValues: modelValuesForState(templatePreview ? screen.result : result, scenario?.model ?? screen.stateName),
      viewValues: screen.viewValues,
      routeValues: scenarioRouteValues(screen.route),
      sampleOverrides: Object.fromEntries(screen.samples.map(sample => [sample.elementId, sample])),
      templatePreview,
      includeStyles: false,
      renderPartial(reference, parentState) {
        visiblePlacements.set(reference, parentState);
        return reference.id && partialPreviews?.has(reference.id) ? "" : undefined;
      }
    };
    renderMarkVSpecHtml(result, {
      ...options,
      renderDisplay: documentDisplayRenderer(result, displayEffectsForComposition(composition), options)
    });
  }

  for (const host of activeHosts) {
    if (!host.partial?.id || !visiblePlacements.has(host.partial)) continue;
    const partial = partialPreviews?.get(host.partial.id);
    if (!partial) continue;
    const parentState = visiblePlacements.get(host.partial);
    const mapped = parentState ? host.partial.states[parentState] : undefined;
    const partialState = resolveDisplayState(partial, mapped)?.name;
    const resolved = { ...resolveDocument(partial, partialState, undefined, []), placement: host };
    partialsByPlacement.set(host.partial, resolved);
    if (!partials.has(host.id)) partials.set(host.id, resolved);
  }
  if (!scenario?.partials) return;
  for (const [hostId, selector] of Object.entries(scenario.partials)) {
    const hosts = layoutHosts.filter(layout => layout.id === hostId);
    const prefix = `Preview Scenario ${scenario.name} selects`;
    if (!hosts.length) {
      report(diagnostics, owner, selector.location, `${prefix} missing partial placement ${hostId}.`);
      continue;
    }
    const active = activeHosts.filter(host => host.id === hostId);
    if (!active.length && layoutViewports(result).some(width => hostsForViewport(width).some(host => host.id === hostId))) {
      continue; // This placement belongs to a different viewport.
    }
    const visible = active.filter(candidate => candidate.partial && visiblePlacements.has(candidate.partial));
    const host = visible[0];
    const id = host?.partial?.id;
    if (!host?.partial || !id) {
      const width = activeViewport ? ` for viewport ${activeViewport}` : "";
      report(diagnostics, owner, selector.location,
        `${prefix} partial placement ${hostId} which is not visible in state ${screen.stateName ?? "(none)"}${width}.`);
      continue;
    }
    if (visible.length > 1 || hosts.some(candidate => candidate.partial?.id !== id)) {
      report(diagnostics, owner, selector.location, `${prefix} ambiguous partial placement ${hostId}.`);
      continue;
    }
    if (!partialPreviews) continue;
    const partial = partialPreviews.get(id);
    if (!partial) {
      report(diagnostics, owner, selector.location, `${prefix} unavailable partial ${id} at ${hostId}.`);
      continue;
    }
    const selection = selectedScenario(owner, partial, selector, diagnostics);
    if (!selection) continue;
    if (ancestors.has(partial)) {
      report(diagnostics, owner, selector.location, `${prefix} circular partial reference ${id} at ${hostId}.`);
      continue;
    }
    if (ancestors.size > PARTIAL_REFERENCE_MAX_DEPTH) {
      report(diagnostics, owner, selector.location, `${prefix} partial nesting beyond maximum depth ${PARTIAL_REFERENCE_MAX_DEPTH} at ${hostId}.`);
      continue;
    }
    const branch = resolveScenarioBranch(partial, selection.state, selection, partialPreviews, activeViewport,
      new Set([...ancestors, partial]));
    appendScenarioDiagnostics(diagnostics, branch.diagnostics);
    if (branch.diagnostics.some(diagnostic => diagnostic.severity === "error")) continue;
    const resolved = { ...branch.screen, placement: host };
    partialsByPlacement.set(host.partial, resolved);
    partials.set(hostId, resolved);
  }
}

export function scenarioCompositionDiagnostics(
  result: Spec,
  partialPreviews?: ReadonlyMap<string, Spec>
): MarkVSpecDiagnostic[] {
  const definition = originOf(result)?.screen ?? result;
  const diagnostics = originOf(result)?.template || (!definition.screen.template && !definition.screen.templateSrc)
    ? [] : sharedViewContractDiagnostics(definition);
  if (!definition.states.some(state => state.requires)
    && !definition.viewContexts.some(context => context.scope === "shared")
    && !originOf(result)?.template?.viewContexts.some(context => context.scope === "shared")
    && !originOf(result)?.template?.states.some(state => state.requires)
    && !definition.previewScenarios.some(scenario => scenario.template || scenario.partials)) return diagnostics;
  for (const state of definition.states) {
    if (!state.preInitial) diagnostics.push(...resolveScenarioComposition(result, state.name, undefined, partialPreviews).diagnostics);
  }
  if (!definition.states.length) {
    diagnostics.push(...resolveScenarioComposition(result, primaryDisplayState(result)?.name, undefined, partialPreviews).diagnostics);
  }
  for (const scenario of definition.previewScenarios) {
    if (!scenario.state) continue;
    const viewports = scenario.partials ? layoutViewports(result) : [];
    for (const viewport of viewports.length ? viewports : [undefined]) {
      appendScenarioDiagnostics(diagnostics, resolveScenarioComposition(result, scenario.state, scenario, partialPreviews, viewport).diagnostics);
    }
  }
  return diagnostics;
}

export function appendScenarioDiagnostics(target: MarkVSpecDiagnostic[], diagnostics: readonly MarkVSpecDiagnostic[], sourcePath?: string): void {
  for (const diagnostic of diagnostics) {
    if (!target.some(prior => (prior.sourcePath ?? sourcePath) === (diagnostic.sourcePath ?? sourcePath)
      && prior.line === diagnostic.line && prior.severity === diagnostic.severity
      && (prior.message === diagnostic.message || (diagnostic.code && prior.code === diagnostic.code)))) {
      target.push(diagnostic);
    }
  }
}

function resolveDocument(
  result: Spec,
  stateName: string | undefined,
  scenario: Scenario | undefined,
  diagnostics: MarkVSpecDiagnostic[],
  shared: MarkVSpecViewContextDefinition[] = [],
  sharedOwner?: Spec,
  inherited?: { screen: ResolvedPreviewDocument; selection?: Scenario["template"] }
): ResolvedPreviewDocument {
  const state = result.states.find(candidate => candidate.name === stateName);
  const selectedSample = scenario?.view && result.viewContextSamples.find(sample => sample.name === scenario.view);
  const defaultSample = result.viewContextSamples.find(sample => sample.name === "default");
  const viewValues: ViewValues = Object.create(null);
  const contexts = new Map([...result.viewContexts, ...shared].map(context => [context.name, context]));
  for (const name of Object.keys(state?.requires ?? {})) {
    if (!contexts.has(name)) report(diagnostics, result, state?.requireLocations?.[name]?.[0] ?? state?.location,
      `State ${stateName} requires references missing view context ${name}.`);
  }
  for (const context of result.viewContexts) {
    const inherited = shared.find(definition => definition.name === context.name);
    if (inherited && sharedOwner) report(diagnostics, result, context.location,
      `View Context ${context.name} redeclares a shared key from ${definitionLabel(sharedOwner, inherited.location)}.`);
  }
  for (const [name, definition] of contexts) {
    const isShared = definition.scope === "shared";
    const owner = isShared ? sharedOwner ?? result : result;
    const fixed = state?.requires && Object.hasOwn(state.requires, name) ? state.requires[name] : undefined;
    const explicit = selectedSample && Object.hasOwn(selectedSample.values, name) ? selectedSample.values[name] : undefined;
    const defaultValue = defaultSample && Object.hasOwn(defaultSample.values, name) ? defaultSample.values[name] : undefined;
    const fixedLocation = state?.requireLocations?.[name]?.[0] ?? state?.location;
    const explicitLocation = selectedSample ? selectedSample.valueLocations[name]?.[0] ?? selectedSample.location : undefined;
    const where = `in ${definitionLabel(owner, definition.location)}`;
    const display = scenario ? `Preview Scenario ${scenario.name}` : `State ${stateName ?? "(none)"}`;
    if (fixed !== undefined && explicit !== undefined && fixed !== explicit) {
      report(diagnostics, result, explicitLocation,
        `${display} explicitly sets ${name} to ${explicit}, but requires ${fixed} (state requirement at ${definitionLabel(result, fixedLocation)}, declaration ${where}).`,
        "previewScenario.viewConflictsWithRequires");
    }

    let raw = fixed ?? explicit ?? (isShared || !scenario?.view ? defaultValue : undefined);
    if (inherited && isShared) {
      const screenValue = inherited.screen.viewValues[name];
      for (const [value, at] of [[fixed, fixedLocation], [explicit, explicitLocation]] as const) {
        if (value === undefined || screenValue === undefined || value === String(screenValue)) continue;
        const message = `${display} requires shared ${name}=${value}, but the screen resolves ${name}=${screenValue} (template value at ${definitionLabel(result, at)}, declaration ${where}).`;
        if (inherited.selection) report(diagnostics, inherited.screen.result, inherited.selection.location, message);
        else report(diagnostics, result, at, message);
      }
      raw = screenValue === undefined ? undefined : String(screenValue);
    }
    if (!isShared) raw ??= definition.defaultValue ?? definition.values[0]?.value;

    if (raw === undefined) {
      if (isShared && !inherited) report(diagnostics, result, scenario?.location ?? state?.location ?? result.screen.location,
        `${display} leaves shared View Context ${name} unresolved (declaration ${where}).`);
      continue;
    }
    if (!definition.values.some(value => value.value === raw)) {
      // Definition and sample validation also report invalid candidates at their declaration.
      if (fixed !== undefined || explicit !== undefined || isShared) {
        const invalidLocation = fixed !== undefined ? fixedLocation : explicitLocation ?? defaultSample?.valueLocations[name]?.[0];
        report(diagnostics, result, invalidLocation ?? definition.location,
          `${display} resolves ${name} to unsupported value ${raw} (declaration ${where}).`);
      }
      continue;
    }
    const value = definition.type === "boolean" ? raw === "true" : raw;
    viewValues[name] = value;
    viewValues[`view.${name}`] = value;
    viewValues["${view." + name + "}"] = value;
  }

  const baselineRoute = stateName ? baselinePreviewScenarioRouteByState(result).get(stateName) : undefined;
  const baselineSamples = stateName ? baselinePreviewScenarioSamplesByState(result).get(stateName) : undefined;
  return {
    result, sourcePath: scenarioDocumentPath(result), stateName, scenario, viewValues,
    route: mergeScenarioRoute(mergeScenarioRoute(screenRouteSamplesFor(result), baselineRoute ?? []), scenario?.route ?? []),
    samples: mergeScenarioSamples(baselineSamples ?? [], scenario?.samples ?? [])
  };
}

function selectedScenario(
  owner: Spec,
  target: Spec,
  selector: Scenario["template"],
  diagnostics: MarkVSpecDiagnostic[]
): Scenario | undefined {
  if (!selector) return undefined;
  const matches = target.previewScenarios.filter(candidate => candidate.name === selector.scenario && candidate.state);
  const selection = matches.length === 1 ? matches[0] : undefined;
  if (!selection) {
    report(diagnostics, owner, selector.location,
      `Preview Scenario reference ${selector.scenario} is ${matches.length ? "ambiguous" : "missing"} in ${definitionLabel(target)}.`);
    return undefined;
  }
  if (!target.states.some(state => state.name === selection.state && !state.preInitial)) {
    report(diagnostics, owner, selector.location,
      `Preview Scenario reference ${selector.scenario} has no displayable state ${selection.state} in ${definitionLabel(target, selection.location)}.`);
  }
  const caseDiagnostics = validatePreviewScenarioCases(target, selection, true);
  diagnostics.push(...caseDiagnostics.map(diagnostic => ({ ...diagnostic, sourcePath: scenarioDocumentPath(target) })));
  return caseDiagnostics.some(diagnostic => diagnostic.code === "previewScenario.ambiguousCase") ? undefined : selection;
}

export function displayEffectsForComposition({ screen, template }: ResolvedScenarioComposition) {
  const effects = displayEffectsForScenarioCases(screen.result, screen.scenario?.cases ?? []);
  if (template?.scenario) {
    effects.push(...displayEffectsForScenarioCases(template.result, template.scenario.cases));
  }
  return effects;
}

export function templatePreviewForComposition(composition: ResolvedScenarioComposition): MarkVSpecRenderOptions["templatePreview"] {
  const template = composition.template;
  if (!template) return undefined;
  if (!usesIndependentTemplatePreview(composition.screen.result, template.result)) {
    return undefined;
  }
  return {
    state: template.stateName,
    stateNames: new Set(template.result.states.map(state => state.name)),
    viewValues: template.viewValues,
    modelValues: modelValuesForState(template.result, template.scenario?.model ?? template.stateName),
    routeValues: scenarioRouteValues(template.route),
    sampleOverrides: Object.fromEntries(template.samples.map(sample => [sample.elementId, sample])),
    ruleVisibility: ruleVisibility(template.result, template.stateName)
  };
}

export function usesIndependentTemplatePreview(screen: Spec, template: Spec): boolean {
  return template.layoutGroups.some(layout => layout.repeat)
    || template.viewContexts.some(context => context.scope === "shared")
    || [...screen.states, ...template.states].some(state => state.requires)
    || screen.previewScenarios.some(scenario => scenario.template || scenario.partials);
}

function report(diagnostics: MarkVSpecDiagnostic[], result: Spec, location: SourceLocation | undefined, message: string, code?: string): void {
  diagnostics.push({ severity: "error", sourcePath: scenarioDocumentPath(result), line: location?.line ?? 1, message, ...(code ? { code } : {}) });
}

function definitionLabel(result: Spec, location?: SourceLocation): string {
  const label = scenarioDocumentPath(result) ?? result.screen.id ?? result.screen.type ?? "document";
  return location ? `${label}:${location.line}` : label;
}
