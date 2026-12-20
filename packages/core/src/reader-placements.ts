import { activeControlledPanelReferences, controlledPanelReferences } from "./element-domain.js";
import { isActiveCondition, isElementVisible, previewElementStatus } from "./element-renderer.js";
import { layoutConditionValues } from "./layout-domain.js";
import { documentModelOptions } from "./model-paths.js";
import { isNamespacedCondition, ruleVisibility } from "./preview-condition.js";
import {
  controlledPanelLayoutIdsFor, mapSlotContentsByName, normallyContainedLayoutIdsFor, resolveSlotContent,
  rootLayoutGroups, slotContentLayoutPlan, slotDefaultId
} from "./renderer-slot-orchestration.js";
import { isLayoutVisible, previewLayoutStatus } from "./renderer.js";
import { buildViewportStateScreenReadModels, scenarioRouteValues, type StateScreenReadModel } from "./state-views-read-model.js";
import type {
  MarkVSpecElement as Element, MarkVSpecLayoutGroup as Layout, MarkVSpecLayoutItem as Item,
  MarkVSpecParseResult as Spec
} from "./types.js";

export interface ReaderCondition {
  key: string;
  expression: string;
  line: number;
  /** Condition truth for this view only. Unavailable inputs have no truth value. */
  matched?: boolean;
  unevaluated?: "missing-value" | "unknown-state" | "unknown-rule" | "unstructured";
}

type Display = StateScreenReadModel["displayEffects"][number];

export interface ReaderAncestor {
  visibleInPreview: boolean;
  controller?: Element;
  layout: Layout;
  item?: Item;
  conditions: ReaderCondition[];
  disabledInPreview: boolean;
}

export interface ReaderTrigger {
  actionId: string;
  line: number;
  label?: string;
  explicitEvent?: string;
  previewEvent: string;
  /** Undefined for an unresolved action or an action without an explicit From list. */
  fromStateMatches?: boolean;
  visibleInPreview: boolean;
  disabledInPreview: boolean;
  conditions: ReaderCondition[];
}

export interface ReaderPlacement {
  /** Dialog controls are rendered as a separate surface. Preserve the enclosing
   * restriction even where legacy preview does not propagate it to the button. */
  dialog?: Element;
  parentDisabled: boolean;
  /** The source placement survives replacement. The projected use links to its command. */
  replacedBy?: Display;
  display?: Display;
  element: Element;
  item?: Item;
  path: ReaderAncestor[];
  conditions: ReaderCondition[];
  visibleInPreview: boolean;
  disabledInPreview: boolean;
  triggers: ReaderTrigger[];
}

export interface ReaderPlacementView {
  view: StateScreenReadModel;
  placements: ReaderPlacement[];
  hosts: ReaderAncestor[][];
}

/** Retain individual uses, even when several controls bind to the same action or share a label.
 * The original objects provide source locations and document roles for the composition layer.
 * No process eligibility is inferred from a visible or enabled preview control. */
export function readerPlacements(result: Spec): ReaderPlacementView[] {
  return buildViewportStateScreenReadModels(result, result).flatMap(({ models }) =>
    models.map(view => forView(result, view)));
}

