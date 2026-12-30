import { createMarkVSpecDiagnostic } from "./diagnostic-messages.js";
import { controlledPanelReferences } from "./element-domain.js";
import {
  containedLayoutIdsFor,
  mapSlotContentsByName,
  normallyContainedLayoutIdsFor,
  resolveSlotContent,
  slotDefaultId
} from "./renderer-slot-orchestration.js";
import { propertyString } from "./property-accessor.js";
import { isRepeatRowCondition, repeatRowKey, resolveRepeatChoice } from "./repeat-domain.js";
import type { MarkVSpecDiagnostic, MarkVSpecElement, MarkVSpecLayoutGroup, MarkVSpecParseResult, MarkVSpecSampleRow } from "./types.js";

export function validateRepeatLayoutsAndChoices(result: MarkVSpecParseResult, diagnostics: MarkVSpecDiagnostic[]): void {
  const choices = result.elements.filter(element => element.type === "ChoiceGroup");
  for (const element of choices) {
    validateChoiceDefinition(element, diagnostics);
  }

  const scopedLayouts = [...new Set(result.layoutGroups.map(group => group.viewport))].map(viewport => ({
    layouts: result.layoutGroups.filter(group => group.viewport === viewport),
    inSlot: false
  }));
  scopedLayouts.push(...result.slotContents.map(slot => ({ layouts: slot.layoutGroups, inSlot: true })));

  const elementsById = new Map(result.elements.map(element => [element.id, element]));
  const choicesById = new Map(choices.map(element => [element.id, element]));
  const choicesByLayout = new Map<string, Set<string>>();
  const nestedLayouts = new Set<MarkVSpecLayoutGroup>();
  const slotContentsByName = mapSlotContentsByName(result.slotContents);
  for (const { layouts, inSlot } of scopedLayouts) {
    const layoutsById = new Map(layouts.map(group => [group.id, group]));
    const normallyContained = inSlot
      ? containedLayoutIdsFor(layouts, layoutsById)
      : normallyContainedLayoutIdsFor(layouts, layoutsById, result);
    for (const group of layouts) {
      if (!group.repeat) continue;
      if (!group.repeat.src) {
        diagnostics.push(createMarkVSpecDiagnostic("error", "repeat.missingSource", { layoutId: group.id },
          group.repeat.propertyLocations.src?.[0]?.line ?? group.repeat.location.line));
      }
      const visited = new Set<MarkVSpecLayoutGroup>();
      // Explicit Slot content starts a new row context. Its fallback inherits this one.
      const defaultTarget = (name: string) => resolveSlotContent(slotContentsByName, name, group.viewport)?.layoutGroups.length
        ? "" : slotDefaultId(result, name);
      const visit = (layout: MarkVSpecLayoutGroup) => visitRepeatedLayout(layout, group, layoutsById, visited, defaultTarget, (child) => {
        if (!nestedLayouts.has(child)) {
          nestedLayouts.add(child);
          diagnostics.push(createMarkVSpecDiagnostic("error", "repeat.nestedLayout", { layoutId: child.id, parentId: group.id }, child.repeat?.location.line));
        }
      }, (elementId) => {
        const element = elementsById.get(elementId);
        if (!element) return;
        if (choicesById.has(elementId)) {
          const placedChoices = choicesByLayout.get(group.id) ?? new Set();
          placedChoices.add(elementId);
          choicesByLayout.set(group.id, placedChoices);
        }
        // A panel with a normal placement only renders at that placement.
        for (const { panelId } of controlledPanelReferences(element)) {
          const panel = panelId && !normallyContained.has(panelId) ? layoutsById.get(panelId) : undefined;
          if (panel) visit(panel);
        }
      });
      visit(group);
    }
  }

  for (const scenario of result.previewScenarios) {
    for (const sample of scenario.samples) {
      for (const id of choicesByLayout.get(sample.elementId) ?? []) {
        const element = choicesById.get(id);
        if (!element) continue;
        for (const row of sample.rows?.rows ?? []) {
          validateChoiceSample(element, sample.elementId, row, diagnostics);
        }
      }
    }
  }
}

function visitRepeatedLayout(
  group: MarkVSpecLayoutGroup,
  root: MarkVSpecLayoutGroup,
  layoutsById: ReadonlyMap<string, MarkVSpecLayoutGroup>,
  seen: Set<MarkVSpecLayoutGroup>,
  defaultTarget: (name: string) => string,
  nested: (group: MarkVSpecLayoutGroup) => void,
  element: (id: string) => void
): void {
  if (seen.has(group)) return;
  seen.add(group);
  if (group !== root && group.repeat) {
    nested(group);
    return;
  }
  for (const item of group.items) {
    if (item.type === "field") {
      element(item.elementId);
      continue;
    }
    const id = item.type === "contains" ? item.targetId : item.type === "slot" ? defaultTarget(item.name) : "";
    if (!id) continue;
    const child = layoutsById.get(id);
    if (child) {
      visitRepeatedLayout(child, root, layoutsById, seen, defaultTarget, nested, element);
    } else {
      element(id);
    }
  }
}

function validateChoiceDefinition(element: MarkVSpecElement, diagnostics: MarkVSpecDiagnostic[]): void {
  const multipleWhen = propertyString(element, "multiple when");
  const declarations = element.propertyLocations["multiple when"];
  if (!isRepeatRowCondition(multipleWhen) || (declarations?.length ?? 0) > 1) {
    diagnostics.push(createMarkVSpecDiagnostic("error", "choiceGroup.missingMode", { elementId: element.id },
      declarations?.[1]?.line ?? declarations?.[0]?.line ?? element.location.line));
  }
  const mapping = element.choiceOptions;
  const invalidOption = (property: string, line?: number) => diagnostics.push(createMarkVSpecDiagnostic(
    "error", "choiceGroup.invalidOptions", { elementId: element.id, property }, line ?? mapping?.location.line ?? element.location.line
  ));
  if (!mapping) {
    invalidOption("options", element.propertyLocations.options?.[0]?.line);
    return;
  }
  if (!repeatRowKey(mapping.src)) {
    invalidOption("src", mapping.propertyLocations.src?.[0]?.line);
  }
  for (const key of ["label", "value", "selected"] as const) {
    const field = mapping[key];
    if ((field === undefined && key !== "selected") || (field !== undefined && /[.{}$\s]/u.test(field))) {
      invalidOption(key, mapping.propertyLocations[key]?.[0]?.line);
    }
  }
}

function validateChoiceSample(
  element: MarkVSpecElement,
  layoutId: string,
  row: MarkVSpecSampleRow,
  diagnostics: MarkVSpecDiagnostic[]
): void {
  const { multiple, options } = resolveRepeatChoice(element, row);
  const ids = new Set<string | number | boolean>();
  const params = { elementId: element.id, layoutId };
  let selected = false;
  for (const option of options ?? []) {
    if (option.id !== undefined) {
      if (ids.has(option.id)) {
        diagnostics.push(createMarkVSpecDiagnostic("error", "choiceGroup.duplicateOptionId",
          { ...params, candidateId: JSON.stringify(option.id) }, option.idLocation?.line ?? option.location.line));
      }
      ids.add(option.id);
    }
    if (multiple === false && option.selected === true) {
      if (selected) {
        diagnostics.push(createMarkVSpecDiagnostic("error", "choiceGroup.multipleSelected",
          params, option.selectedLocation?.line ?? option.location.line));
      }
      selected = true;
    }
  }
}
