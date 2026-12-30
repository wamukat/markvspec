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
          if (slot?.layoutGroups.length) {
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

// A baseline sample contributes to its state, not a second insertion target.
// The shared preview ordering deliberately tolerates missing targets. Printed
// references cannot do that: every before edge must resolve to one display.
function checkScenarioOrder(spec: Spec, report: Report): void {
  type Scenario = Spec["previewScenarios"][number];
  const states = new Set(spec.states.filter(s => !s.preInitial).map(s => s.name));
  const variants = new Map<string, Scenario>();
  const ambiguous = new Set<string>();
  const names = new Set<string>();
  for (const scenario of spec.previewScenarios) {
    const { name, state, propertyLocations, location } = scenario;
    if (names.has(name) && !spec.diagnostics.some(d => d.severity === "error" && d.line === location.line)) {
      report("reader.scenarioOrder", location.line, `Multiple preview scenarios named ${name}.`);
    }
    names.add(name);
    for (const key of ["before", "state"]) {
      const repeated = propertyLocations[key]?.[1];
      if (repeated) report("reader.scenarioOrder", repeated.line, `Preview Scenario ${name} repeats ${key}.`);
    }
    if (!states.has(state ?? name)) {
      const line = propertyLocations.state?.[0]?.line ?? location.line;
      if (!spec.diagnostics.some(d => d.severity === "error" && d.line === line)) {
        report("reader.scenarioOrder", line, `Preview Scenario ${name} has no displayable state ${state ?? name}.`);
      }
      continue;
    }
    if (!state) continue;
    if (variants.has(name) || states.has(name)) ambiguous.add(name);
    variants.set(name, scenario);
  }

  const done = new Set<Scenario>();
  for (const start of variants.values()) {
    const path = new Set<Scenario>();
    let current: Scenario | undefined = start;
    while (current?.before && !done.has(current)) {
      const { before, name } = current;
      path.add(current);
      const line = current.propertyLocations.before?.[0]?.line ?? current.location.line;
      const next = variants.get(before);
      if (ambiguous.has(before) || (!next && !states.has(before))) {
        if (!spec.diagnostics.some(d => d.severity === "error" && d.line === line)) {
          report("reader.scenarioOrder", line, `Preview Scenario ${name} needs one displayable before target: ${before}.`);
        }
        break;
      }
      if (next && path.has(next)) {
        if (next !== current) report("reader.scenarioCycle", line, `Circular preview order: ${name} before ${before}.`);
        break;
      }
      current = next;
    }
    for (const item of path) done.add(item);
  }
}

/** Additional blocking diagnostics only for the reader projection. */
export function readerDiagnostics(spec: Spec, source?: ReaderSource): MarkVSpecDiagnostic[] {
  const diagnostics: MarkVSpecDiagnostic[] = [];
  const report: Report = (code, line, message) => {
    if (diagnostics.some(d => d.code === code && d.line === line)) return;
    diagnostics.push({ severity: "error", code, line, message });
  };
  function unique<T extends { location: SourceLocation }>(items: T[], key: (row: T) => string, label: string) {
    const occurrences = new Map<string, number[]>();
    for (const item of items) {
      const name = key(item);
      const lines = occurrences.get(name) ?? [];
      lines.push(item.location.line);
      occurrences.set(name, lines);
    }
    for (const [name, lines] of occurrences) {
      if (lines.length > 1) report("reader.ambiguousSlot", lines[1],
        `Multiple definitions for ${label} ${name} at lines ${lines.join(", ")}.`);
    }
  }
  unique(spec.slotContents, s => JSON.stringify([s.name, s.viewport]), "slot and viewport");
  unique(spec.slotDefinitions, s => s.name, "slot contract");
  for (const slot of spec.slotContents) unique(slot.layoutGroups, g => g.id, "layout in slot " + slot.name);
  checkLayouts(spec, report);
  checkScenarioOrder(spec, report);

  // Distinct effects can be plural (e.g. side effects, business rules and
  // arguments). Only reject collisions in slots that normalize to one value.
  function single(label: string, locations: Record<string, SourceLocation[]>, ...keys: string[]): void {
    const rows = keys.flatMap(k => locations[k] ?? []).sort((a, b) => a.line - b.line);
    if (rows.length > 1) {
      report("reader.overwrittenEffect", rows[1].line,
        `${label} has multiple ${keys.join("/")} declarations at lines ${rows.map(r => r.line).join(", ")}.`);
    }
  }
  for (const layout of [...spec.layoutGroups, ...spec.slotContents.flatMap(slot => slot.layoutGroups)]) {
    single(layout.id, layout.propertyLocations, "partial");
    const locations = layout.partial?.propertyLocations;
    if (!locations) continue;
    for (const key of Object.keys(locations)) {
      if (key === "id" || key.startsWith("states ")) single(layout.id, locations, key);
    }
  }
  for (const element of spec.elements) {
    for (const key of ["action", "action event", "panel"]) single(element.id, element.propertyLocations, key);
    for (const item of [...element.tabs, ...element.accordionItems, ...element.actionMenuItems]) {
      for (const key of ["action", "action event", "panel"]) single(element.id + " " + item.label, item.propertyLocations, key);
    }
  }
  for (const action of spec.actions) {
    for (const step of action.processSteps) {
      single(action.id, step.propertyLocations, "group", "parallel", "resolve");
      for (const key of ["request.method", "request.path"]) {
        single(action.id, { [key]: step.details.filter(d => d.key === key).map(d => d.location) }, key);
      }
    }
    const owners = [...action.outcomes, ...action.processSteps.flatMap(step => [step, ...step.outcomes])];
    for (const owner of owners) {
      single(action.id, owner.propertyLocations, "state", "navigate");
      for (const key of ["target", "mode", "fragment", "content"]) single(action.id, owner.propertyLocations, key);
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
  const blocks = new Set<string>();
  if (!source) return diagnostics;
  const diagnosedRequests = new Set(spec.diagnostics
    .filter(d => d.code === "action.request.supersedeMultipleRequests")
    .map(d => d.line));
  for (const row of source.lines) {
    if (row.sectionKind !== "Actions" || row.kind !== "property" || (row.key !== "display" && row.key !== "request") || !row.parentLine) continue;
    const parent = source.lines[row.parentLine - 1];
    if (parent?.depth !== 4 && parent?.key !== "case") continue;
    const key = row.parentLine + ":" + row.key;
    if (blocks.has(key) && (row.key === "display" || !diagnosedRequests.has(row.line))) {
      report(row.key === "display" ? "reader.multipleDisplays" : "reader.multipleRequests",
        row.line, `Separate ${row.key} blocks cannot be combined.`);
    }
    blocks.add(key);
  }
  return diagnostics;
}
