import { classifyMarkVSpecProcessStep } from "./action-process-read-model.js";
import { parseProcessOutputReference } from "./action-process-validator.js";
import { controlledPanelReferences } from "./element-domain.js";
import { allResolvedLayoutGroups } from "./layout-resolution.js";
import {
  controlledPanelLayoutIdsFor,
  mapSlotContentsByName,
  normallyContainedLayoutIdsFor,
  resolveSlotContent,
  rootLayoutGroups,
  slotContentLayoutPlan,
  slotDefaultId,
  type SlotContent
} from "./renderer-slot-orchestration.js";
import type {
  MarkVSpecAction,
  MarkVSpecLayoutGroup,
  MarkVSpecParseResult,
  MarkVSpecProcessStep,
  MarkVSpecProcessStepDetail
} from "./types.js";

interface RequestSupersessionOrigin {
  documentId?: string;
  documentRole?: "template" | "partial";
  sourcePath?: string;
}

export interface RequestSupersessionProcess extends RequestSupersessionOrigin {
  action: MarkVSpecAction;
  step: MarkVSpecProcessStep;
}

export interface RequestSupersessionScope extends RequestSupersessionOrigin {
  layout: MarkVSpecLayoutGroup;
  layouts: MarkVSpecLayoutGroup[];
  /** Host path from the composing screen into the partial. Empty for the root document. */
  placement: MarkVSpecLayoutGroup[];
  /** One-based occurrence when a host Layout is mounted more than once. */
  placementOccurrence?: number;
  participants: RequestSupersessionProcess[];
}

export interface RequestSupersessionTrace {
  scopes: RequestSupersessionScope[];
  receivers: RequestSupersessionProcess[];
  sources: {
    process: RequestSupersessionProcess;
    reference: MarkVSpecProcessStepDetail;
    scopes: RequestSupersessionScope[];
  }[];
}

export interface RequestSupersessionTraceOptions {
  viewport?: string;
  documentPath?: string;
  templatePath?: string;
  partialPreviews?: ReadonlyMap<string, MarkVSpecParseResult>;
  partialPaths?: ReadonlyMap<string, string>;
}

type TraceIndex = Map<MarkVSpecProcessStep, RequestSupersessionTrace>;

/** Static source links keyed by the original Process heading. No preview state, trigger or update target determines membership. */
export function buildRequestSupersessionTrace(
  result: MarkVSpecParseResult,
  options: RequestSupersessionTraceOptions = {}
): TraceIndex {
  const trace: TraceIndex = new Map();
  collectDocument(result, undefined, [], trace, options);
  if (result.actions.some(action => action.documentRole === "template")) {
    collectDocument(result, "template", [], trace, options);
  }
  if (options.partialPreviews?.size) {
    collectPartialPlacements(result, documentViewports(result, options.viewport), [], new Set([result]), trace, options);
  }
  return trace;
}

