import { actionEffectOwners } from "./action-process-read-model.js";
import { isInvalidFieldErrorElement, parseDisplayMessageReference, parseFieldErrorTarget } from "./display-effect.js";
import { sampleKey, type RepeatScalar } from "./repeat-domain.js";
import { elementPlacements, placementViewports } from "./repeated-placement.js";
import {
  baselinePreviewScenarioSamplesByState,
  displayEffectsForScenarioCases,
  mergeScenarioSamples
} from "./state-screen-scenario-model.js";
import type {
  MarkVSpecDiagnostic,
  MarkVSpecDisplayEffect,
  MarkVSpecLayoutGroup,
  MarkVSpecParseResult,
  MarkVSpecPreviewScenarioSample,
  MarkVSpecRenderOptions,
  MarkVSpecSampleRow
} from "./types.js";

type Spec = MarkVSpecParseResult;
type Effect = MarkVSpecDisplayEffect;
type Samples = Readonly<Record<string, MarkVSpecPreviewScenarioSample>>;

const matchKey = /^[\p{L}_][\p{L}\p{N}_-]*$/u;

interface DisplayMatchContract {
  key: string;
  elementId: string;
  validationId: string;
}

interface MatchedViolation {
  key: RepeatScalar;
  /** Preserve authored precision when presenting a numeric key. */
  source?: MarkVSpecSampleRow;
  matchedRows?: readonly MarkVSpecSampleRow[];
}

export interface DisplayMatch extends DisplayMatchContract {
  layout: MarkVSpecLayoutGroup;
  /** Missing samples are undefined; an explicit empty sample has zero rows. */
  displayRows?: readonly MarkVSpecSampleRow[];
  violationRows?: readonly MarkVSpecSampleRow[];
  /** Missing, malformed or incomplete violation samples cannot supply keys. */
  violations?: readonly MatchedViolation[];
  /** Display rows with missing or non-scalar keys cannot be compared. */
  unknownDisplayRows: readonly MarkVSpecSampleRow[];
}

function matchContract(effect: Effect): DisplayMatchContract | undefined {
  const key = effect.matchBy;
  const elementId = effect.target && parseFieldErrorTarget(effect.target);
  const message = effect.message && parseDisplayMessageReference(effect.message);
  if (!key || !matchKey.test(key) || !elementId || !message || message.sourceKind !== "validation"
    || effect.element || effect.partial || effect.content || effect.contentSource.length
    || (effect.propertyLocations["match by"]?.length ?? 0) > 1) return undefined;
  return { key, elementId, validationId: message.sourceId };
}

function resolveMatchBinding(result: Spec, effect: Effect, viewport: string) {
  const contract = matchContract(effect);
  if (!contract) return undefined;
  const validation = result.validations.find(candidate => candidate.id === contract.validationId);
  if (!validation) return undefined;
  const places = elementPlacements(result, contract.elementId, viewport);
  const layout = places.length === 1 ? places[0].repeat : undefined;
  const element = result.elements.find(candidate => candidate.id === contract.elementId);
  return layout && element && !isInvalidFieldErrorElement(element) ? { contract, layout, validation } : undefined;
}

export function resolveDisplayMatch(
  result: Spec,
  effect: Effect,
  viewport: string,
  displaySamples: Samples | undefined,
  validationSamples = displaySamples
): DisplayMatch | undefined {
  const binding = resolveMatchBinding(result, effect, viewport);
  return binding && matchRows(binding, displaySamples, validationSamples);
}

/** Select each sample set from its preview document in a composition. */
export function resolveDisplayMatchForPreview(
  result: Spec,
  effect: Effect,
  viewport: string,
  options: Pick<MarkVSpecRenderOptions, "sampleOverrides" | "templatePreview">
): DisplayMatch | undefined {
  const binding = resolveMatchBinding(result, effect, viewport);
  if (!binding) return undefined;
  const samplesFor = (role: string | undefined) => role === "template" && options.templatePreview
    ? options.templatePreview.sampleOverrides : options.sampleOverrides;
  return matchRows(binding, samplesFor(binding.layout.documentRole), samplesFor(binding.validation.documentRole));
}

function matchRows(
  { contract, layout }: { contract: DisplayMatchContract; layout: MarkVSpecLayoutGroup },
  displaySamples: Samples | undefined,
  validationSamples: Samples | undefined
): DisplayMatch {
  const { validationId, key } = contract;
  const displayRows = displaySamples?.[layout.id]?.rows?.rows;
  const violationRows = validationSamples?.[validationId]?.rows?.rows;
  function group(rows: readonly MarkVSpecSampleRow[] | undefined) {
    const groups = new Map<string | undefined, MarkVSpecSampleRow[]>();
    for (const row of rows ?? []) {
      const id = sampleKey(row, key);
      const items = groups.get(id) ?? [];
      items.push(row);
      groups.set(id, items);
    }
    return groups;
  }
  const displayed = group(displayRows);
  const supplied = group(violationRows);

  return {
    ...contract, layout, displayRows, violationRows,
    unknownDisplayRows: displayed.get(undefined) ?? [],
    violations: violationRows && !supplied.has(undefined)
      ? [...supplied].map(([id, [source]]) => ({
        key: source.values![key] as RepeatScalar, source,
        matchedRows: displayRows && (displayed.get(id) ?? [])
      })) : undefined
  };
}

function matchEffects(definition: Spec) {
  return definition.actions.flatMap(action => actionEffectOwners(action).flatMap(owner => owner.display?.matchBy !== undefined ? [owner.display] : []));
}

