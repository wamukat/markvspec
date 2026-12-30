import type { MarkVSpecFormGroup, MarkVSpecLayoutGroup } from "./types.js";

// Each call works within one viewport's layouts or a single Slot definition.
export function formGroupLayoutTargets(
  formGroups: MarkVSpecFormGroup[],
  layouts: MarkVSpecLayoutGroup[]
): Map<MarkVSpecFormGroup, MarkVSpecLayoutGroup> {
  const targets = new Map<MarkVSpecFormGroup, MarkVSpecLayoutGroup>();
  for (const documentRole of new Set(formGroups.map((group) => group.documentRole))) {
    const documentLayouts = layouts.filter((layout) => layout.documentRole === documentRole);
    const layoutById = new Map(documentLayouts.map((layout) => [layout.id, layout]));
    const candidates = documentLayouts.map((layout) => ({
      layout,
      elementIds: layoutElementIds(layout, layoutById, new Set())
    })).sort((a, b) => a.elementIds.size - b.elementIds.size);

    for (const formGroup of formGroups.filter((group) => group.documentRole === documentRole && group.fields.length > 0)) {
      const target = candidates.find(({ elementIds }) =>
        formGroup.fields.every(({ elementId }) => elementIds.has(elementId))
      );
      if (target) {
        targets.set(formGroup, target.layout);
      }
    }
  }
  return targets;
}

function layoutElementIds(
  group: MarkVSpecLayoutGroup,
  layoutById: Map<string, MarkVSpecLayoutGroup>,
  visited: Set<string>
): Set<string> {
  if (visited.has(group.id)) {
    return new Set();
  }
  visited.add(group.id);

  const elementIds = new Set<string>();
  for (const item of group.items) {
    if (item.type === "field") {
      elementIds.add(item.elementId);
    } else if (item.type === "contains") {
      if (item.targetId.startsWith("E-")) {
        elementIds.add(item.targetId);
      }
      const childLayout = layoutById.get(item.targetId);
      if (childLayout) {
        for (const elementId of layoutElementIds(childLayout, layoutById, new Set(visited))) {
          elementIds.add(elementId);
        }
      }
    }
  }
  return elementIds;
}