function collectDocument(
  result: MarkVSpecParseResult,
  documentRole: RequestSupersessionOrigin["documentRole"],
  placement: MarkVSpecLayoutGroup[],
  trace: TraceIndex,
  options: RequestSupersessionTraceOptions,
  placementOccurrence?: number
): void {
  const template = documentRole === "template";
  const documentId = template ? result.screen.frontMatter.template : result.screen.id;
  const origin = {
    documentId,
    documentRole,
    sourcePath: template ? options.templatePath
      : documentRole === "partial" && documentId ? options.partialPaths?.get(documentId) : options.documentPath
  };
  const processes = result.actions.filter(action => (action.documentRole === "template") === template)
    .flatMap(action => action.processSteps.map(step => ({ ...origin, action, step })));
  const layouts = allResolvedLayoutGroups(result).filter(layout => (layout.documentRole === "template") === template);
  const scopes = new Map<string, RequestSupersessionScope>();
  const scopeByStep = new Map<MarkVSpecProcessStep, RequestSupersessionScope>();
  const processesByResponse = new Map<string, RequestSupersessionProcess[]>();

  for (const process of processes) {
    const { action, step } = process;
    if (step.marker) {
      const key = `${action.id}.${step.marker}`;
      const previous = processesByResponse.get(key) ?? [];
      processesByResponse.set(key, [...previous, process]);
    }
    const declaredId = step.supersedeRequestsIn?.layoutId;
    if (!declaredId) continue;
    let scope = scopes.get(declaredId);
    if (!scope) {
      const definitions = layouts.filter(layout => layout.id === declaredId);
      const layout = definitions.find(layout => layout.viewport === options.viewport) ?? definitions[0];
      if (!layout) continue;
      scope = { ...origin, layout, layouts: definitions, placement, placementOccurrence, participants: [] };
      scopes.set(declaredId, scope);
    }
    scope.participants.push(process);
    scopeByStep.set(step, scope);
    traceForStep(trace, step).scopes.push(scope);
  }

  for (const receiver of processes) {
    const sources = receiver.step.receives.flatMap(reference => {
      if (reference.key !== "response") return [];
      const output = parseProcessOutputReference(reference.value);
      if (output?.kind !== "response") return [];
      const [source, ...duplicates] = processesByResponse.get(`${output.actionId}.${output.marker}`) ?? [];
      if (!source || duplicates.length) return [];
      const kind = classifyMarkVSpecProcessStep(source.step);
      if (kind !== "HttpRequest" && kind !== "ServerCall" && !source.step.supersedeRequestsIn) return [];
      return [{ process: source, reference, scope: scopeByStep.get(source.step) }];
    });
    if (!sources.some(source => source.scope)) continue;
    const entry = traceForStep(trace, receiver.step);
    for (const { process, reference, scope } of sources) {
      const previous = entry.sources.find(source => source.reference === reference && source.process.step === process.step);
      if (previous) {
        if (scope) previous.scopes.push(scope);
      } else {
        entry.sources.push({ process, reference, scopes: scope ? [scope] : [] });
      }
      if (scope) {
        const sender = traceForStep(trace, process.step);
        if (!sender.receivers.some(existing => existing.step === receiver.step)) sender.receivers.push(receiver);
      }
    }
  }
}

function traceForStep(trace: TraceIndex, step: MarkVSpecProcessStep): RequestSupersessionTrace {
  const previous = trace.get(step);
  if (previous) return previous;
  const entry: RequestSupersessionTrace = { scopes: [], receivers: [], sources: [] };
  trace.set(step, entry);
  return entry;
}

function documentViewports(result: MarkVSpecParseResult, preferred?: string): string[] {
  return [...new Set([
    ...(preferred ? [preferred] : []),
    ...allResolvedLayoutGroups(result).map(layout => layout.viewport)
  ])];
}

interface PartialHost {
  path: MarkVSpecLayoutGroup[];
  key: string;
  viewport: string;
}

function collectPartialPlacements(
  result: MarkVSpecParseResult,
  viewports: string[],
  enclosingPath: MarkVSpecLayoutGroup[],
  documents: ReadonlySet<MarkVSpecParseResult>,
  trace: TraceIndex,
  options: RequestSupersessionTraceOptions
): void {
  const partials = options.partialPreviews;
  if (!partials) return;
  const hostsByLayout = new Map<string, PartialHost[]>();
  const available = documentViewports(result);
  for (const viewport of new Set(viewports.map(viewport => available.includes(viewport) ? viewport : available[0] ?? viewport))) {
    for (const host of partialHostsForVariant(result, viewport, partials)) {
      const layout = host.path[host.path.length - 1];
      const key = JSON.stringify([layout.documentRole, layout.id, layout.partial?.id]);
      const occurrences = hostsByLayout.get(key) ?? [];
      occurrences.push(host);
      hostsByLayout.set(key, occurrences);
    }
  }
  for (const occurrences of hostsByLayout.values()) {
    const placements = matchHostOccurrences(occurrences);
    placements.forEach((hosts, index) => {
      const host = hosts[0];
      const partial = partials.get(host.path[host.path.length - 1].partial?.id ?? "");
      if (!partial || documents.has(partial)) return;
      const path = [...enclosingPath, ...host.path];
      collectDocument(partial, "partial", path, trace, options, placements.length > 1 ? index + 1 : undefined);
      collectPartialPlacements(partial, hosts.map(host => host.viewport), path, new Set([...documents, partial]), trace, options);
    });
  }
}

