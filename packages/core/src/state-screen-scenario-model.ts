import {
  displayMessageExplanationKind,
  displayMessageMarker,
  displayMessageTextSummary,
  parseDisplayMessageReference
} from "./display-effect.js";
import { resolveLayoutGroupsForViewport } from "./layout-resolution.js";
import type {
  RenderedIds,
  StateScreenDisplayExplanation
} from "./state-views-read-model.js";
import { displayEffectsForComposition, resolveScenarioComposition, templatePreviewForComposition } from "./scenario-composition.js";
import type { MarkVSpecParseResult, MarkVSpecRenderOptions } from "./types.js";

type ParsedElement = MarkVSpecParseResult["elements"][number];
type ParsedLayout = MarkVSpecParseResult["layoutGroups"][number];
type ParsedDisplayEffect = NonNullable<MarkVSpecParseResult["actions"][number]["processSteps"][number]["outcomes"][number]["display"]>;
type ParsedPreviewScenario = MarkVSpecParseResult["previewScenarios"][number];

export interface StateScreenScenarioRendering {
  ids: RenderedIds;
  scenarioComposition: ReturnType<typeof resolveScenarioComposition>;
  templatePreview: MarkVSpecRenderOptions["templatePreview"];
  actionIds: Set<string>;
  modelValues: Record<string, boolean>;
  viewValues: Record<string, boolean | number | string>;
  scenarioRoute: ParsedPreviewScenario["route"];
  scenarioSamples: ParsedPreviewScenario["samples"];
  scenarioExplicitRoute: ParsedPreviewScenario["route"];
  scenarioExplicitSamples: ParsedPreviewScenario["samples"];
  displayEffects: ParsedDisplayEffect[];
  displayExplanations: StateScreenDisplayExplanation[];
}

export interface StateScreenScenarioContext {
  readonly baselineScenarioSamplesByState: Map<string, ParsedPreviewScenario["samples"]>;
  readonly baselineScenarioRouteByState: Map<string, ParsedPreviewScenario["route"]>;
  render(stateName: string, scenario?: ParsedPreviewScenario): StateScreenScenarioRendering;
  proseForState(stateName: string): Pick<ParsedPreviewScenario, "notes" | "overview"> | undefined;
}

export interface StateScreenScenarioSupport {
  modelValuesForState(result: MarkVSpecParseResult, stateName: string | undefined): Record<string, boolean>;
  stateScreenRenderedIdsFromReadModel(
    result: MarkVSpecParseResult,
    viewport: string | undefined,
    stateName: string,
    modelValues: Record<string, boolean>,
    viewValues: Record<string, boolean | number | string>,
    routeValues: Record<string, string>,
    templatePreview?: MarkVSpecRenderOptions["templatePreview"]
  ): RenderedIds;
  relevantActionIdsForState(result: MarkVSpecParseResult, stateName: string, elementIds: Set<string>): Set<string>;
  scenarioRouteValues(routeSamples: readonly ParsedPreviewScenario["route"][number][] | undefined): Record<string, string> | undefined;
}

