import { documentDisplayPlan } from "./display-effect.js";
import { activeControlledPanelReferences, controlledPanelReferences } from "./element-domain.js";
import { isActiveCondition, isElementVisible, previewElementStatus } from "./element-renderer.js";
import { layoutConditionValues } from "./layout-domain.js";
import { documentPreviewContext } from "./model-paths.js";
import { isNamespacedCondition, ruleVisibility } from "./preview-condition.js";
import { evaluateRepeatRowCondition, isRepeatRowCondition } from "./repeat-domain.js";
import {
  controlledPanelLayoutIdsFor, mapSlotContentsByName, normallyContainedLayoutIdsFor, resolveSlotContent,
  rootLayoutGroups, slotContentLayoutPlan, slotDefaultId
} from "./renderer-slot-orchestration.js";
import { isLayoutVisible, previewLayoutStatus, routeValuesFromScreenRoute } from "./renderer.js";
import { buildViewportStateScreenReadModels, scenarioRouteValues, type StateScreenReadModel } from "./state-views-read-model.js";
import type {
  MarkVSpecElement as Element, MarkVSpecLayoutGroup as Layout, MarkVSpecLayoutItem as Item,
  MarkVSpecParseResult as Spec, MarkVSpecSampleRow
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
  /** Rooted fragments are separate from the layout that received them. */
  fragment?: Display;
  controller?: Element;
  controllerConditions?: ReaderCondition[];
  controllerDisabled?: boolean;
  layoutDisabled: boolean;
  /** Only the children are replaced. The host remains in the wireframe. */
  contentsReplacedBy?: Display;
  /** The resolved partial takes precedence over fallback Items at this host. */
  rendersPartial: boolean;
  layout: Layout;
  /** Sample for the current repeat placement, if one was provided. */
  repeatRow?: MarkVSpecSampleRow;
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
  controlStatus: ReturnType<typeof previewElementStatus>;
  menuConditions: ReaderCondition[];
  disabledMenuIndexes: number[];
  /** The matching definition. Rendering can highlight other items sharing its label. */
  selectedPanelIndex?: number;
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
  panels: { item: Element["tabs"][number]; conditions: ReaderCondition[] }[];
}

export interface ReaderPlacementView extends ReaderSurface {
  /** Design preview / PDF, including element replacements and field destinations. */
  documentPreview: ReaderSurface;
}

export interface ReaderSurface {
  view: StateScreenReadModel;
  /** Controls in this surface, including replacements. */
  placements: ReaderPlacement[];
  /** Additional surfaces in design preview and print. Never imply a static layout target. */
  previewOverlays: ReaderPlacement[];
  hosts: ReaderAncestor[][];
  /** Includes empty and hidden groups, preserving each distinct path. */
  layoutPaths: ReaderAncestor[][];
}

/** Retain individual uses, even when several controls bind to the same action or share a label.
 * The original objects provide source locations and document roles for the composition layer.
 * No process eligibility is inferred from a visible or enabled preview control. */
export function readerPlacements(
  result: Spec,
  hasPartial: (layout: Layout) => boolean = () => false,
  partialPreviews?: ReadonlyMap<string, Spec>
): ReaderPlacementView[] {
  return buildViewportStateScreenReadModels(result, result, undefined, { partialPreviews }).flatMap(({ models }) =>
    models.map(view => {
      const wireframe = forView(result, view, hasPartial);
      return { ...wireframe, documentPreview: wireframe };
    }));
}