function matchHostOccurrences(hosts: PartialHost[]): PartialHost[][] {
  const byViewport = new Map<string, PartialHost[]>();
  for (const host of hosts) {
    const current = byViewport.get(host.viewport) ?? [];
    current.push(host);
    byViewport.set(host.viewport, current);
  }
  const placements: PartialHost[][] = [];
  for (const occurrences of byViewport.values()) {
    const available = new Set(placements);
    const unmatched: PartialHost[] = [];
    for (const host of occurrences) {
      const samePath = [...available].find(placement => placement.some(previous => previous.key === host.key));
      if (samePath) {
        samePath.push(host);
        available.delete(samePath);
      } else {
        unmatched.push(host);
      }
    }
    // A viewport can rearrange the same logical host under different ancestors.
    // Pair remaining occurrences by order, preserving each repeat within one viewport.
    const remaining = [...available];
    unmatched.forEach((host, index) => {
      if (remaining[index]) remaining[index].push(host);
      else placements.push([host]);
    });
  }
  return placements;
}

function partialHostsForVariant(
  result: MarkVSpecParseResult,
  viewport: string,
  partials: ReadonlyMap<string, MarkVSpecParseResult>
): PartialHost[] {
  const hosts: PartialHost[] = [];
  const slots = mapSlotContentsByName(result.slotContents);
  const elements = new Map(result.elements.map(element => [element.id, element]));
  const groups = layoutVariant(result.layoutGroups, viewport);
  const byId = new Map(groups.map(group => [group.id, group]));
  const contained = normallyContainedLayoutIdsFor(groups, byId, result);
  for (const id of controlledPanelLayoutIdsFor(result.elements, byId)) contained.add(id);
  for (const root of rootLayoutGroups(groups, contained)) visit(root, byId, [], []);
  // A standalone screen can describe slot content before its template has been loaded.
  if (!groups.length) {
    for (const name of slots.keys()) visitSlot(resolveSlotContent(slots, name, viewport), [], [`slot:${name}`]);
  }
  return hosts;

  function visitSlot(slot: SlotContent | undefined, parents: MarkVSpecLayoutGroup[], key: string[]): void {
    if (!slot) return;
    const { rootGroups, layoutById } = slotContentLayoutPlan(slot, result.elements);
    for (const root of rootGroups) visit(root, layoutById, parents, key);
  }

  function visit(
    layout: MarkVSpecLayoutGroup,
    byId: ReadonlyMap<string, MarkVSpecLayoutGroup>,
    parents: MarkVSpecLayoutGroup[],
    parentKey: string[]
  ): void {
    if (parents.includes(layout)) return;
    const path = [...parents, layout];
    const key = [...parentKey, `${layout.documentRole ?? "local"}:${layout.id}`];
    if (layout.partial?.id && partials.has(layout.partial.id)) {
      hosts.push({ path, key: JSON.stringify(key), viewport });
      return;
    }
    for (const child of children(layout)) {
      const group = byId.get(child.id);
      if (group) visit(group, byId, path, [...key, ...child.key]);
    }
    for (const item of layout.items) {
      if (item.type !== "slot") continue;
      visitSlot(resolveSlotContent(slots, item.name, viewport), path, [...key, `slot:${item.name}`]);
    }
  }

  function children(group: MarkVSpecLayoutGroup): { id: string; key: string[] }[] {
    return group.items.flatMap(item => {
      if (item.type === "slot") {
        if (resolveSlotContent(slots, item.name, viewport)?.layoutGroups.length) return [];
        const target = slotDefaultId(result, item.name);
        return target ? [{ id: target, key: [`slot:${item.name}`] }] : [];
      }
      if (item.type !== "field" && item.type !== "contains") return [];
      const targetId = item.type === "field" ? item.elementId : item.targetId;
      const controller = elements.get(targetId);
      return controller
        ? controlledPanelReferences(controller).flatMap(panel => panel.panelId
          ? [{ id: panel.panelId, key: [targetId, panel.label] }] : [])
        : [{ id: targetId, key: [] }];
    });
  }
}

function layoutVariant(groups: MarkVSpecLayoutGroup[], viewport: string): MarkVSpecLayoutGroup[] {
  const byId = new Map(groups.filter(group => !group.viewport).map(group => [group.id, group]));
  for (const group of groups.filter(group => group.viewport === viewport)) byId.set(group.id, group);
  return [...byId.values()];
}
