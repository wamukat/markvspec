import { controlledPanelReferences } from "./element-domain.js";
import {
  containedLayoutIdsFor, mapSlotContentsByName, resolveSlotContent, rootLayoutGroups, slotDefaultId
} from "./renderer-slot-orchestration.js";
import type { ReaderSource } from "./reader-source.js";
import type {
  MarkVSpecDiagnostic, MarkVSpecLayoutGroup as Layout, MarkVSpecParseResult as Spec, SourceLocation
} from "./types.js";

type Report = (code: string, line: number, message: string) => void;

// The same ID can name distinct layouts in two viewports or two slot bodies.
// Follow declaration objects, including inactive panels, before preview evaluation.
function checkLayouts(spec: Spec, report: Report): void {
  const elements = new Map(spec.elements.map(element => [element.id, element]));
  const slots = mapSlotContentsByName(spec.slotContents);
  const widths = new Set([...spec.layoutGroups, ...spec.slotContents].map(g => g.viewport ?? ""));
  for (const width of widths) {
    const groups = spec.layoutGroups.filter(g => g.viewport === width);
    const panels = new Map(groups.map(g => [g.id, g]));
    const active = new Set<Layout>();
    const complete = new Set<Layout>();

    function visit(group: Layout, local: Map<string, Layout>, line: number): void {
      if (complete.has(group)) return;
      if (active.has(group)) {
        const path = [...active, group].map(g => g.id).join(" -> ");
        report("reader.layoutCycle", line, `Circular layout reference (${width || "default"}): ${path}.`);
        return;
      }
      active.add(group);
      for (const item of group.items) {
        let id: string;
        if (item.type === "slot") {
          const slot = resolveSlotContent(slots, item.name, group.viewport || width);
          if (slot) {
            const index = new Map(slot.layoutGroups.map(g => [g.id, g]));
            const roots = rootLayoutGroups(slot.layoutGroups, containedLayoutIdsFor(slot.layoutGroups, index));
            for (const root of roots) visit(root, index, item.location.line);
            continue;
          }
          id = slotDefaultId(spec, item.name);
        } else if (item.type === "contains") id = item.targetId;
        else if (item.type === "field") id = item.elementId;
        else continue;

        const child = local.get(id);
        if (child) visit(child, local, item.location.line);
        const element = elements.get(id);
        if (!element) continue;
        for (const ref of controlledPanelReferences(element)) {
          if (!ref.panelId) continue;
          const panel = panels.get(ref.panelId);
          if (panel) visit(panel, panels, ref.location?.line ?? item.location.line);
        }
      }
      active.delete(group);
      complete.add(group);
    }

    for (const group of groups) visit(group, panels, group.location.line);
    for (const name of slots.keys()) {
      const slot = resolveSlotContent(slots, name, width);
      if (!slot) continue;
      const index = new Map(slot.layoutGroups.map(g => [g.id, g]));
      for (const group of slot.layoutGroups) visit(group, index, group.location.line);
    }
  }
}

/** Additional blocking diagnostics only for the reader projection. */
export function readerDiagnostics(spec: Spec, source?: ReaderSource): MarkVSpecDiagnostic[] {
  const diagnostics: MarkVSpecDiagnostic[] = [];
  const report: Report = (code, line, message) => {
    if (diagnostics.some(d => d.code === code && d.line === line)) return;
    diagnostics.push({ severity: "error", code, line, message });
  };
  checkLayouts(spec, report);

  // Distinct effects can be plural (e.g. side effects, business rules and
  // arguments). Only reject collisions in slots that normalize to one value.
  function single(label: string, locations: Record<string, SourceLocation[]>, ...keys: string[]): void {
    const rows = keys.flatMap(k => locations[k] ?? []).sort((a, b) => a.line - b.line);
    if (rows.length > 1) {
      report("reader.overwrittenEffect", rows[1].line,
        `${label} has multiple ${keys.join("/")} declarations at lines ${rows.map(r => r.line).join(", ")}.`);
    }
  }
  for (const action of spec.actions) {
    const owners = [...action.outcomes, ...action.processSteps.flatMap(step => [step, ...step.outcomes])];
    for (const owner of owners) {
      single(action.id, owner.propertyLocations, "state", "navigate");
      if ("result" in owner) {
        const conflicting = owner.flowDirectives.find(d => d.value !== owner.flowDirectives[0].value);
        if (conflicting) {
          report("reader.conflictingFlow", conflicting.location.line,
            `${action.id} case ${owner.result} cannot both stop and continue.`);
        }
        for (const key of ["response", "description", "from", "after initial display"]) {
          single(action.id, owner.propertyLocations, key);
        }
      }
      if (owner.display) {
        for (const key of ["target", "element", "message", "partial", "content"]) {
          single(action.id + " display", owner.display.propertyLocations, key);
        }
      }
    }
  }

  // A second display block can silently borrow its target from the first.
  // In this case no individual scalar key need occur twice.
  const displays = new Set<number>();
  if (!source) return diagnostics;
  for (const row of source.lines) {
    if (row.sectionKind !== "Actions" || row.kind !== "property" || row.key !== "display" || !row.parentLine) continue;
    const parent = source.lines[row.parentLine - 1];
    if (parent?.depth !== 4 && parent?.key !== "case") continue;
    if (displays.has(row.parentLine)) report("reader.multipleDisplays", row.line, "Separate display blocks cannot be combined.");
    displays.add(row.parentLine);
  }
  return diagnostics;
}