/** A field receiving an error need not be the field the validation checks. */
export function matchedFieldValidations(result: Spec, viewport: string) {
  const fields = new Map<string, Set<Spec["validations"][number]>>();
  for (const effect of matchEffects(result)) {
    const binding = resolveMatchBinding(result, effect, viewport);
    if (!binding) continue;
    const { contract, validation } = binding;
    if (validation.properties.target !== contract.elementId) continue;
    const checks = fields.get(contract.elementId) ?? new Set();
    checks.add(validation);
    fields.set(contract.elementId, checks);
  }
  return fields;
}

function matchByLine(effect: Effect): number {
  return effect.propertyLocations["match by"]?.[0]?.line ?? effect.location.line;
}

export function displayMatchPlacementDiagnostics(definition: Spec, composed: Spec, sourcePath?: string): MarkVSpecDiagnostic[] {
  const diagnostics: MarkVSpecDiagnostic[] = [];
  const viewports = placementViewports(composed);
  for (const effect of matchEffects(definition)) {
    const contract = matchContract(effect);
    if (!contract || !definition.elements.some(element => element.id === contract.elementId)) continue;
    for (const viewport of viewports.length ? viewports : [""]) {
      const places = elementPlacements(composed, contract.elementId, viewport);
      if (places.length === 1 && places[0].repeat) continue;
      const reason = places.length > 1 ? "has ambiguous placements" : "has no placement inside a repeated Layout";
      diagnostics.push({
        severity: "error",
        code: "display.matchByPlacement",
        line: matchByLine(effect),
        message: `display.match by: ${effect.target} ${reason}${viewport ? " in viewport " + viewport : ""}.`,
        ...(sourcePath ? { sourcePath } : {})
      });
    }
  }
  return diagnostics;
}

function addMatchKey(contracts: Map<string, Set<string>>, { validationId, key }: DisplayMatchContract): void {
  const keys = contracts.get(validationId) ?? new Set<string>();
  keys.add(key);
  contracts.set(validationId, keys);
}

export function validateDisplayMatchSamples(definition: Spec): MarkVSpecDiagnostic[] {
  const diagnostics: MarkVSpecDiagnostic[] = [];
  const validations = new Set(definition.validations.map(validation => validation.id));
  const contractsByValidation = new Map<string, Set<string>>();
  for (const effect of matchEffects(definition)) {
    const line = matchByLine(effect);
    const report = (message: string, at = line) => diagnostics.push({
      severity: "error", code: "display.matchByContract", line: at, message: "display.match by: " + message
    });
    const contract = matchContract(effect);
    if (!contract) {
      const duplicate = effect.propertyLocations["match by"]?.[1];
      report(duplicate ? "Use match by once per display."
        : "Use a single row key, an E-*.error target, and a V-*.messages reference.", duplicate?.line);
      continue;
    }
    if (!validations.has(contract.validationId)) {
      report(`display.message references missing Validation ${contract.validationId}.`,
        effect.propertyLocations.message?.[0]?.line);
      continue;
    }
    const element = definition.elements.find(candidate => candidate.id === contract.elementId);
    if (isInvalidFieldErrorElement(element)) {
      report(`${contract.elementId} must be an input element.`);
    }
    addMatchKey(contractsByValidation, contract);
  }
  const baseline = baselinePreviewScenarioSamplesByState(definition);
  const missingKeys = new Set<string>();
  function validateKeys(sample: MarkVSpecPreviewScenarioSample, keys: ReadonlySet<string>) {
    for (const row of sample.rows?.rows ?? []) {
      for (const key of keys) {
        if (sampleKey(row, key) !== undefined) continue;
        const line = row.fieldLocations[key]?.[0]?.line ?? row.location.line;
        const identifier = `${line}:${sample.elementId}:${key}`;
        if (missingKeys.has(identifier)) continue;
        missingKeys.add(identifier);
        diagnostics.push({
          severity: "error", code: "previewScenario.violationKeyMissing", line,
          message: `Preview Scenario violation row for ${sample.elementId} needs a scalar ${key} key from match by.`
        });
      }
    }
  }

  for (const scenario of definition.previewScenarios) {
    const keysBySelection = new Map<string, Set<string>>();
    for (const effect of displayEffectsForScenarioCases(definition, scenario.cases)) {
      const contract = matchContract(effect);
      if (contract) addMatchKey(keysBySelection, contract);
    }
    const sampleIds = new Set<string>();
    for (const sample of scenario.samples.filter(candidate => candidate.elementId.startsWith("V-"))) {
      const id = sample.elementId;
      const supportedKeys = contractsByValidation.get(id);
      const problem = sampleIds.has(id) ? "declares violation rows more than once for"
        : !validations.has(id) ? "references missing Validation"
          : !supportedKeys ? "defines violation rows without a match by display for" : undefined;
      sampleIds.add(id);
      if (problem) {
        diagnostics.push({
          severity: "error", code: "previewScenario.invalidViolationSample", line: sample.location.line,
          message: `Preview Scenario ${scenario.name} ${problem} ${id}.`
        });
      }
      if (supportedKeys?.size === 1) validateKeys(sample, supportedKeys);
    }
    const inherited = scenario.state ? baseline.get(scenario.state) : undefined;
    for (const sample of mergeScenarioSamples(inherited ?? [], scenario.samples)) {
      const keys = keysBySelection.get(sample.elementId);
      if (keys) validateKeys(sample, keys);
    }
  }
  return diagnostics;
}
