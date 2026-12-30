import {
  displayEffectsForScenarioCases,
  modelValuesForState,
  resolveScenarioComposition,
  scenarioRouteValues
} from "@markvspec/core/browser";
import type { MarkVSpecParseResult, MarkVSpecRenderOptions, ResolvedPreviewDocument } from "@markvspec/core/browser";

export function partialScenarioPreview(
  partial: MarkVSpecParseResult,
  state: string | undefined,
  selection: ResolvedPreviewDocument | undefined,
  partials: ReadonlyMap<string, MarkVSpecParseResult>,
  viewport: string | undefined
) {
  const placement = selection?.result === partial ? selection : undefined;
  const scenario = placement?.scenario;
  const composition = resolveScenarioComposition(partial, placement?.stateName ?? state, scenario, partials, viewport);
  const chosen = placement ?? composition.screen;
  const options: MarkVSpecRenderOptions = {
    includeConditionalContent: false,
    state: chosen.stateName,
    modelValues: modelValuesForState(partial, scenario?.model ?? chosen.stateName),
    viewValues: chosen.viewValues,
    routeValues: scenarioRouteValues(chosen.route),
    sampleOverrides: Object.fromEntries(chosen.samples.map((sample) => [sample.elementId, sample]))
  };
  return {
    composition,
    options,
    effects: scenario ? displayEffectsForScenarioCases(partial, scenario.cases) : [],
    valid: composition.diagnostics.every((diagnostic) => diagnostic.severity !== "error")
  };
}