export function createStateScreenScenarioContext(options: {
  result: MarkVSpecParseResult;
  wireframeResult: MarkVSpecParseResult;
  viewport: string | undefined;
  compositionResult: MarkVSpecParseResult;
  partialPreviews?: ReadonlyMap<string, MarkVSpecParseResult>;
  support: StateScreenScenarioSupport;
}): StateScreenScenarioContext {
  const { result, wireframeResult, viewport, compositionResult, partialPreviews, support } = options;
  const baselineScenarioSamplesByState = baselinePreviewScenarioSamplesByState(result);
  const baselineScenarioRouteByState = baselinePreviewScenarioRouteByState(result);
  const baselineScenarioProseByState = baselinePreviewScenarioProseByState(result);

  const render = (stateName: string, scenario?: ParsedPreviewScenario): StateScreenScenarioRendering => {
    const scenarioComposition = resolveScenarioComposition(compositionResult, stateName, scenario, partialPreviews, viewport);
    const templatePreview = templatePreviewForComposition(scenarioComposition);
    const { viewValues, samples, route } = scenarioComposition.screen;
    const modelValues = support.modelValuesForState(templatePreview ? scenarioComposition.screen.result : wireframeResult, scenario?.model ?? stateName);
    const ids = support.stateScreenRenderedIdsFromReadModel(
      wireframeResult,
      viewport,
      stateName,
      modelValues,
      viewValues,
      support.scenarioRouteValues(route) ?? {},
      templatePreview
    );
    const cases = scenario?.cases ?? [];
    const displayEffects = displayEffectsForComposition(scenarioComposition);
    const displayExplanations = displayExplanationsForScenarioCases(scenarioComposition.screen.result, cases);
    const frame = scenarioComposition.template;
    if (frame?.scenario) {
      displayExplanations.push(...displayExplanationsForScenarioCases(frame.result, frame.scenario.cases));
    }
    addDisplayEffectTargetsToRenderedIds(ids, displayEffects, wireframeResult, viewport);
    return {
      ids,
      scenarioComposition,
      templatePreview,
      actionIds: support.relevantActionIdsForState(wireframeResult, stateName, ids.elementIds),
      modelValues,
      viewValues,
      scenarioRoute: route,
      scenarioSamples: samples,
      scenarioExplicitRoute: scenario?.route ?? baselineScenarioRouteByState.get(stateName) ?? [],
      scenarioExplicitSamples: scenario?.samples ?? baselineScenarioSamplesByState.get(stateName) ?? [],
      displayEffects,
      displayExplanations
    };
  };

  return {
    baselineScenarioSamplesByState,
    baselineScenarioRouteByState,
    render,
    proseForState: (stateName) => baselineScenarioProseByState.get(stateName)
  };
}

export function orderedStatePreviewDisplays(
  result: MarkVSpecParseResult,
  orderedStates: MarkVSpecParseResult["states"]
): Array<{ state: MarkVSpecParseResult["states"][number]; scenario?: ParsedPreviewScenario }> {
  const displays: Array<{ state: MarkVSpecParseResult["states"][number]; scenario?: ParsedPreviewScenario }> =
    orderedStates.map((state) => ({ state }));
  const stateNames = new Set(result.states.map((state) => state.name));
  const stateByName = new Map(result.states.map((state) => [state.name, state]));
  const scenarios = result.previewScenarios.filter((scenario): scenario is ParsedPreviewScenario & { state: string } =>
    Boolean(scenario.state && stateNames.has(scenario.state))
  );
  const scenarioByName = new Map(scenarios.map((scenario) => [scenario.name, scenario]));
  const placed = new Set<string>();
  const placing = new Set<string>();

  const insertAfterBaseState = (scenario: ParsedPreviewScenario & { state: string }) => {
    const baseIndex = lastIndexWhere(displays, (display) => display.state.name === scenario.state);
    const insertIndex = baseIndex >= 0 ? baseIndex + 1 : displays.length;
    const state = stateByName.get(scenario.state);
    if (!state) {
      return;
    }
    displays.splice(insertIndex, 0, {
      state,
      scenario
    });
    placed.add(scenario.name);
  };

  const placeScenario = (scenario: ParsedPreviewScenario & { state: string }) => {
    if (placed.has(scenario.name)) {
      return;
    }
    if (placing.has(scenario.name)) {
      return;
    }
    placing.add(scenario.name);

    if (scenario.before) {
      const targetScenario = scenarioByName.get(scenario.before);
      if (targetScenario) {
        placeScenario(targetScenario);
      }
      const targetIndex = displays.findIndex((display) =>
        display.state.name === scenario.before || display.scenario?.name === scenario.before
      );
      if (targetIndex >= 0) {
        const state = stateByName.get(scenario.state);
        if (!state) {
          placing.delete(scenario.name);
          return;
        }
        displays.splice(targetIndex, 0, {
          state,
          scenario
        });
        placed.add(scenario.name);
        placing.delete(scenario.name);
        return;
      }
    }

    insertAfterBaseState(scenario);
    placing.delete(scenario.name);
  };

  for (const scenario of scenarios) {
    placeScenario(scenario);
  }

  return displays;
}