function forView(result: Spec, view: StateScreenReadModel): ReaderPlacementView {
  const hosts: ReaderAncestor[][] = [];
  const placements: ReaderPlacement[] = [];
  const { stateName, stateNames } = view;
  const elements = new Map(result.elements.map(e => [e.id, e]));
  const groups = result.layoutGroups.filter(g => g.viewport === view.viewport);
  const index = new Map(groups.map(g => [g.id, g]));
  const slots = mapSlotContentsByName(result.slotContents);
  // References are per use. A child payload can be inserted long after its parent's
  // original contents were laid out, so an interval of placement indices is insufficient.
  type Target = {
    path: ReaderAncestor[];
    active: boolean;
    children: Target[];
    contents: ReaderPlacement[];
    layout?: ReaderAncestor;
  };
  let current: Target | undefined;
  const targets = new Map<string, Target[]>();
  function addTarget(id: string, path: ReaderAncestor[], layout?: ReaderAncestor) {
    const target: Target = { path, active: true, children: [], contents: [], layout };
    current?.children.push(target);
    const occurrences = targets.get(id) ?? [];
    occurrences.push(target);
    targets.set(id, occurrences);
    return target;
  }
  function replace(target: Target, display: Display) {
    for (const child of target.children) {
      child.active = false;
      if (child.layout) child.layout.visibleInPreview = false;
      replace(child, display);
    }
    for (const original of target.contents) {
      original.replacedBy = display;
      original.visibleInPreview = false;
      for (const trigger of original.triggers) trigger.visibleInPreview = false;
    }
    target.children = [];
    target.contents = [];
  }
  const contained = new Map([[index, normallyContainedLayoutIdsFor(groups, index, result)]]);
  const options = {
    modelValues: view.modelValues, viewValues: view.viewValues,
    routeValues: scenarioRouteValues(view.scenarioRoute) ?? {},
    ruleVisibility: ruleVisibility(result, stateName)
  };

  function condition(owner: Layout | Element, key: string, expression: string, line: number): ReaderCondition {
    const row: ReaderCondition = { key, expression, line };
    const text = expression.trim();
    const context = documentModelOptions(owner, options);
    if (text.includes("${rule.")) {
      if (context.ruleVisibility?.(text) === undefined) row.unevaluated = "unknown-rule";
    } else if (isNamespacedCondition(text)) {
      const [, ref, ns, name] = /^(?:not\s+)?(\$\{(state|model|view|route)\.([^}]+)\})/u.exec(text)!;
      if (ns === "state") {
        if (!stateNames.has(name) || !stateName) row.unevaluated = "unknown-state";
      } else {
        const values = ns === "model" ? context.modelValues : ns === "view" ? context.viewValues : context.routeValues;
        const keys = [ref, ns + "." + name];
        if (ns !== "model") keys.push(name);
        if (!keys.some(k => Object.hasOwn(values, k) && values[k] !== undefined)) row.unevaluated = "missing-value";
      }
    } else if (!stateNames.has(text.replace(/^state is /u, ""))) {
      row.unevaluated = text.startsWith("state is ") ? "unknown-state" : "unstructured";
    }
    if (!row.unevaluated) row.matched = isActiveCondition(text, stateName, stateNames, context);
    return row;
  }

  function place(element: Element, path: ReaderAncestor[], item?: Item, display?: Display, dialog?: Element) {
    const status = previewElementStatus(element, stateName, stateNames, options);
    const visibleInPreview = path.every(p => p.visibleInPreview)
      && isElementVisible(element, stateName, stateNames, documentModelOptions(element, options));
    const parentDisabled = path.some(p => p.disabledInPreview);
    const disabledInPreview = status.disabled || (!dialog && parentDisabled);
    const outer = current;
    if (visibleInPreview) current = addTarget(element.id, path);
    const triggers: ReaderTrigger[] = [];
    const event = element.properties["action event"];
    const explicitEvent = typeof event === "string" && event.trim() ? event.trim() : undefined;
    function bind(actionId: string, line: number, label?: string, visible = true, disabled = false, conditions: ReaderCondition[] = []) {
      const actions = result.actions.filter(action => action.id === actionId);
      const from = actions.length === 1 ? actions[0].fromStates : undefined;
      triggers.push({
        actionId, line, label, explicitEvent,
        previewEvent: explicitEvent ?? (element.type === "custom:Form" ? "submit" : "click"),
        fromStateMatches: from?.length && stateName ? from.includes(stateName) : undefined,
        visibleInPreview: visibleInPreview && visible,
        disabledInPreview: disabledInPreview || disabled, conditions
      });
    }
    if (typeof element.properties.action === "string") {
      bind(element.properties.action, element.propertyLocations.action?.[0]?.line ?? element.location.line);
    }
    for (const part of [...element.tabs, ...element.accordionItems, ...element.actionMenuItems]) {
      if (!part.action) continue;
      const line = part.propertyLocations.action[0]?.line ?? part.location.line;
      if ("disabledWhen" in part) {
        // Re-evaluate the item in isolation: disabledItems reports labels, which need not be unique.
        const menu = previewElementStatus({ ...element, actionMenuItems: [part] }, stateName, stateNames, options);
        bind(part.action, line, part.label, menu.open, !!menu.disabledItems.length, part.disabledWhen.map((value, i) =>
          condition(element, "disabled when", value, part.propertyLocations["disabled when"][i]?.line ?? part.location.line)));
      } else {
        bind(part.action, line, part.label);
      }
    }
    const entries: [string, string[]][] = [
      ["visible when", element.visibleWhen], ["hidden when", element.hiddenWhen],
      ["disabled when", element.disabledWhen], ["open when", element.openWhen]
    ];
    const conditions = entries.flatMap(([key, values]) => values.map((value, i) =>
      condition(element, key, value, element.propertyLocations[key]?.[i]?.line ?? element.location.line)));
    const placed = { element, dialog, parentDisabled, path, item, conditions, visibleInPreview, disabledInPreview, triggers, display };
    placements.push(placed);
    current?.contents.push(placed);
    if (visibleInPreview && element.type === "Dialog") {
      for (const id of String(element.properties.actions ?? "").split(",")) {
        const button = elements.get(id.trim());
        if (button?.type === "Button") place(button, path, item, display, element);
      }
    }
    const ownerTarget = current;
    current = outer;
    return { placed, status, ownerTarget };
  }

  function visit(layout: Layout, local: Map<string, Layout>, parents: ReaderAncestor[], item?: Item,
    control?: { owner: ReaderPlacement; active: boolean }, display?: Display) {
    if (parents.some(p => p.layout === layout)) return;
    const keys = ["visible when", "hidden when", "disabled when", "enabled when"] as const;
    const conditions = keys.flatMap(key => layoutConditionValues(layout, key).map((value, i) =>
      condition(layout, key, value, layout.propertyLocations[key]?.[i]?.line ?? layout.location.line)));
    const visibleInPreview = parents.every(p => p.visibleInPreview) && (!control || control.active && control.owner.visibleInPreview)
      && isLayoutVisible(layout, stateName, stateNames, options);
    const path = [...parents, {
      layout, item, conditions, visibleInPreview, controller: control?.owner.element,
      disabledInPreview: !!control?.owner.disabledInPreview || previewLayoutStatus(layout, stateName, stateNames, options).disabled
    }];
    if (layout.partial) hosts.push(path);
    const outer = current;
    if (visibleInPreview) current = addTarget(layout.id, path, path.at(-1));
    for (const child of layout.items) {
      let id: string;
      if (child.type === "slot") {
        const slot = resolveSlotContent(slots, child.name, layout.viewport || view.viewport || "");
        if (slot) {
          const plan = slotContentLayoutPlan(slot, result.elements);
          contained.set(plan.layoutById, plan.normallyContainedLayoutIds);
          for (const root of plan.rootGroups) visit(root, plan.layoutById, path, child, undefined, display);
          continue;
        }
        id = slotDefaultId(result, child.name);
      } else if (child.type === "field") id = child.elementId;
      else if (child.type === "contains") id = child.targetId;
      else continue;
      const group = local.get(id);
      if (group) {
        visit(group, local, path, child, undefined, display);
        continue;
      }
      const element = elements.get(id);
      if (!element) continue;
      const { placed, status, ownerTarget } = place(element, path, child, display);
      const selected = activeControlledPanelReferences(element, {
        isConditionActive: value => isActiveCondition(value, stateName, stateNames, documentModelOptions(element, options))
      });
      for (const ref of controlledPanelReferences(element)) {
        const panel = ref.panelId && local.get(ref.panelId);
        if (!panel || contained.get(local)?.has(panel.id)) continue;
        // The preview expands accordions by label but renders just the selected tab.
        const active = ref.kind === "disclosure" ? status.open :
          ref.kind === "accordion" ? status.accordion === ref.label :
          selected.some(choice => choice.location === ref.location);
        const container = current;
        current = ownerTarget;
        visit(panel, local, path, child, { owner: placed, active }, display);
        current = container;
      }
    }
    current = outer;
  }

  const nested = new Set(contained.get(index));
  for (const id of controlledPanelLayoutIdsFor(result.elements, index)) nested.add(id);
  for (const root of rootLayoutGroups(groups, nested)) visit(root, index, []);
  if (!groups.length) for (const element of result.elements) place(element, []);

  // A field error supplements an input. Replacing a container, in contrast, suppresses
  // its former contents. Preserve the distinction between placement and display command.
  for (const display of view.displayEffects) {
    // Snapshot the destinations before inserting the payload. A new child with
    // the same ID is not an additional destination for this display command.
    const destinations = display.target ? [...(targets.get(display.target) ?? [])] : [undefined];
    for (const target of destinations) {
      if (target) {
        if (!target.active) continue;
        replace(target, display);
      }
      if (!display.element) continue;
      current = target;
      const path = target?.path ?? [];
      const layout = index.get(display.element);
      if (layout && target) visit(layout, index, path, undefined, undefined, display);
      const element = elements.get(display.element);
      if (element && (target || element.type === "Dialog" || element.type === "Toast")) {
        place(element, path, undefined, display);
      }
      current = undefined;
    }
  }
  return { view, placements, hosts };
}
