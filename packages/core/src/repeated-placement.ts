import { controlledPanelReferences } from "./element-domain.js";
import {
  controlledPanelLayoutIdsFor,
  mapSlotContentsByName,
  normallyContainedLayoutIdsFor,
  resolveSlotContent,
  rootLayoutGroups,
  slotContentLayoutPlan,
  slotDefaultId
} from "./renderer-slot-orchestration.js";
import type { MarkVSpecLayoutGroup, MarkVSpecParseResult, SourceLocation } from "./types.js";

export interface MarkVSpecElementPlacement {
  repeat?: MarkVSpecLayoutGroup;
  /** Identity of the repeating Layout occurrence within this traversal. */
  repeatOccurrence?: number;
  layout: MarkVSpecLayoutGroup;
  location: SourceLocation;
}

interface LayoutScope {
  layoutById: ReadonlyMap<string, MarkVSpecLayoutGroup>;
  normallyContainedLayoutIds: ReadonlySet<string>;
}

export function layoutContext(result: MarkVSpecParseResult, groups: MarkVSpecLayoutGroup[]) {
  const layoutById = new Map(groups.map(group => [group.id, group]));
  return {
    layoutById,
    normallyContainedLayoutIds: normallyContainedLayoutIdsFor(groups, layoutById, result),
    controlledPanelLayoutIds: controlledPanelLayoutIdsFor(result.elements, layoutById)
  };
}

export function placementViewports(result: MarkVSpecParseResult | undefined): string[] {
  return [...new Set(result?.layoutGroups.map(group => group.viewport))];
}

/** Enumerate authored occurrences in the composed viewport's layout and selected Slots. */
export function elementPlacements(
  result: MarkVSpecParseResult, elementId: string, viewport: string
): MarkVSpecElementPlacement[] {
  const placements: MarkVSpecElementPlacement[] = [];
  const layouts = result.layoutGroups.filter(group => group.viewport === viewport);
  const rootScope = layoutContext(result, layouts);
  const contained = new Set([...rootScope.normallyContainedLayoutIds, ...rootScope.controlledPanelLayoutIds]);
  const elements = new Map(result.elements.map(element => [element.id, element]));
  if (!elements.has(elementId)) return placements;
  const slots = mapSlotContentsByName(result.slotContents);
  // Guard each path independently so placing the same child twice yields two occurrences.
  const path = new Set<MarkVSpecLayoutGroup>();
  let nextOccurrence = 0;

  function visit(
    group: MarkVSpecLayoutGroup,
    scope: LayoutScope,
    inherited?: Pick<MarkVSpecElementPlacement, "repeat" | "repeatOccurrence">
  ): void {
    if (path.has(group)) return;
    path.add(group);
    const repeat = group.repeat ? { repeat: group, repeatOccurrence: ++nextOccurrence } : inherited;

    function place(id: string, location: SourceLocation): void {
      const element = elements.get(id);
      if (!element) return;
      if (element.id === elementId) placements.push({ ...repeat, layout: group, location });
      for (const { panelId } of controlledPanelReferences(element)) {
        if (!panelId || scope.normallyContainedLayoutIds.has(panelId)) continue;
        const panel = scope.layoutById.get(panelId);
        if (panel) visit(panel, scope, repeat);
      }
    }

    function placeTarget(id: string, location: SourceLocation): void {
      const child = scope.layoutById.get(id);
      if (child) visit(child, scope, repeat);
      else place(id, location);
    }

    for (const item of group.items) {
      if (item.type === "contains") placeTarget(item.targetId, item.location);
      if (item.type === "field") place(item.elementId, item.location);
      if (item.type === "slot") {
        const content = resolveSlotContent(slots, item.name, group.viewport || viewport);
        if (content?.layoutGroups.length) {
          const slot = slotContentLayoutPlan(content, result.elements);
          // Explicit Slot content starts a new row context.
          for (const root of slot.rootGroups) visit(root, slot);
        } else {
          placeTarget(slotDefaultId(result, item.name), item.location);
        }
      }
    }
    path.delete(group);
  }

  for (const root of rootLayoutGroups(layouts, contained)) {
    visit(root, rootScope);
  }
  return placements;
}