/** Embedded states use the same baseline as standalone views, never a named variant. */
export function baselineSampleOverridesForState(result: MarkVSpecParseResult, state: string | undefined) {
  const samples = state && result.previewScenarios.length
    ? baselinePreviewScenarioSamplesByState(result).get(state)
    : undefined;
  return samples?.length ? Object.fromEntries(samples.map((sample) => [sample.elementId, sample])) : undefined;
}

export function baselinePreviewScenarioSamplesByState(result: MarkVSpecParseResult): Map<string, ParsedPreviewScenario["samples"]> {
  const stateNames = new Set(result.states.map((state) => state.name));
  const samplesByState = new Map<string, ParsedPreviewScenario["samples"]>();
  for (const scenario of result.previewScenarios) {
    if (!scenario.state && stateNames.has(scenario.name)) {
      samplesByState.set(scenario.name, mergeScenarioSamples(samplesByState.get(scenario.name) ?? [], scenario.samples));
    }
  }
  return samplesByState;
}

export function baselinePreviewScenarioRouteByState(result: MarkVSpecParseResult): Map<string, ParsedPreviewScenario["route"]> {
  const stateNames = new Set(result.states.map((state) => state.name));
  const routeByState = new Map<string, ParsedPreviewScenario["route"]>();
  for (const scenario of result.previewScenarios) {
    if (!scenario.state && stateNames.has(scenario.name)) {
      routeByState.set(scenario.name, mergeScenarioRoute(routeByState.get(scenario.name) ?? [], scenario.route));
    }
  }
  return routeByState;
}

function baselinePreviewScenarioProseByState(result: MarkVSpecParseResult): Map<string, Pick<ParsedPreviewScenario, "notes" | "overview">> {
  const stateNames = new Set(result.states.map((state) => state.name));
  const proseByState = new Map<string, Pick<ParsedPreviewScenario, "notes" | "overview">>();
  for (const scenario of result.previewScenarios) {
    if (!scenario.state && stateNames.has(scenario.name)) {
      const existing = proseByState.get(scenario.name);
      proseByState.set(scenario.name, {
        overview: [...(existing?.overview ?? []), ...(scenario.overview ?? [])],
        notes: [...(existing?.notes ?? []), ...(scenario.notes ?? [])]
      });
    }
  }
  return proseByState;
}

export function mergeScenarioRoute(
  baseline: ParsedPreviewScenario["route"],
  override: ParsedPreviewScenario["route"]
): ParsedPreviewScenario["route"] {
  const byKey = new Map<string, ParsedPreviewScenario["route"][number]>();
  for (const sample of baseline) {
    byKey.set(sample.key, normalizeScenarioRouteSample(sample));
  }
  for (const sample of override) {
    byKey.set(sample.key, normalizeScenarioRouteSample(sample));
  }
  return [...byKey.values()];
}

function normalizeScenarioRouteSample(sample: ParsedPreviewScenario["route"][number]): ParsedPreviewScenario["route"][number] {
  if (sample.key !== "hash") {
    return sample;
  }
  return {
    ...sample,
    value: normalizeRouteHashValue(sample.value) ?? ""
  };
}

export function screenRouteSamplesFor(result: MarkVSpecParseResult): ParsedPreviewScenario["route"] {
  const hash = routeHashFromScreenRoute(result.screen.route);
  return hash === undefined ? [] : [{
    key: "hash",
    value: hash,
    location: result.screen.location ?? { line: 1 }
  }];
}

function routeHashFromScreenRoute(route: string | undefined): string | undefined {
  if (!route) {
    return undefined;
  }
  const hashIndex = route.indexOf("#");
  if (hashIndex === -1) {
    return undefined;
  }
  return normalizeRouteHashValue(route.slice(hashIndex + 1));
}