function forView(result: Spec, view: StateScreenReadModel, hasPartial: (layout: Layout) => boolean): ReaderSurface {
  const layoutPaths: ReaderAncestor[][] = [];
  const hosts: ReaderAncestor[][] = [];
  const placements: ReaderPlacement[] = [];
  const previewOverlays: ReaderPlacement[] = [];
  const { stateName, stateNames } = view;
  const elements = new Map(result.elements.map(e => [e.id, e]));
  const groups = result.layoutGroups.filter(g => g.viewport === view.viewport);
  const index = new Map(groups.map(g => [g.id, g]));
  const slots = mapSlotContentsByName(result.slotContents);
  const plan = documentDisplayPlan(result, view.displayEffects);
  const { replacements } = plan;
  const contained = new Map([[index, normallyContainedLayoutIdsFor(groups, index, result)]]);
  const options = {
    modelValues: view.modelValues, viewValues: view.viewValues, templatePreview: view.templatePreview,
    routeValues: { ...routeValuesFromScreenRoute(result.screen.route), ...scenarioRouteValues(view.scenarioRoute) },
    sampleOverrides: Object.fromEntries(view.scenarioSamples.map((sample) => [sample.elementId, sample])),
    ruleVisibility: ruleVisibility(result, stateName)
  };

  function condition(owner: Layout | Element, key: string, expression: string, line: number, repeatRow?: MarkVSpecSampleRow): ReaderCondition {
    const row: ReaderCondition = { key, expression, line };
    const text = expression.trim();
    if (key === "visible when" && isRepeatRowCondition(text)) {
      const matched = evaluateRepeatRowCondition(repeatRow, text);
      return matched === undefined ? { ...row, unevaluated: "missing-value" } : { ...row, matched };
    }
    const { activeState, stateNames: ownerStateNames, options: context } = documentPreviewContext(owner, stateName, stateNames, options);
    if (text.includes("${rule.")) {
      if (context.ruleVisibility?.(text) === undefined) row.unevaluated = "unknown-rule";
    } else if (isNamespacedCondition(text)) {
      const [, ref, ns, name] = /^(?:not\s+)?(\$\{(state|model|view|route)\.([^}]+)\})/u.exec(text)!;
      if (ns === "state") {
        if (!ownerStateNames.has(name) || !activeState) row.unevaluated = "unknown-state";
      } else {
        const values = ns === "model" ? context.modelValues : ns === "view" ? context.viewValues : context.routeValues;
        const keys = [ref, ns + "." + name];
        if (ns !== "model") keys.push(name);
        if (!keys.some(k => values && Object.hasOwn(values, k) && values[k] !== undefined)) row.unevaluated = "missing-value";
      }
    } else if (!ownerStateNames.has(text.replace(/^state is /u, ""))) {
      row.unevaluated = text.startsWith("state is ") ? "unknown-state" : "unstructured";
    }
    if (!row.unevaluated) row.matched = isActiveCondition(text, activeState, ownerStateNames, context);
    return row;
  }

  // A fragment inserted into a dialog action starts a new disabled context.
  // Retain the full source path, including restrictions outside the dialog.
  let dialogFragment: { owner: Element; depth: number } | undefined;

  function injectLayout(id: string, path: ReaderAncestor[], display: Display, item?: Item) {
    const slot = [...path].reverse().find(parent => parent.item?.type === "slot")?.item;
    const fragment = plan.layoutFragment(id, view.viewport, slot?.type === "slot" ? slot.name : undefined);
    if (!fragment) return;
    const local = fragment.slot && slotContentLayoutPlan(fragment.slot, result.elements);
    if (local) contained.set(local.layoutById, local.normallyContainedLayoutIds);
    visit(fragment.group, local?.layoutById ?? index, path, item, undefined, display);
  }

  function place(element: Element, path: ReaderAncestor[], item?: Item, display?: Display, replacedBy?: Display, dialog?: ReaderPlacement, output = placements) {
    const status = previewElementStatus(element, stateName, stateNames, options);
    const owner = documentPreviewContext(element, stateName, stateNames, options);
    const parent = path.at(-1);
    const repeatRow = parent?.fragment === display ? parent?.repeatRow : undefined;
    let visibleInPreview = !replacedBy && (!dialog || dialog.visibleInPreview) && path.every(p => p.visibleInPreview && !p.rendersPartial)
      && isElementVisible(element, owner.activeState, owner.stateNames, owner.options, repeatRow);
    const target = !display && visibleInPreview ? replacements.get(element.id) : undefined;
    if (target) { replacedBy = target; visibleInPreview = false; }
    const parentDisabled = path.some(p => p.disabledInPreview);
    const inherited = dialogFragment ? path.slice(dialogFragment.depth).some(p => p.disabledInPreview) : parentDisabled;
    const disabledInPreview = status.disabled || (!dialog && inherited);
    const panels = [...element.tabs, ...element.accordionItems].map(item => ({
      item, conditions: (["active when", "open when"] as const).flatMap(key =>
        (key === "active when" ? item.activeWhen : item.openWhen).map((value, i) =>
          condition(element, key, value, item.propertyLocations[key][i]?.line ?? item.location.line)))
    }));
    const triggers: ReaderTrigger[] = [];
    const event = element.properties["action event"];
    const explicitEvent = typeof event === "string" && event.trim() ? event.trim() : undefined;
    function bind(actionId: string, line: number, label?: string, visible = true, disabled = false, conditions: ReaderCondition[] = []) {
      const actions = result.actions.filter(action => action.id === actionId && action.documentRole === element.documentRole);
      const from = actions.length === 1 ? actions[0].fromStates : undefined;
      triggers.push({
        actionId, line, label, explicitEvent,
        previewEvent: explicitEvent ?? (element.type === "custom:Form" ? "submit" : "click"),
        fromStateMatches: from?.length && owner.activeState ? from.includes(owner.activeState) : undefined,
        visibleInPreview: visibleInPreview && visible,
        disabledInPreview: disabledInPreview || disabled, conditions
      });
    }
    if (typeof element.properties.action === "string") {
      bind(element.properties.action, element.propertyLocations.action?.[0]?.line ?? element.location.line);
    }
    function disabledConditions(part: Element["actionMenuItems"][number]) {
      return part.disabledWhen.map((value, i) =>
        condition(element, "disabled when", value, part.propertyLocations["disabled when"][i]?.line ?? part.location.line));
    }
    const disabledMenuIndexes: number[] = [];
    const menuConditions: ReaderCondition[] = [];
    element.actionMenuItems.forEach((part,i) => {
      // Re-evaluate each item in isolation: disabledItems reports labels, which need not be unique.
      const menu = previewElementStatus({ ...element, actionMenuItems: [part] }, stateName, stateNames, options);
      const conditions = disabledConditions(part);
      menuConditions.push(...conditions);
      if (menu.disabledItems.length) disabledMenuIndexes.push(i);
      if (part.action) bind(part.action, part.propertyLocations.action[0]?.line ?? part.location.line,
        part.label, menu.open, !!menu.disabledItems.length, conditions);
    });
    for (const part of [...element.tabs, ...element.accordionItems]) {
      if (!part.action) continue;
      const line = part.propertyLocations.action[0]?.line ?? part.location.line;
      bind(part.action, line, part.label, true, false, panels.find(p => p.item === part)?.conditions);
    }
    const entries: [string, string[]][] = [
      ["visible when", element.visibleWhen], ["hidden when", element.hiddenWhen],
      ["disabled when", element.disabledWhen], ["open when", element.openWhen]
    ];
    const conditions = entries.flatMap(([key, values]) => values.map((value, i) =>
      condition(element, key, value, element.propertyLocations[key]?.[i]?.line ?? element.location.line, repeatRow)));
    const placed: ReaderPlacement = {
      element, controlStatus: status, menuConditions, disabledMenuIndexes, dialog: dialog?.element ?? dialogFragment?.owner,
      parentDisabled, path, item, conditions, visibleInPreview, disabledInPreview, triggers, display, replacedBy, panels
    };
    output.push(placed);
    if (element.type === "Dialog") {
      for (const id of String(element.properties.actions ?? "").split(",")) {
        const button = elements.get(id.trim());
        if (button?.type === "Button") place(button, path, item, display, replacedBy, placed, output);
      }
    }
    if (target) inject(target);
    else if (!display && visibleInPreview) {
      for (const error of plan.errors.get(element.id) ?? []) inject(error);
    }
    function inject(effect: Display) {
      if (!effect.element) return;
      if (dialog) dialogFragment = { owner: dialog.element, depth: path.length };
      const replacement = elements.get(effect.element);
      if (replacement) withPanels(replacement, index, path, item, effect);
      else injectLayout(effect.element, path, effect, item);
      if (dialog) dialogFragment = undefined;
    }
    return { placed, status };
  }

  function visit(layout: Layout, local: Map<string, Layout>, parents: ReaderAncestor[], item?: Item,
    control?: { owner: ReaderPlacement; active: boolean; conditions: ReaderCondition[] },
    display?: Display, replacedBy?: Display, clearRepeatScope = false) {
    // A display fragment has its own traversal, including cycle protection.
    const fragment = display;
    if (parents.some(p => p.layout === layout && p.fragment === fragment)) return;
    const parent = parents.at(-1);
    const inherited = !clearRepeatScope && parent?.fragment === fragment ? parent?.repeatRow : undefined;
    const owner = documentPreviewContext(layout, stateName, stateNames, options);
    const rows = layout.repeat && !inherited && owner.options.sampleOverrides?.[layout.id]?.rows?.rows;
    // Preserve the source placement once when the repeat has no drawn rows.
    const previewRows = layout.repeat ? (rows && rows.length ? rows : [undefined]) : [inherited];
    for (const repeatRow of previewRows) visitLayoutPlacement(layout, local, parents, repeatRow, item, control, display, replacedBy);
  }

  function visitLayoutPlacement(layout: Layout, local: Map<string, Layout>, parents: ReaderAncestor[], repeatRow: MarkVSpecSampleRow | undefined, item?: Item,
    control?: { owner: ReaderPlacement; active: boolean; conditions: ReaderCondition[] }, display?: Display, replacedBy?: Display) {
    const keys = ["visible when", "hidden when", "disabled when", "enabled when", "selected when", "active when"] as const;
    const conditions = keys.flatMap(key => layoutConditionValues(layout, key).map((value, i) =>
      condition(layout, key, value, layout.propertyLocations[key]?.[i]?.line ?? layout.location.line)));
    const visibleInPreview = !replacedBy && parents.every(p => p.visibleInPreview && !p.rendersPartial) && (!control || control.active && control.owner.visibleInPreview)
      && (!layout.repeat || repeatRow !== undefined) && isLayoutVisible(layout, stateName, stateNames, options);
    const replacement = visibleInPreview && !display ? replacements.get(layout.id) : undefined;
    const layoutDisabled = previewLayoutStatus(layout, stateName, stateNames, options).disabled;
    const path: ReaderAncestor[] = [...parents, {
      rendersPartial: visibleInPreview && !replacement && !!layout.partial?.id && hasPartial(layout),
      contentsReplacedBy: replacement ?? replacedBy, controllerConditions: control && [...control.conditions,...control.owner.conditions],
      controllerDisabled: control?.owner.controlStatus.disabled, layoutDisabled,
      layout, repeatRow, fragment: display, item, conditions, visibleInPreview, controller: control?.owner.element,
      disabledInPreview: !!control?.owner.disabledInPreview || layoutDisabled
    }];
    layoutPaths.push(path);
    if (layout.partial) hosts.push(path);
    // Keep original occurrences for provenance, even when their entire subtree
    // disappears. Injected controls follow the same panel and dialog rules.
    for (const child of layout.items) {
      if (child.type === "slot") {
        const slot = resolveSlotContent(slots, child.name, layout.viewport || view.viewport || "");
        if (slot?.layoutGroups.length) {
          const plan = slotContentLayoutPlan(slot, result.elements);
          contained.set(plan.layoutById, plan.normallyContainedLayoutIds);
          for (const root of plan.rootGroups) visit(root, plan.layoutById, path, child, undefined, display, replacement ?? replacedBy, true);
        } else {
          childAt(slotDefaultId(result, child.name), child, display, replacement ?? replacedBy);
        }
      } else if (child.type === "field" || child.type === "contains") {
        childAt(child.type === "field" ? child.elementId : child.targetId, child, display, replacement ?? replacedBy);
      }
    }
    if (replacement?.element) {
      const element = elements.get(replacement.element);
      if (element) withPanels(element, index, path, undefined, replacement);
      else injectLayout(replacement.element, path, replacement);
    }

    function childAt(id: string, child?: Item, effect?: Display, removed?: Display) {
      const group = local.get(id);
      if (group) {
        visit(group, local, path, child, undefined, effect, removed);
        return;
      }
      const element = elements.get(id);
      if (element) withPanels(element, local, path, child, effect, removed);
    }
  }

  function withPanels(element: Element, local: Map<string, Layout>, path: ReaderAncestor[], child?: Item,
    display?: Display, replacedBy?: Display) {
    const { placed, status } = place(element, path, child, display, replacedBy);
    // The wireframe installs a panel renderer at the root and at slot
    // boundaries. Entering a controlled panel consumes that context. Keep
    // deeper panel definitions, but do not advertise controls absent from HTML.
    let canExpand = true;
    for (const ancestor of path) {
      if (display && ancestor.fragment !== display) continue;
      if (ancestor.item?.type === "slot") canExpand = true;
      if (ancestor.controller) canExpand = false;
    }
    if (child?.type === "slot") canExpand = true;
    const selected = activeControlledPanelReferences(element, {
      isConditionActive: value => {
        const owner = documentPreviewContext(element, stateName, stateNames, options);
        return isActiveCondition(value, owner.activeState, owner.stateNames, owner.options);
      }
    });
    for (const [i, ref] of controlledPanelReferences(element).entries()) {
      const matches = selected.some(choice => choice.location === ref.location);
      if (matches) placed.selectedPanelIndex = i;
      const panel = ref.panelId && local.get(ref.panelId);
      if (!panel || contained.get(local)?.has(panel.id)) continue;
      // The preview expands accordions by label but renders just the selected tab.
      const active = ref.kind === "disclosure" ? status.open :
        ref.kind === "accordion" ? status.accordion === ref.label :
        matches;
      const conditions = placed.panels[i]?.conditions ?? placed.conditions.filter(c => c.key === "open when");
      visit(panel, local, path, child, { owner: placed, active: canExpand && active, conditions }, display, replacedBy);
    }
  }

  const nested = new Set(contained.get(index));
  for (const id of controlledPanelLayoutIdsFor(result.elements, index)) nested.add(id);
  const roots = rootLayoutGroups(groups, nested);
  for (const root of roots) visit(root, index, []);
  if (!roots.length) for (const element of result.elements) withPanels(element, index, []);
  // Targetless dialogs and notifications are rendered as separate fragments.
  // Keep their bindings and conditions, including those of dialog buttons.
  for (const display of view.displayEffects) {
    if (display.target || !display.element) continue;
    const element = elements.get(display.element);
    if (element?.type === "Dialog" || element?.type === "Toast") {
      place(element, [], undefined, display, undefined, undefined, previewOverlays);
    }
  }
  return { view, placements, previewOverlays, hosts, layoutPaths };
}