export function normalizeRouteHashValue(value: string): string | undefined {
  const normalized = value.trim().replace(/^#/u, "");
  return normalized.length > 0 ? normalized : undefined;
}

export function mergeScenarioSamples(
  baseline: ParsedPreviewScenario["samples"],
  override: ParsedPreviewScenario["samples"]
): ParsedPreviewScenario["samples"] {
  const byElementId = new Map<string, ParsedPreviewScenario["samples"][number]>();
  for (const sample of baseline) {
    byElementId.set(sample.elementId, sample);
  }
  for (const sample of override) {
    byElementId.set(sample.elementId, sample);
  }
  return [...byElementId.values()];
}

function lastIndexWhere<T>(items: T[], predicate: (item: T) => boolean): number {
  for (let index = items.length - 1; index >= 0; index -= 1) {
    if (predicate(items[index])) {
      return index;
    }
  }
  return -1;
}

export function scenarioCaseCandidates(result: MarkVSpecParseResult, ref: ParsedPreviewScenario["cases"][number]) {
  return result.actions.filter(action => action.id === ref.actionId)
    .flatMap(action => action.processSteps.filter(step => step.marker === ref.processMarker)
      .flatMap(step => step.outcomes.filter(outcome => outcome.result === ref.caseName)
        .map(outcome => ({ action, step, outcome }))));
}

function resolveScenarioCase(result: MarkVSpecParseResult, ref: ParsedPreviewScenario["cases"][number]) {
  const matches = scenarioCaseCandidates(result, ref);
  return matches.length === 1 ? matches[0] : undefined;
}

export function displayEffectsForScenarioCases(
  result: MarkVSpecParseResult,
  cases: ParsedPreviewScenario["cases"]
): ParsedDisplayEffect[] {
  return cases.flatMap(ref => {
    const display = resolveScenarioCase(result, ref)?.outcome.display;
    return display ? [display] : [];
  });
}

export function scenarioSourceStateId(
  result: MarkVSpecParseResult,
  scenario: ParsedPreviewScenario,
  displayStateId: string
): string | undefined {
  if (!scenario.cases.length) return scenario.state ?? displayStateId;
  // The displayed state is not evidence of the origin. Every selected
  // branch must identify the same concrete source, independently of order.
  const candidates = new Set<string>();
  for (const ref of scenario.cases) {
    const match = resolveScenarioCase(result, ref);
    if (!match) return undefined;
    const sources = match.outcome.from ? [match.outcome.from] : match.action.fromStates;
    if (!sources?.length) return undefined;
    for (const source of sources) {
      if (source === "*" || !result.states.some(state => state.name === source)) return undefined;
      candidates.add(source);
    }
  }
  return candidates.size === 1 ? [...candidates][0] : undefined;
}

function displayExplanationsForScenarioCases(
  result: MarkVSpecParseResult,
  cases: ParsedPreviewScenario["cases"]
): StateScreenDisplayExplanation[] {
  const explanations = new Map<string, StateScreenDisplayExplanation>();
  const validationsById = new Map(result.validations.map((validation) => [validation.id, validation]));
  const rulesById = new Map(result.rules.map((rule) => [rule.id, rule]));
  const elementsById = new Map(result.elements.map((element) => [element.id, element]));
  const layoutsById = new Map(result.layoutGroups.map((layout) => [layout.id, layout]));

  for (const caseRef of cases) {
    const match = resolveScenarioCase(result, caseRef);
    if (!match) continue;
    const { action, step, outcome } = match;
    const display = outcome.display;
    if (!display || (!display.message && !display.element && !display.partial)) {
      continue;
    }

    const targetRef = display.target ?? "(overlay)";
    const triggeredBy = `${action.id}.${step.marker ?? step.name}.${caseRef.caseName}`;
    const messageReference = display.message ? parseDisplayMessageReference(display.message) : undefined;
    const sourceId = messageReference?.sourceId ?? display.element ?? display.partial ?? "";
    if (!sourceId) {
      continue;
    }

    const validation = messageReference?.sourceKind === "validation" ? validationsById.get(sourceId) : undefined;
    const rule = messageReference?.sourceKind === "business-rule" ? rulesById.get(sourceId) : undefined;
    const element = sourceId.startsWith("E-") ? elementsById.get(sourceId) : undefined;
    const layout = sourceId.startsWith("L-") ? layoutsById.get(sourceId) : undefined;
    const markerId = messageReference ? displayMessageMarker(messageReference, validation, rule) : sourceId;
    const contentKind = display.message ? "message" : display.partial ? "partial" : "element";
    const key = `${sourceId}:${contentKind}`;
    const existing = explanations.get(key);
    const textSummary = display.message
      ? messageReference ? displayMessageTextSummary(messageReference, validation, rule) : []
      : [];
    const nextTargetRefs = appendUnique(existing?.targetRefs ?? [], targetRef);
    const nextTriggeredBy = appendUnique(existing?.triggeredBy ?? [], triggeredBy);
    explanations.set(key, {
      markerId,
      markerSource: messageReference?.sourceKind === "validation" ? "validation" : messageReference?.sourceKind === "business-rule" ? "business-rule" : sourceId.startsWith("PRT-") ? "partial" : "element",
      sourceId,
      sourceName: validation?.name ?? rule?.name ?? elementDisplayName(element) ?? layoutDisplayName(layout) ?? sourceId,
      targetRefs: nextTargetRefs,
      contentKind,
      messageRef: display.message,
      elementRef: display.element,
      partialRef: display.partial,
      textSummary: existing?.textSummary.length ? existing.textSummary : textSummary,
      triggeredBy: nextTriggeredBy,
      kind: displayMessageExplanationKind(messageReference, display.target, validation, rule)
    });
  }

  return [...explanations.values()];
}

function elementDisplayName(element: ParsedElement | undefined): string | undefined {
  const label = element?.properties["label"];
  return typeof label === "string" && label
    ? label
    : element?.id;
}

function layoutDisplayName(layout: ParsedLayout | undefined): string | undefined {
  return layout?.name || layout?.id;
}

function appendUnique(values: string[], value: string): string[] {
  return values.includes(value) ? values : [...values, value];
}

function addDisplayEffectTargetsToRenderedIds(
  ids: RenderedIds,
  displayEffects: ParsedDisplayEffect[],
  result: MarkVSpecParseResult,
  viewport: string | undefined
): void {
  const layoutById = new Map(resolveLayoutGroupsForViewport(result, { viewport }).map((group) => [group.id, group]));
  const elementById = new Map(result.elements.map((element) => [element.id, element]));
  for (const display of displayEffects) {
    if (!display.element) {
      continue;
    }

    if (display.element.startsWith("L-")) {
      addLayoutAndChildrenToRenderedIds(ids, display.element, layoutById, new Set());
    } else if (display.element.startsWith("E-")) {
      ids.elementIds.add(display.element);
      addDialogActionButtonsToRenderedIds(ids, elementById.get(display.element));
    }
  }
}

function addDialogActionButtonsToRenderedIds(ids: RenderedIds, element: ParsedElement | undefined): void {
  if (element?.type !== "Dialog") {
    return;
  }

  for (const buttonId of parseDelimitedIds(String(element.properties["actions"] ?? ""))) {
    ids.elementIds.add(buttonId);
  }
}

function parseDelimitedIds(value: string): string[] {
  return value
    .split(",")
    .map((part) => part.trim())
    .filter(Boolean);
}

function addLayoutAndChildrenToRenderedIds(
  ids: RenderedIds,
  layoutId: string,
  layoutById: Map<string, ParsedLayout>,
  visited: Set<string>
): void {
  if (visited.has(layoutId)) {
    return;
  }
  visited.add(layoutId);
  const layout = layoutById.get(layoutId);
  ids.layoutIds.add(layoutId);
  if (!layout) {
    return;
  }

  for (const item of layout.items) {
    if (item.type === "contains") {
      if (layoutById.has(item.targetId)) {
        addLayoutAndChildrenToRenderedIds(ids, item.targetId, layoutById, visited);
      } else if (item.targetId.startsWith("E-")) {
        ids.elementIds.add(item.targetId);
      }
    } else if (item.type === "field") {
      ids.elementIds.add(item.elementId);
    }
  }
}
