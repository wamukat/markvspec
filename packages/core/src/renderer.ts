import { layoutContext, placementViewports } from "./repeated-placement.js";
import { resolveDisplayMatchForPreview } from "./display-match.js";
import { documentDisplayPlan, resolveDisplayMessageReference } from "./display-effect.js";
import { resolveDisplayState } from "./display-state.js";
import { formGroupLayoutTargets } from "./form-group-scope.js";
import { defaultViewValues } from "./display-references.js";
import { actionMarkerOwnerKey, documentPreviewContext } from "./model-paths.js";
import { ruleVisibility, isPreviewEvaluableCondition } from "./preview-condition.js";
import { isLocalId, isPresentationPanelId } from "./ids.js";
import { messagesForLocale } from "./renderer-messages.js";
import { cssClass, escapeHtml, isActiveCondition, isShownForCondition, renderMarker } from "./renderer-shared.js";
import { actionAppliesToState } from "./action-applicability.js";
import { propertyFirstString, propertyString, stringProperty } from "./property-accessor.js";
import { renderElement } from "./element-renderer.js";
import type { ElementControlledPanelKind, ElementControlledPanelRenderContext, ElementRenderContext } from "./element-renderer.js";
import {
  layoutConditionValues,
  layoutDisplaySettings
} from "./layout-domain.js";
import {
  containedLayoutIdsFor,
  layoutRenderKey,
  mapSlotContentsByName,
  resolveSlotContent,
  rootLayoutGroups,
  slotContentLayoutPlan,
  slotDefaultId,
  type SlotContentsByName
} from "./renderer-slot-orchestration.js";
import type {
  MarkVSpecAction,
  MarkVSpecDisplayEffect,
  MarkVSpecElement,
  MarkVSpecFormGroup,
  MarkVSpecLayoutGroup,
  MarkVSpecLayoutItem,
  MarkVSpecParseResult,
  MarkVSpecRenderOptions,
  MarkVSpecSampleRow
} from "./types.js";

function prepareRender(result: MarkVSpecParseResult, options: MarkVSpecRenderOptions) {
  const activeState = options.state ?? options.snapshot?.state ?? resolveDisplayState(result)?.name;
  const activeViewport = resolveViewport(result, options.viewport);
  const stateNames = new Set(result.states.map(state => state.name));
  const routeValues = { ...routeValuesFromScreenRoute(result.screen.route), ...options.routeValues };
  const renderOptions = {
    ...options, routeValues,
    ruleVisibility: ruleVisibility(result, activeState, options.snapshot),
    viewValues: options.viewValues ?? defaultViewValues(result)
  };
  const context = {
    result, routeValues, sampleOverrides: options.sampleOverrides ?? {},
    slotContentsByName: mapSlotContentsByName(result.slotContents),
    elementById: new Map(result.elements.map(element => [element.id, element])),
    actionMarkersByElementId: mapActionMarkersByElementId(result.actions, result.elements, activeState, renderOptions)
  };
  const layoutGroups = activeViewport ? result.layoutGroups.filter(group => group.viewport === activeViewport) : [];
  return { activeState, activeViewport, stateNames, layoutGroups, context, renderOptions };
}

export function renderMarkVSpecHtml(result: MarkVSpecParseResult, options: MarkVSpecRenderOptions = {}): string {
  const includeStyles = options.includeStyles ?? true;
  const { activeState, stateNames, layoutGroups, context: base, renderOptions } = prepareRender(result, options);
  const context = withElementRendererCallbacks({
    ...base, ...layoutContext(result, layoutGroups),
    nextPlacementId: placementIdSequence(),
    formGroupMarkers: mapFormGroupMarkers(result.formGroups, layoutGroups)
  });
  const { layoutById, slotContentsByName, elementById, actionMarkersByElementId } = context;
  const rootGroups = rootLayoutGroups(layoutGroups, new Set([
    ...context.normallyContainedLayoutIds, ...context.controlledPanelLayoutIds
  ]));
  const renderedBody = rootGroups.length > 0
    ? rootGroups.map((group) => renderLayoutGroup(group, result, layoutById, slotContentsByName, elementById, actionMarkersByElementId, activeState, stateNames, renderOptions, new Set(), context)).join("")
    : result.elements.map((element) => renderElement(element, actionMarkersByElementId, activeState, stateNames, renderOptions, false, context)).join("");
  const isEmpty = renderedBody.trim().length === 0;
  const body = isEmpty ? renderEmptyWireframePlaceholder(result, options) : renderedBody;

  const screenId = result.screen.id ?? "";
  const classes = ["mm-wireframe", isEmpty ? "mm-wireframe-empty" : ""].filter(Boolean).join(" ");
  return `${includeStyles ? renderDefaultStyles() : ""}<div class="${classes}" data-screen="${escapeHtml(screenId)}" data-mm-render-key="${escapeHtml(`screen:${screenId || "unknown"}`)}">${body}</div>`;
}

function renderEmptyWireframePlaceholder(result: MarkVSpecParseResult, options: MarkVSpecRenderOptions): string {
  const message = options.messages?.noVisibleElements ?? messagesForLocale(result.screen.locale).noVisibleElements;
  return `<div class="mm-empty-wireframe" role="note">${escapeHtml(message)}</div>`;
}

/** Resolve authored displays at each actual placement, before serialization.
 * Fragments inherit this view's values and parent restrictions. The same
 * commands must not recursively replace their own payload. */
export function documentDisplayRenderer(
  result: MarkVSpecParseResult, effects: readonly MarkVSpecDisplayEffect[] | undefined, options: MarkVSpecRenderOptions,
  traceEffects = false
): MarkVSpecRenderOptions["renderDisplay"] {
  if (!effects?.length) return undefined;
  // A scenario may refer to the same branch more than once. Give each
  // occurrence its own identity when tracing the final drawing.
  const commands = traceEffects ? effects.map(effect => ({ ...effect })) : effects;
  const { replacements, errors, layoutFragment } = documentDisplayPlan(result, commands);
  const matches = new Map<MarkVSpecDisplayEffect, { layout: MarkVSpecLayoutGroup; rows: Set<MarkVSpecSampleRow> }>();
  const viewport = resolveViewport(result, options.viewport);
  if (viewport !== undefined) {
    for (const effect of commands) {
      if (effect.matchBy === undefined) continue;
      const match = resolveDisplayMatchForPreview(result, effect, viewport, options);
      if (match) matches.set(effect, {
        layout: match.layout, rows: new Set(match.violations?.flatMap(violation => violation.matchedRows ?? []))
      });
    }
  }
  // Tag the actual insertion, so a later composition pass that removes
  // this wrapper also removes the evidence of the command being rendered.
  function trace(effect: MarkVSpecDisplayEffect, content: string) {
    return traceEffects && content ? ` data-mm-display-index="${commands.indexOf(effect)}"` : "";
  }
  function render(effect: MarkVSpecDisplayEffect, disabled: boolean, field: boolean, slotName?: string) {
    if (effect.message) return renderDisplayMessageContent(result, effect.message, field ? "mm-field-error-message" : "mm-display-message");
    if (!effect.element) return "";
    const key = effect.element.startsWith("L-")
      ? layoutFragment(effect.element, options.viewport, slotName)?.key : `element:${effect.element}`;
    if (!key) return "";
    return renderMarkVSpecHtmlFragment(result, key, {
      ...options, includeStyles: false, fragmentParentDisabled: disabled,
      renderDisplay: undefined, layoutDisplayElements: undefined, fieldErrorDisplays: undefined
    })?.html ?? "";
  }
  return (id, disabled, field, slotName, repeatedField) => {
    if (field) {
      return errors.get(id)?.map(effect => {
        if (effect.matchBy !== undefined) {
          const match = matches.get(effect);
          if (!match || !repeatedField || repeatedField.layout !== match.layout || !match.rows.has(repeatedField.row)) return "";
        }
        const content = render(effect, disabled, true, slotName);
        return content ? `<div class="mm-field-error" data-mm-field-error-for="${escapeHtml(id)}"${trace(effect, content)}>${content}</div>` : "";
      }).join("");
    }
    const effect = replacements.get(id);
    if (!effect) return undefined;
    const element = id.startsWith("E-");
    const marker = element ? `<span class="mm-display-target-marker" data-mm-target-id="${escapeHtml(id)}" aria-hidden="true"></span>` : "";
    const content = render(effect, disabled, false, slotName);
    return `<div class="${element ? "mm-element-wrap " : ""}mm-partial-preview mm-display-preview" data-mm-display-preview="true"${trace(effect, content)}>${marker}${content}</div>`;
  };
}

function renderDisplayMessageContent(result: MarkVSpecParseResult, reference: string, className = "mm-display-message"): string {
  const resolvedReference = resolveDisplayMessageReference(reference, result);
  if (!resolvedReference || resolvedReference.textSummary.length === 0) {
    return "";
  }
  const messages = resolvedReference.textSummary;
  const marker = `<code class="mm-id mm-marker mm-marker-message" data-mm-marker-category="message" data-mm-display-source="${escapeHtml(resolvedReference.sourceId)}">${escapeHtml(resolvedReference.marker)}</code>`;
  const sourceAttr = ` data-mm-display-source="${escapeHtml(resolvedReference.sourceId)}"`;
  return `<div class="${className}"${sourceAttr}>${marker}${messages.map((message) => escapeHtml(message)).join("<br>")}</div>`;
}

export interface MarkVSpecHtmlFragment {
  renderKey: string;
  html: string;
}

export function renderMarkVSpecHtmlFragment(result: MarkVSpecParseResult, renderKey: string, options: MarkVSpecRenderOptions = {}): MarkVSpecHtmlFragment | undefined {
  const elementMatch = /^element:(.+)$/u.exec(renderKey);
  const { activeState, activeViewport, stateNames, layoutGroups, context: base, renderOptions } = prepareRender(result, options);
  const { slotContentsByName, elementById, actionMarkersByElementId } = base;
  // Insertion checks use authored options, before default route and view values.
  options = { ...options, ruleVisibility: renderOptions.ruleVisibility };
  if (elementMatch) {
    const elementId = elementMatch[1];
    const element = result.elements.find((candidate) => candidate.id === elementId);
    if (!element) {
      return undefined;
    }

    return {
      renderKey,
      html: renderElement(element, actionMarkersByElementId, activeState, stateNames, renderOptions,
        options.fragmentParentDisabled, withElementRendererCallbacks({ ...base, ...layoutContext(result, layoutGroups) }))
    };
  }

  const layoutMatch = /^layout:([^:]*):(.+)$/u.exec(renderKey);
  if (layoutMatch) {
    const [, viewport, layoutId] = layoutMatch;
    const layoutGroups = result.layoutGroups.filter((group) => group.viewport === viewport);
    const layout = layoutGroups.find((candidate) => candidate.id === layoutId);
    if (!layout) {
      return undefined;
    }
    return renderFragment(layout, layoutGroups, layoutDepthFor(layoutId, layoutGroups), options.fragmentParentDisabled);
  }

  const slotContentMatch = /^slot-content:([^:]+):([^:]+):(.+)$/u.exec(renderKey);
  if (slotContentMatch) {
    const [, slotName, slotViewport, layoutId] = slotContentMatch;
    const slotContent = resolveSlotContent(slotContentsByName, slotName, slotViewport === "default" ? "" : slotViewport);
    const layout = slotContent?.layoutGroups.find((candidate) => candidate.id === layoutId);
    if (!slotContent || !layout) {
      return undefined;
    }

    // A display inserts a new occurrence at its destination. Only incremental
    // updates to the original slot require a unique existing insertion point.
    const insertionContexts = options.fragmentParentDisabled === undefined
      ? slotInsertionContextsFor(slotName, layoutGroups, activeState, stateNames, options)
      : [{ depth: 0, parentDisabled: options.fragmentParentDisabled }];
    if (insertionContexts.length !== 1) {
      return undefined;
    }
    const [insertionContext] = insertionContexts;
    const depth = insertionContext.depth + layoutDepthFor(layoutId, slotContent.layoutGroups);
    return renderFragment(layout, slotContent.layoutGroups, depth, insertionContext.parentDisabled, {
      slotName,
      slotRenderViewport: slotViewport,
      slotViewport: slotViewport === "default" ? activeViewport : slotViewport
    });
  }

  function renderFragment(
    layout: MarkVSpecLayoutGroup, groups: MarkVSpecLayoutGroup[], depth: number, disabled?: boolean,
    slot?: Pick<RenderContext, "slotName" | "slotRenderViewport" | "slotViewport">
  ): MarkVSpecHtmlFragment {
    const context = withElementRendererCallbacks({
      ...base, ...layoutContext(result, groups), ...slot,
      formGroupMarkers: mapFormGroupMarkers(result.formGroups, groups)
    });
    return {
      renderKey,
      html: renderLayoutGroup(layout, result, context.layoutById, slotContentsByName, elementById,
        actionMarkersByElementId, activeState, stateNames, renderOptions, new Set(), context,
        disabled, slot ? renderKey : undefined, depth)
    };
  }

  const slotDefaultMatch = /^slot-default:([^:]+):([^:]+):(.+)$/u.exec(renderKey);
  if (slotDefaultMatch) {
    const [, slotName, slotViewport, defaultId] = slotDefaultMatch;
    const layoutById = new Map(layoutGroups.map(group => [group.id, group]));
    const insertionContexts = slotInsertionContextsFor(slotName, layoutGroups, activeState, stateNames, options);
    if (insertionContexts.length !== 1) {
      return undefined;
    }

    const [insertionContext] = insertionContexts;
    const context = withElementRendererCallbacks({
      ...base, layoutById,
      formGroupMarkers: mapFormGroupMarkers(result.formGroups, layoutGroups),
      slotViewport: slotViewport === "default" ? activeViewport : slotViewport
    });
    const defaultHtml = renderSlotDefault(slotName, slotViewport === "default" ? activeViewport ?? "" : slotViewport, result, layoutById, slotContentsByName, elementById, actionMarkersByElementId, activeState, stateNames, renderOptions, insertionContext.parentDisabled, context, insertionContext.depth);
    if (!defaultHtml || slotDefaultId(result, slotName) !== defaultId) {
      return undefined;
    }
    return { renderKey, html: defaultHtml };
  }

  return undefined;
}

export function renderMarkVSpecHtmlFragments(result: MarkVSpecParseResult, renderKeys: string[], options: MarkVSpecRenderOptions = {}): MarkVSpecHtmlFragment[] {
  return renderKeys
    .map((renderKey) => renderMarkVSpecHtmlFragment(result, renderKey, options))
    .filter((fragment): fragment is MarkVSpecHtmlFragment => fragment !== undefined);
}

interface ActionMarkerReference {
  id: string;
  marker: string;
}

interface RenderContext extends ElementRenderContext {
  sampleOverrides: Record<string, MarkVSpecParseResult["previewScenarios"][number]["samples"][number]>;
  routeValues: Record<string, string>;
  layoutById?: Map<string, MarkVSpecLayoutGroup>;
  slotContentsByName?: SlotContentsByName;
  elementById?: Map<string, MarkVSpecElement>;
  actionMarkersByElementId?: Map<string, ActionMarkerReference[]>;
  formGroupMarkers?: Map<MarkVSpecLayoutGroup, FormGroupMarkerReference[]>;
  normallyContainedLayoutIds?: ReadonlySet<string>;
  controlledPanelLayoutIds?: ReadonlySet<string>;
  suppressMarkers?: boolean;
  slotName?: string;
  slotRenderViewport?: string;
  slotViewport?: string;
}

function placementIdSequence(): () => number {
  let next = 0;
  return () => next++;
}

interface FormGroupMarkerReference {
  id: string;
  marker?: string;
}

type WireframeSpacingKind = "margin" | "padding" | "gap";

function withElementRendererCallbacks<T extends RenderContext>(context: T): T {
  const controlledPanelContext = controlledPanelRenderContext(context);
  return {
    ...context,
    controlledPanelContext,
    renderControlledPanelLayout
  };
}

function controlledPanelRenderContext(context: RenderContext): ElementControlledPanelRenderContext | undefined {
  if (!context.result || !context.layoutById || !context.slotContentsByName || !context.elementById || !context.actionMarkersByElementId) {
    return undefined;
  }

  return {
    ...context,
    result: context.result,
    layoutById: context.layoutById,
    slotContentsByName: context.slotContentsByName,
    elementById: context.elementById,
    actionMarkersByElementId: context.actionMarkersByElementId
  };
}

export function resolveViewport(result: MarkVSpecParseResult, requestedViewport: string | undefined): string | undefined {
  const viewports = layoutViewports(result);
  if (requestedViewport && viewports.includes(requestedViewport)) {
    return requestedViewport;
  }

  return viewports[0];
}

export function layoutViewports(result: MarkVSpecParseResult): string[] {
  return placementViewports(result);
}

function renderLayoutGroup(
  group: MarkVSpecLayoutGroup,
  result: MarkVSpecParseResult,
  layoutById: Map<string, MarkVSpecLayoutGroup>,
  slotContentsByName: SlotContentsByName,
  elementById: Map<string, MarkVSpecElement>,
  actionMarkersByElementId: Map<string, ActionMarkerReference[]>,
  activeState: string | undefined,
  stateNames: Set<string>,
  options: MarkVSpecRenderOptions,
  visited: ReadonlySet<MarkVSpecLayoutGroup>,
  context: RenderContext,
  parentDisabled = false,
  renderKeyOverride?: string,
  depth = 0
): string {
  if (!options.includeConditionalContent && !isLayoutVisible(group, activeState, stateNames, options)) {
    return "";
  }

  if (group.repeat) {
    const owner = documentPreviewContext(group, activeState, stateNames, options);
    const rows = owner.options.sampleOverrides?.[group.id]?.rows;
    if (rows === undefined) {
      const message = options.messages?.repeatRowsUnevaluated ?? messagesForLocale(result.screen.locale).repeatRowsUnevaluated;
      return `<div class="mm-repeat-status" role="note" data-mm-id="${escapeHtml(group.id)}">${escapeHtml(group.name || group.id)} ${escapeHtml(message)}</div>`;
    }
    // A second repeat at the same document placement is diagnosed by the validator.
    if (context.repeatRow !== undefined) return "";
    const nextPlacementId = context.nextPlacementId ?? placementIdSequence();
    return rows.rows.map((row) => renderLayoutGroupOnce(
      group, result, layoutById, slotContentsByName, elementById, actionMarkersByElementId,
      activeState, stateNames, options, visited,
      withElementRendererCallbacks({ ...context, repeatRow: row, repeatLayout: group, repeatedPlacement: nextPlacementId, nextPlacementId }),
      parentDisabled, renderKeyOverride, depth
    )).join("");
  }

  return renderLayoutGroupOnce(group, result, layoutById, slotContentsByName, elementById, actionMarkersByElementId, activeState, stateNames, options, visited, context, parentDisabled, renderKeyOverride, depth);
}

function renderLayoutGroupOnce(
  group: MarkVSpecLayoutGroup,
  result: MarkVSpecParseResult,
  layoutById: Map<string, MarkVSpecLayoutGroup>,
  slotContentsByName: SlotContentsByName,
  elementById: Map<string, MarkVSpecElement>,
  actionMarkersByElementId: Map<string, ActionMarkerReference[]>,
  activeState: string | undefined,
  stateNames: Set<string>,
  options: MarkVSpecRenderOptions,
  visited: ReadonlySet<MarkVSpecLayoutGroup>,
  context: RenderContext,
  parentDisabled = false,
  renderKeyOverride?: string,
  depth = 0
): string {

  if (visited.has(group)) {
    return `<div class="mm-render-warning" data-mm-id="${escapeHtml(group.id)}">Layout cycle skipped: ${escapeHtml(group.id)}</div>`;
  }

  const nextVisited = new Set(visited);
  nextVisited.add(group);
  const kind = group.kind ?? "stack";
  const presentationPanel = isPresentationPanelId(group.id);
  const settings = layoutDisplaySettings(group);
  const classes = [
    "mm-layout",
    presentationPanel ? "mm-layout-presentation" : "",
    cssClass("mm-layout", kind),
    kind === "row" && settings.wrap === false ? "mm-layout-nowrap" : "",
    settings.align ? cssClass("mm-align", settings.align) : "",
    settings.justify ? cssClass("mm-justify", settings.justify) : "",
    settings.gap ? cssClass("mm-gap", settings.gap) : "",
    settings.variant ? cssClass("mm-variant", settings.variant) : "",
    settings.overlay ? "mm-layout-overlay" : "",
    settings.overlay ? cssClass("mm-layout-overlay", settings.overlay) : "",
    isLayoutDisabled(group, activeState, stateNames, options) ? "mm-layout-disabled" : "",
    isLayoutSelected(group, activeState, stateNames, options) ? "mm-layout-selected" : "",
    isLayoutActive(group, activeState, stateNames, options) ? "mm-layout-active" : "",
    layoutDepthClass(depth)
  ].filter(Boolean).join(" ");
  const depthStyle = layoutDepthStyle(depth);
  const styleAttribute = depthStyle ? ` style="${escapeHtml(depthStyle)}"` : "";
  const childDisabled = parentDisabled || isLayoutDisabled(group, activeState, stateNames, options);

  // Replace only this view's children, keeping normal visibility, disabled
  // propagation, markers and cycle protection for the injected element.
  const replacement = options.layoutDisplayElements?.get(group.id);
  const contentGroup: MarkVSpecLayoutGroup = replacement
    ? { ...group, partial: undefined, items: [{ type: "contains", targetId: replacement, location: group.location, raw: replacement }] }
    : group;
  const injected = options.renderDisplay?.(group.id, childDisabled, false, context.slotName);
  const partial = injected ?? (contentGroup.partial && options.renderPartial?.(contentGroup.partial, documentPreviewContext(group, activeState, stateNames, options).activeState, group.viewport || context.slotViewport || options.viewport, group.id));
  const children = partial ?? renderLayoutGroupChildren(
    contentGroup,
    layoutById,
    slotContentsByName,
    elementById,
    actionMarkersByElementId,
    kind,
    activeState,
    stateNames,
    options,
    nextVisited,
    childDisabled,
    {
      ...context,
      visitedLayouts: nextVisited,
      controlledPanelContext: context.controlledPanelContext && { ...context.controlledPanelContext, visitedLayouts: nextVisited }
    },
    result,
    depth
  );
  const placeholder = children ? "" : `<div class="mm-layout-placeholder">${escapeHtml(group.name || group.id)}</div>`;
  const marker = context.suppressMarkers || (group.documentRole === "template" && !options.showTemplateMarkers) || presentationPanel ? "" : [
    renderMarker(group.id, propertyString(group, "marker"), "layout", options),
    ...(context.formGroupMarkers?.get(group) ?? []).map((formGroupMarker) => renderMarker(formGroupMarker.id, formGroupMarker.marker, "form-group", options))
  ].join("");
  const renderKey = renderKeyOverride ?? layoutRenderKey(group, context);
  const placement = renderPlacementAttribute(context);
  // A display fragment can itself contain a fresh instance of this host.
  const replaced = injected === undefined ? "" : ' data-mm-display-replaced="true"';

  return `<!--mm-render-key:${escapeHtml(renderKey)}--><section class="${classes}"${styleAttribute} data-mm-id="${escapeHtml(group.id)}" data-mm-render-key="${escapeHtml(renderKey)}"${placement}${replaced}>${marker}${children || placeholder}</section>`;
}

function renderLayoutGroupChildren(
  group: MarkVSpecLayoutGroup,
  layoutById: Map<string, MarkVSpecLayoutGroup>,
  slotContentsByName: SlotContentsByName,
  elementById: Map<string, MarkVSpecElement>,
  actionMarkersByElementId: Map<string, ActionMarkerReference[]>,
  kind: string,
  activeState: string | undefined,
  stateNames: Set<string>,
  options: MarkVSpecRenderOptions,
  visited: ReadonlySet<MarkVSpecLayoutGroup>,
  childDisabled: boolean,
  context: RenderContext,
  result: MarkVSpecParseResult,
  depth: number
): string {
  return group.items.map((item) => {
    if (item.type === "contains") {
      const childLayout = layoutById.get(item.targetId);
      if (childLayout) {
        return renderLayoutGroup(childLayout, result, layoutById, slotContentsByName, elementById, actionMarkersByElementId, activeState, stateNames, options, visited, context, childDisabled, undefined, depth + 1);
      }

      const element = elementById.get(item.targetId);
      return element ? renderElement(element, actionMarkersByElementId, activeState, stateNames, options, childDisabled, context) : "";
    }

    if (item.type === "field") {
      const element = elementById.get(item.elementId);
      if (!element) {
        return "";
      }

      return renderField(item, element, actionMarkersByElementId, kind, activeState, stateNames, options, childDisabled, context);
    }

    if (item.type === "slot") {
      return renderSlot(item.name, group.viewport || context.slotViewport || "", result, layoutById, slotContentsByName, elementById, actionMarkersByElementId, activeState, stateNames, options, childDisabled, context, depth + 1, visited);
    }

    return "";
  }).join("");

}

function layoutDepthFor(layoutId: string, layoutGroups: MarkVSpecLayoutGroup[]): number {
  const layoutById = new Map(layoutGroups.map((group) => [group.id, group]));
  const containedLayoutIds = containedLayoutIdsFor(layoutGroups, layoutById);
  const rootGroups = rootLayoutGroups(layoutGroups, containedLayoutIds);
  const depths = new Map<string, number>();
  const visit = (group: MarkVSpecLayoutGroup, depth: number, path: Set<string>) => {
    const existingDepth = depths.get(group.id);
    if (existingDepth !== undefined && existingDepth <= depth) {
      return;
    }
    depths.set(group.id, depth);
    if (path.has(group.id)) {
      return;
    }

    const nextPath = new Set(path);
    nextPath.add(group.id);
    for (const item of group.items) {
      if (item.type !== "contains") {
        continue;
      }
      const child = layoutById.get(item.targetId);
      if (child) {
        visit(child, depth + 1, nextPath);
      }
    }
  };

  for (const group of rootGroups) {
    visit(group, 0, new Set());
  }

  return depths.get(layoutId) ?? 0;
}

function slotInsertionContextsFor(
  slotName: string,
  layoutGroups: MarkVSpecLayoutGroup[],
  activeState: string | undefined,
  stateNames: Set<string>,
  options: MarkVSpecRenderOptions
): Array<{ depth: number; parentDisabled: boolean }> {
  const layoutById = new Map(layoutGroups.map((group) => [group.id, group]));
  const containedLayoutIds = containedLayoutIdsFor(layoutGroups, layoutById);
  const rootGroups = rootLayoutGroups(layoutGroups, containedLayoutIds);
  const contexts: Array<{ depth: number; parentDisabled: boolean }> = [];
  const visit = (group: MarkVSpecLayoutGroup, depth: number, parentDisabled: boolean, path: Set<string>) => {
    if (!options.includeConditionalContent && !isLayoutVisible(group, activeState, stateNames, options)) {
      return;
    }
    if (path.has(group.id)) {
      return;
    }

    const childDisabled = parentDisabled || isLayoutDisabled(group, activeState, stateNames, options);
    for (const item of group.items) {
      if (item.type === "slot" && item.name === slotName) {
        contexts.push({ depth: depth + 1, parentDisabled: childDisabled });
      }

      if (item.type === "contains") {
        const child = layoutById.get(item.targetId);
        if (child) {
          const nextPath = new Set(path);
          nextPath.add(group.id);
          visit(child, depth + 1, childDisabled, nextPath);
        }
      }
    }
  };

  for (const group of rootGroups) {
    visit(group, 0, false, new Set());
  }

  return contexts;
}

function layoutDepthClass(depth: number): string {
  if (depth <= 0) {
    return "";
  }
  return depth >= 3 ? "mm-layout-depth-deep" : `mm-layout-depth-${Math.max(0, depth)}`;
}

function scaleWireframeSpacing(value: number, depth: number, kind: WireframeSpacingKind): number {
  const normalizedDepth = Math.max(0, depth);
  const scales: Record<WireframeSpacingKind, number[]> = {
    margin: [1, 0.6, 0.4, 0.25],
    padding: [1, 0.85, 0.7, 0.6],
    gap: [1, 0.75, 0.6, 0.5]
  };
  const scale = scales[kind][Math.min(normalizedDepth, 3)] ?? 1;
  const minimum = value > 0 ? 1 : 0;
  return Math.max(minimum, Math.round(value * scale));
}

function layoutDepthStyle(depth: number): string {
  if (depth <= 0) {
    return "";
  }

  return [
    `--mm-layout-margin-block:${scaleWireframeSpacing(10, depth, "margin")}px`,
    `--mm-layout-padding:${scaleWireframeSpacing(14, depth, "padding")}px`,
    `--mm-gap-xs:${scaleWireframeSpacing(4, depth, "gap")}px`,
    `--mm-gap-sm:${scaleWireframeSpacing(8, depth, "gap")}px`,
    `--mm-gap-md:${scaleWireframeSpacing(12, depth, "gap")}px`,
    `--mm-gap-lg:${scaleWireframeSpacing(16, depth, "gap")}px`,
    `--mm-gap-xl:${scaleWireframeSpacing(24, depth, "gap")}px`
  ].join(";");
}

function renderField(
  item: Extract<MarkVSpecLayoutItem, { type: "field" }>,
  element: MarkVSpecElement,
  actionMarkersByElementId: Map<string, ActionMarkerReference[]>,
  layoutKind: string,
  activeState: string | undefined,
  stateNames: Set<string>,
  options: MarkVSpecRenderOptions,
  forceDisabled: boolean,
  context: RenderContext
): string {
  const fieldKind = layoutKind === "grid" ? "grid" : layoutKind === "stack" ? "stack" : "row";
  return `<div class="mm-field ${cssClass("mm-field", fieldKind)}"><label class="mm-field-label">${escapeHtml(item.label)}</label>${renderElement(element, actionMarkersByElementId, activeState, stateNames, options, forceDisabled, context)}</div>`;
}

function renderSlot(
  name: string,
  viewport: string,
  result: MarkVSpecParseResult,
  currentLayoutById: Map<string, MarkVSpecLayoutGroup>,
  slotContentsByName: SlotContentsByName,
  elementById: Map<string, MarkVSpecElement>,
  actionMarkersByElementId: Map<string, ActionMarkerReference[]>,
  activeState: string | undefined,
  stateNames: Set<string>,
  options: MarkVSpecRenderOptions,
  parentDisabled: boolean,
  context: RenderContext,
  depth: number,
  visited: ReadonlySet<MarkVSpecLayoutGroup>
): string {
  const slotContent = resolveSlotContent(slotContentsByName, name, viewport);
  if (!slotContent || slotContent.layoutGroups.length === 0) {
    const defaultHtml = renderSlotDefault(name, viewport, result, currentLayoutById, slotContentsByName, elementById, actionMarkersByElementId, activeState, stateNames, options, parentDisabled, context, depth, visited);
    if (defaultHtml) {
      return defaultHtml;
    }
    const renderKey = `slot:${name}`;
    return `<!--mm-render-key:${escapeHtml(renderKey)}--><div class="mm-slot-placeholder" data-mm-slot="${escapeHtml(name)}" data-mm-render-key="${escapeHtml(renderKey)}"${renderPlacementAttribute(context)}>Slot: ${escapeHtml(name)}</div>`;
  }

  const slotPlan = slotContentLayoutPlan(slotContent, result.elements);
  const slotContext = withElementRendererCallbacks({
    ...context,
    repeatRow: undefined,
    repeatLayout: undefined,
    result,
    layoutById: slotPlan.layoutById,
    slotContentsByName,
    elementById,
    actionMarkersByElementId,
    formGroupMarkers: mapFormGroupMarkers(result.formGroups, slotContent.layoutGroups),
    normallyContainedLayoutIds: slotPlan.normallyContainedLayoutIds,
    controlledPanelLayoutIds: slotPlan.controlledPanelLayoutIds,
    slotName: name,
    slotRenderViewport: slotContent.viewport ?? "default",
    slotViewport: viewport
  });
  return slotPlan.rootGroups
    .map((group) => renderLayoutGroup(
      group,
      result,
      slotPlan.layoutById,
      slotContentsByName,
      elementById,
      actionMarkersByElementId,
      activeState,
      stateNames,
      options,
      visited,
      slotContext,
      parentDisabled,
      layoutRenderKey(group, slotContext),
      depth
    ))
    .join("");
}

function renderSlotDefault(
  name: string,
  viewport: string,
  result: MarkVSpecParseResult,
  layoutById: Map<string, MarkVSpecLayoutGroup>,
  slotContentsByName: SlotContentsByName,
  elementById: Map<string, MarkVSpecElement>,
  actionMarkersByElementId: Map<string, ActionMarkerReference[]>,
  activeState: string | undefined,
  stateNames: Set<string>,
  options: MarkVSpecRenderOptions,
  parentDisabled: boolean,
  context: RenderContext,
  depth: number,
  visited: ReadonlySet<MarkVSpecLayoutGroup> = new Set()
): string {
  const defaultId = slotDefaultId(result, name);
  if (!defaultId) {
    return "";
  }

  const renderKey = `slot-default:${name}:${viewport || "default"}:${defaultId}`;
  const placement = renderPlacementAttribute(context);
  const label = `<div class="mm-slot-default-label">Default: ${escapeHtml(defaultId)}</div>`;
  const defaultContext = withElementRendererCallbacks({
    ...context,
    result,
    layoutById,
    slotContentsByName,
    elementById,
    actionMarkersByElementId,
    slotName: name,
    slotRenderViewport: "default",
    slotViewport: viewport
  });

  const layout = layoutById.get(defaultId);
  if (layout) {
    return `<!--mm-render-key:${escapeHtml(renderKey)}--><div class="mm-slot-default" data-mm-slot="${escapeHtml(name)}" data-mm-slot-default="${escapeHtml(defaultId)}" data-mm-render-key="${escapeHtml(renderKey)}"${placement}>${label}${renderLayoutGroup(layout, result, layoutById, slotContentsByName, elementById, actionMarkersByElementId, activeState, stateNames, options, visited, defaultContext, parentDisabled, renderKey, depth)}</div>`;
  }

  const element = elementById.get(defaultId);
  if (element) {
    return `<!--mm-render-key:${escapeHtml(renderKey)}--><div class="mm-slot-default" data-mm-slot="${escapeHtml(name)}" data-mm-slot-default="${escapeHtml(defaultId)}" data-mm-render-key="${escapeHtml(renderKey)}"${placement}>${label}${renderElement(element, actionMarkersByElementId, activeState, stateNames, options, parentDisabled, defaultContext)}</div>`;
  }

  return "";
}

function renderPlacementAttribute(context: RenderContext): string {
  return context.repeatedPlacement ? ` data-mm-placement="${context.repeatedPlacement()}"` : "";
}

export function isLayoutVisible(group: MarkVSpecLayoutGroup, activeState: string | undefined, stateNames: Set<string>, options: MarkVSpecRenderOptions): boolean {
  ({ activeState, stateNames, options } = documentPreviewContext(group, activeState, stateNames, options));
  const visibleWhen = layoutConditionValues(group, "visible when");
  if (visibleWhen.length > 0 && !visibleWhen.some((condition) => isShownForCondition(condition, activeState, stateNames, options))) {
    return false;
  }

  const hiddenWhen = layoutConditionValues(group, "hidden when");
  if (hiddenWhen.some((condition) => isActiveCondition(condition, activeState, stateNames, options))) {
    return false;
  }

  return true;
}

function renderControlledPanelLayout(
  panelId: string,
  activeState: string | undefined,
  stateNames: Set<string>,
  options: MarkVSpecRenderOptions,
  parentDisabled: boolean,
  context: ElementControlledPanelRenderContext,
  kind: ElementControlledPanelKind
): string {
  if (context.normallyContainedLayoutIds?.has(panelId)) {
    return "";
  }
  const result = context.result;
  const layoutById = context.layoutById;
  const slotContentsByName = context.slotContentsByName;
  const elementById = context.elementById;
  const actionMarkersByElementId = context.actionMarkersByElementId;
  if (!result || !layoutById || !slotContentsByName || !elementById || !actionMarkersByElementId) {
    return "";
  }
  const layout = layoutById.get(panelId);
  if (!layout) {
    return "";
  }
  const panelContext = {
    ...context,
    suppressMarkers: context.suppressMarkers
  };
  return `<div class="mm-controlled-panel mm-controlled-panel-${kind}" data-mm-controlled-panel="${escapeHtml(panelId)}">${renderLayoutGroup(layout, result, layoutById, slotContentsByName, elementById, actionMarkersByElementId, activeState, stateNames, options, context.visitedLayouts ?? new Set(), panelContext, parentDisabled, undefined, 1)}</div>`;
}

function isLayoutDisabled(group: MarkVSpecLayoutGroup, activeState: string | undefined, stateNames: Set<string>, options: MarkVSpecRenderOptions): boolean {
  ({ activeState, stateNames, options } = documentPreviewContext(group, activeState, stateNames, options));
  const disabledWhen = layoutConditionValues(group, "disabled when");
  if (disabledWhen.some((condition) => isActiveCondition(condition, activeState, stateNames, options))) {
    return true;
  }
  const enabledWhen = layoutConditionValues(group, "enabled when");
  const evaluableEnabledWhen = enabledWhen.filter((condition) => isPreviewEvaluableCondition(condition, stateNames));
  return evaluableEnabledWhen.length > 0 && !evaluableEnabledWhen.some((condition) => isActiveCondition(condition, activeState, stateNames, options));
}

function isLayoutSelected(group: MarkVSpecLayoutGroup, activeState: string | undefined, stateNames: Set<string>, options: MarkVSpecRenderOptions): boolean {
  ({ activeState, stateNames, options } = documentPreviewContext(group, activeState, stateNames, options));
  return layoutConditionValues(group, "selected when").some((condition) => isActiveCondition(condition, activeState, stateNames, options));
}

function isLayoutActive(group: MarkVSpecLayoutGroup, activeState: string | undefined, stateNames: Set<string>, options: MarkVSpecRenderOptions): boolean {
  ({ activeState, stateNames, options } = documentPreviewContext(group, activeState, stateNames, options));
  return layoutConditionValues(group, "active when").some((condition) => isActiveCondition(condition, activeState, stateNames, options));
}

export function routeValuesFromScreenRoute(route: string | undefined): Record<string, string> {
  if (!route) {
    return {};
  }
  const hashIndex = route.indexOf("#");
  if (hashIndex === -1) {
    return {};
  }
  const hash = route.slice(hashIndex + 1).trim().replace(/^#/u, "");
  return hash ? { hash } : {};
}

function mapActionMarkersByElementId(
  actions: MarkVSpecAction[],
  elements: MarkVSpecElement[],
  activeState: string | undefined,
  options: MarkVSpecRenderOptions
): Map<string, ActionMarkerReference[]> {
  const markersByElementId = new Map<string, ActionMarkerReference[]>();
  const availableActions = actions.filter((action) => {
    const template = action.documentRole === "template";
    return (!template || options.showTemplateMarkers)
      && actionMarkerAppliesToState(action, template && options.templatePreview ? options.templatePreview.state : activeState);
  });
  const actionsByOwner = new Map(availableActions.map(action => [actionMarkerOwnerKey(action.id, action.documentRole), action]));

  const mark = (elementId: string, action: MarkVSpecAction) => {
    const key = actionMarkerOwnerKey(elementId, action.documentRole);
    const existing = markersByElementId.get(key) ?? [];
    if (existing.some(marker => marker.id === action.id)) return;
    existing.push({ id: action.id, marker: propertyString(action, "marker") || action.id });
    markersByElementId.set(key, existing);
  };
  for (const action of availableActions) {
    if (action.trigger) mark(action.trigger.elementId, action);
    const actionElement = action.properties["element"];
    if (actionElement && isLocalId(actionElement)) mark(actionElement, action);
  }
  for (const element of elements) {
    const actionId = stringProperty(element, "action");
    const action = actionsByOwner.get(actionMarkerOwnerKey(actionId, element.documentRole));
    if (action) mark(element.id, action);
  }
  return markersByElementId;
}

function actionMarkerAppliesToState(action: MarkVSpecAction, activeState: string | undefined): boolean {
  return actionAppliesToState(action, activeState, { unscoped: "always" });
}

function mapFormGroupMarkers(
  formGroups: MarkVSpecFormGroup[],
  layoutGroups: MarkVSpecLayoutGroup[]
): Map<MarkVSpecLayoutGroup, FormGroupMarkerReference[]> {
  const markersByLayout = new Map<MarkVSpecLayoutGroup, FormGroupMarkerReference[]>();
  for (const [formGroup, layout] of formGroupLayoutTargets(formGroups, layoutGroups)) {
    const markers = markersByLayout.get(layout) ?? [];
    markers.push({ id: formGroup.id, marker: propertyFirstString(formGroup, "marker") });
    markersByLayout.set(layout, markers);
  }
  return markersByLayout;
}

export function renderDefaultStyles(): string {
  return `<style>
.mm-wireframe{box-sizing:border-box;color:#1f2937;font-family:system-ui,-apple-system,BlinkMacSystemFont,"Segoe UI",sans-serif;line-height:1.4;max-width:760px;padding:24px;position:relative}
.mm-wireframe *{box-sizing:border-box}
.mm-wireframe-empty{max-width:100%;min-width:0;width:100%}
.mm-empty-wireframe{align-items:center;background:#f8fafc;border:1px dashed #cbd5e1;border-radius:6px;color:#64748b;display:flex;font-size:13px;font-weight:600;justify-content:center;min-height:96px;padding:18px;text-align:center;width:100%}
.mm-layout{border:1px solid #d1d5db;border-radius:6px;margin:var(--mm-layout-margin-block,10px) 0;max-width:100%;overflow-wrap:anywhere;padding:var(--mm-layout-padding,14px);position:relative}
.mm-layout-presentation{border:0;margin:0;padding:0}
.mm-layout-depth-1{border-color:#cbd5e1;border-style:dashed}
.mm-layout-depth-2{border-color:#d7dde7;border-style:dotted}
.mm-layout-depth-deep{background:rgba(248,250,252,.55);border-color:#e2e8f0;border-style:dotted}
.mm-layout-stack{display:flex;flex-direction:column}
.mm-layout-row{align-items:center;display:flex;flex-direction:row;flex-wrap:wrap}
.mm-layout-row.mm-layout-nowrap{flex-wrap:nowrap}
/* Measure each column at its breakable width, regardless of the layouts inside it.
   A short column stops growing at its natural width; longer siblings get the rest. */
.mm-layout-row > :is(.mm-layout-row,.mm-layout-stack,.mm-layout-grid){flex:1 1 min-content;max-width:fit-content;min-width:0}
/* An inline width sets the column's flex basis. Match width declarations only. */
.mm-layout-row > :is(.mm-layout-row,.mm-layout-stack,.mm-layout-grid):is([style^="width:"],[style*=";width:"],[style*="; width:"]){flex:0 1 auto;max-width:100%}
.mm-layout-nowrap > :is(.mm-layout,.mm-element-wrap,.mm-field-row){min-width:0}
.mm-layout-grid{display:grid;grid-template-columns:minmax(0,max-content) minmax(0,1fr)}
.mm-layout-inline{align-items:center;display:inline-flex}
.mm-layout-disabled{opacity:.72}
.mm-layout-selected{border-color:#475569}
.mm-layout-active{box-shadow:inset 0 0 0 1px #475569}
.mm-layout-overlay{align-items:center;background:rgba(249,250,251,.82);border-color:#d1d5db;border-style:dashed;display:flex;justify-content:center;margin:0;z-index:4}
.mm-layout-overlay-area{inset:0;position:absolute}
.mm-layout-overlay-screen{inset:0;position:fixed;z-index:10}
.mm-layout-placeholder{align-items:center;background:#f9fafb;border:1px dashed #cbd5e1;border-radius:4px;color:#64748b;display:flex;font-size:12px;font-weight:600;justify-content:center;min-height:44px;padding:8px;text-align:center;width:100%}
.mm-align-center{align-items:center}
.mm-align-end{align-items:flex-end}
.mm-align-start{align-items:flex-start}
.mm-align-stretch{align-items:stretch}
.mm-justify-center{justify-content:center}
.mm-justify-end{justify-content:flex-end}
.mm-justify-between{justify-content:space-between}
.mm-justify-around{justify-content:space-around}
.mm-gap-xs{gap:var(--mm-gap-xs,4px)}.mm-gap-sm{gap:var(--mm-gap-sm,8px)}.mm-gap-md{gap:var(--mm-gap-md,12px)}.mm-gap-lg{gap:var(--mm-gap-lg,16px)}.mm-gap-xl{gap:var(--mm-gap-xl,24px)}
.mm-field{gap:8px;width:100%}
.mm-field-row{align-items:center;display:flex;flex-direction:row;flex-wrap:wrap}
.mm-layout-row > .mm-field-row{flex:0 1 auto;max-width:100%;width:auto}
.mm-field-stack{align-items:flex-start;display:flex;flex-direction:column}
.mm-field-grid{display:contents}
.mm-field-label{color:#374151;min-width:0}
.mm-field-row .mm-field-label{flex:0 1 120px}
.mm-field-error{color:#b91c1c;font-size:12px;font-weight:600;line-height:1.35;margin-top:4px;max-width:min(320px,100%)}
.mm-field-error-message{white-space:normal}
.mm-display-message{color:#b91c1c;font-size:12px;font-weight:600;line-height:1.35}
.mm-slot-placeholder{align-items:center;background:#f8fafc;border:1px dashed #94a3b8;border-radius:6px;color:#475569;display:flex;font-size:12px;font-weight:600;justify-content:center;margin:3px 0;min-height:88px;padding:14px;text-align:center;width:100%}
.mm-slot-default{border:1px dashed #cbd5e1;border-radius:6px;margin:3px 0;padding:6px;width:100%}
.mm-slot-default-label{color:#64748b;font-size:11px;font-weight:700;line-height:1.2;margin-bottom:4px}
.mm-element{border:1px solid #d1d5db;border-radius:4px;margin:3px 0;min-height:28px;padding:6px 8px}
.mm-element-heading,.mm-element-paragraph,.mm-element-text{border:0;padding:0}
.mm-element-input,.mm-element-textarea,.mm-element-select,.mm-element-multiselect,.mm-element-datepicker,.mm-element-dateinput,.mm-element-timeinput,.mm-element-numberinput{background:white;min-width:0;width:min(220px,100%)}
.mm-element-link{align-items:center;color:#334155;text-decoration:underline;display:inline-flex;line-height:1.2}
.mm-element-textarea{font:inherit;min-height:72px;resize:vertical}
.mm-width-short,.mm-width-medium,.mm-width-long,.mm-width-full{max-width:100%;width:100%}
.mm-element-fileupload,.mm-element-fileinput{align-items:center;background:#fff;display:inline-flex;gap:8px}
.mm-element-fileupload input,.mm-element-fileinput input{max-width:180px}
.mm-file-upload-helper{color:#6b7280;font-size:12px}
.mm-element-checkbox,.mm-element-switch{align-items:center;display:inline-flex;gap:6px}
.mm-element-radiogroup,.mm-element-checkboxgroup,.mm-element-choicegroup{background:#fff;display:inline-flex;flex-wrap:wrap;gap:8px}
.mm-element-radiogroup legend,.mm-element-checkboxgroup legend,.mm-element-choicegroup legend{color:#374151;font-size:12px;font-weight:600;padding:0 4px}
.mm-choice-group-form{margin:0;min-width:0}
.mm-element-choicegroup{min-inline-size:0;max-width:100%}
.mm-choice-group-option{align-items:center;display:inline-flex;gap:6px}
.mm-element-choicegroup .mm-choice-group-option{overflow-wrap:anywhere}
.mm-repeat-status{color:#475569;font-size:12px;overflow-wrap:anywhere}
.mm-element-tabs{background:#fff;display:block;min-width:220px;padding:0}
.mm-tab-strip{border-bottom:1px solid #cbd5e1;display:flex;flex-wrap:wrap;gap:4px}
.mm-tab-item{border:1px solid transparent;border-bottom:0;border-radius:5px 5px 0 0;color:#475569;display:inline-flex;font-size:12px;font-weight:600;margin-bottom:-1px;padding:7px 11px}
.mm-tab-item-active{background:#fff;border-color:#94a3b8;color:#111827;box-shadow:inset 0 2px 0 #475569}
.mm-tabs-panel-note{background:#f8fafc;border:1px dashed #cbd5e1;border-top:0;color:#475569;font-size:12px;padding:8px 10px}
.mm-controlled-panel{border-top:1px solid #cbd5e1;padding:8px}
.mm-controlled-panel .mm-layout{margin:0}
.mm-element-accordion,.mm-element-disclosure{background:#fff;display:block;min-width:220px;padding:0}
.mm-accordion-item + .mm-accordion-item{border-top:1px solid #e2e8f0}
.mm-accordion-header{color:#111827;font-size:13px;font-weight:650;padding:8px 10px}
.mm-accordion-item-open .mm-accordion-header,.mm-disclosure-open .mm-accordion-header{background:#f8fafc}
.mm-accordion-panel-note{background:#fff;border-top:1px dashed #cbd5e1;color:#475569;font-size:12px;padding:8px 10px}
.mm-element-actionmenu{background:#fff;display:inline-flex;flex-direction:column;gap:6px;min-width:180px}
.mm-action-menu-trigger{align-self:flex-start;background:#fff;border:1px solid #94a3b8;border-radius:6px;color:#111827;font-size:13px;font-weight:650;padding:7px 10px}
.mm-action-menu-panel{background:#fff;border:1px solid #94a3b8;border-radius:6px;box-shadow:0 4px 12px rgba(15,23,42,.12);display:flex;flex-direction:column;min-width:180px;padding:4px}
.mm-action-menu-item{align-items:flex-start;border-radius:4px;color:#111827;display:flex;flex-direction:column;font-size:13px;gap:2px;padding:7px 8px}
.mm-action-menu-item-danger{color:#b91c1c;font-weight:650}
.mm-action-menu-item-disabled{color:#94a3b8}
.mm-action-menu-meta{color:#64748b;font-size:11px}
.mm-element-popover,.mm-element-tooltip{background:#fff;display:inline-flex;flex-direction:column;gap:4px;max-width:min(320px,100%)}
.mm-overlay-meta{color:#64748b;font-size:11px;font-weight:700;line-height:1.2}
.mm-popover-panel{background:#fff;border:1px solid #94a3b8;border-radius:6px;box-shadow:0 4px 12px rgba(15,23,42,.12);font-size:13px;padding:10px 12px}
.mm-tooltip-bubble{background:#f8fafc;border:1px solid #94a3b8;border-radius:5px;color:#1f2937;font-size:12px;line-height:1.35;padding:5px 8px}
.mm-switch-track{align-items:center;background:#d1d5db;border-radius:999px;display:inline-flex;height:18px;padding:2px;width:34px}
.mm-switch-thumb{background:#fff;border-radius:50%;box-shadow:0 1px 2px rgba(15,23,42,.28);display:block;height:14px;width:14px}
.mm-element-switch input:checked + .mm-switch-track{background:#475569}.mm-element-switch input:checked + .mm-switch-track .mm-switch-thumb{transform:translateX(16px)}
.mm-layout > .mm-marker-layout,.mm-layout > .mm-marker-form-group{left:-1px;position:absolute;top:-9px;z-index:2}
.mm-layout > .mm-marker-form-group{left:24px;top:-9px}
.mm-element-wrap{display:block;max-width:100%;min-width:0;position:relative;width:max-content}
.mm-element-wrap-table{display:block;max-width:100%;min-width:0;width:100%}
.mm-annotation-row{align-items:center;display:inline-flex;flex-wrap:wrap;gap:2px;left:0;line-height:1;max-width:calc(100% + 12px);pointer-events:none;position:absolute;top:0;transform:translate(-35%,-35%);width:max-content;z-index:3}
.mm-annotation-row .mm-id{margin-right:0;pointer-events:none}
.mm-marker-link{display:inline-flex;pointer-events:auto;text-decoration:none}
.mm-marker-link .mm-id{pointer-events:none}
.mm-element-wrap-button .mm-annotation-row,.mm-element-wrap-link .mm-annotation-row,.mm-element-wrap-text .mm-annotation-row,.mm-element-wrap-badge .mm-annotation-row{left:auto;right:0;top:50%;transform:translate(calc(100% + 4px),-50%)}
.mm-layout-row > .mm-element-wrap-annotated > .mm-annotation-row,.mm-layout-grid > .mm-element-wrap-annotated > .mm-annotation-row,.mm-layout-inline > .mm-element-wrap-annotated > .mm-annotation-row,.mm-field-row > .mm-element-wrap-annotated > .mm-annotation-row,.mm-dialog-actions > .mm-element-wrap-annotated > .mm-annotation-row{left:50%;right:auto;top:0;transform:translate(-50%,-55%)}
/* Reserve space for identifiers in each repeated row. Size the annotation by
   its widest chip so the action chip can wrap before the element has to. */
.mm-layout-row[data-mm-placement] > .mm-element-wrap-annotated{align-content:start;display:grid;grid-template-columns:minmax(0,1fr);justify-items:start}
.mm-layout-row[data-mm-placement]:not(.mm-align-start,.mm-align-center,.mm-align-end,.mm-align-stretch) > .mm-element-wrap-annotated{align-self:stretch}
.mm-layout-row[data-mm-placement] > .mm-element-wrap-annotated > .mm-annotation-row{max-width:100%;min-width:100%;overflow-wrap:anywhere;position:static;transform:none;width:min-content}
.mm-layout-row[data-mm-placement] > .mm-element-wrap-annotated > .mm-annotation-row :is(.mm-id,.mm-marker-link){max-width:100%;min-width:0}
.mm-element-list{padding-left:24px}
.mm-element-table{border-collapse:collapse;width:100%}
.mm-element-wrap-table .mm-element-table{table-layout:fixed;width:100%}
.mm-element-table caption{text-align:left}
.mm-element-table th,.mm-element-table td{border:1px solid #d1d5db;padding:4px 6px;text-align:left}
.mm-element-table .mm-table-empty{color:#6b7280;font-style:italic;text-align:center}
.mm-element-dialog{background:#fff;border:2px solid #9ca3af;border-radius:6px;max-width:360px;padding:12px}
.mm-dialog-title{font-weight:600;margin-bottom:8px}
.mm-dialog-body{color:#374151}
.mm-dialog-actions{display:flex;flex-wrap:wrap;gap:8px;justify-content:flex-end;margin-top:12px}
.mm-dialog-actions .mm-element-wrap{width:auto}
.mm-modal-overlay{align-items:center;background:rgba(15,23,42,.28);display:flex;inset:0;justify-content:center;min-height:220px;padding:24px;position:absolute;z-index:8}
.mm-modal-content{max-width:min(420px,100%);width:max-content}
.mm-element-toast{align-items:center;background:#fff;border-left-width:4px;box-shadow:0 8px 22px rgba(15,23,42,.16);display:flex;gap:10px;max-width:min(320px,100%);min-width:180px}
.mm-toast-message{min-width:0}
.mm-toast-action{border-left:1px solid currentColor;font-weight:700;margin-left:auto;padding-left:10px;white-space:nowrap}
.mm-toast-region{display:flex;gap:8px;max-width:calc(100% - 32px);pointer-events:none;position:absolute;z-index:7}
.mm-toast-region .mm-element-wrap{pointer-events:auto;width:auto}
.mm-toast-region-top-right{align-items:flex-end;flex-direction:column;right:16px;top:16px}
.mm-toast-region-top-left{align-items:flex-start;flex-direction:column;left:16px;top:16px}
.mm-toast-region-bottom-right{align-items:flex-end;bottom:16px;flex-direction:column-reverse;right:16px}
.mm-toast-region-bottom-left{align-items:flex-start;bottom:16px;flex-direction:column-reverse;left:16px}
.mm-toast-region-top{align-items:center;flex-direction:column;left:50%;top:16px;transform:translateX(-50%)}
.mm-toast-region-bottom{align-items:center;bottom:16px;flex-direction:column-reverse;left:50%;transform:translateX(-50%)}
.mm-element-image{background:#f9fafb;border-style:dashed;display:inline-block;min-width:180px;padding:8px;text-align:center}
.mm-image-placeholder{align-items:center;display:flex;justify-content:center;min-height:80px}
.mm-element-image figcaption{color:#6b7280;font-size:12px;margin-top:4px}
.mm-element-icon{align-items:center;display:inline-flex;gap:6px}
.mm-icon-symbol{border:1px solid #9ca3af;border-radius:50%;display:inline-flex;height:24px;min-width:24px;align-items:center;justify-content:center;padding:0 4px}
.mm-element-spinner{align-items:center;background:#f9fafb;display:inline-flex;gap:8px}
.mm-spinner-symbol{animation:mm-spin 0.9s linear infinite;border:2px solid #d1d5db;border-top-color:#475569;border-radius:50%;display:inline-block;height:16px;width:16px}
.mm-spinner-label{color:#374151}
.mm-element-divider{align-items:center;border:0;border-top:1px solid #cbd5e1;display:flex;margin:12px 0;min-height:1px;padding:0;width:100%}
.mm-divider-label{background:#f8fafc;color:#6b7280;font-size:12px;margin-left:12px;margin-top:-1px;padding:0 6px;transform:translateY(-50%)}
@keyframes mm-spin{to{transform:rotate(360deg)}}
.mm-element-button{align-items:center;background:#f3f4f6;border-color:#9ca3af;box-shadow:inset 0 -1px 0 rgba(17,24,39,.18);color:#111827;cursor:default;display:inline-flex;font-weight:600;justify-content:center;line-height:1.2;min-height:34px;padding:8px 14px;text-align:center}
.mm-element-button.mm-size-small{font-size:12px;min-height:28px;padding:5px 10px}.mm-element-button.mm-size-medium{min-height:34px;padding:8px 14px}.mm-element-button.mm-size-large{font-size:15px;min-height:42px;padding:11px 18px}
.mm-layout-stack > .mm-element-wrap{align-self:stretch;width:auto}
.mm-layout-stack.mm-variant-navigation:not(.mm-gap-xs):not(.mm-gap-sm):not(.mm-gap-md):not(.mm-gap-lg):not(.mm-gap-xl){gap:var(--mm-gap-sm,8px)}
.mm-layout-stack > .mm-element-button,.mm-layout-stack > .mm-element-link,.mm-layout-stack > .mm-element-wrap-button,.mm-layout-stack > .mm-element-wrap-link{align-self:flex-start;max-width:100%;white-space:normal;width:max-content}
.mm-layout-stack > .mm-element-wrap-heading,.mm-layout-stack > .mm-element-wrap-paragraph,.mm-layout-stack > .mm-element-wrap-text,.mm-layout-stack > .mm-element-wrap-checkbox{align-self:flex-start;max-width:100%;width:auto}
/* A side annotation occupies real space. Do not let it paint over the next column. */
.mm-layout-stack > :is(.mm-element-wrap-text,.mm-element-wrap-button,.mm-element-wrap-link,.mm-element-wrap-badge).mm-element-wrap-annotated{align-items:center;column-gap:4px;display:flex;max-width:100%;width:auto}
.mm-layout-stack > :is(.mm-element-wrap-text,.mm-element-wrap-button,.mm-element-wrap-link,.mm-element-wrap-badge) > .mm-annotation-row{position:static;transform:none}
.mm-layout-stack > .mm-element-wrap-annotated > .mm-element{min-width:0}
.mm-layout-stack > .mm-element-wrap-button > .mm-element-button,.mm-layout-stack > .mm-element-wrap-link > .mm-element-link{max-width:100%;white-space:normal;width:max-content}
.mm-element[disabled],.mm-element[aria-disabled="true"]{cursor:not-allowed;opacity:.58}
.mm-wireframe input{accent-color:#475569}
.mm-variant-primary{background:#e2e8f0;border-color:#64748b}
:where(.mm-element-button).mm-variant-primary{background:#334155;border-color:#334155;color:#fff}
.mm-layout.mm-variant-card{background:#fff;border-color:#cbd5e1;box-shadow:0 1px 2px rgba(15,23,42,.08)}
.mm-tone-danger{background:#fee2e2;border-color:#f87171;color:#991b1b}
.mm-tone-success{background:#dcfce7;border-color:#4ade80;color:#166534}
.mm-tone-warning{background:#fef3c7;border-color:#fbbf24;color:#92400e}
.mm-tone-info{background:#e0f2fe;border-color:#38bdf8;color:#075985}
.mm-id{align-items:center;align-self:flex-start;border:1px solid transparent;display:inline-flex;flex:0 0 auto;font-family:ui-monospace,SFMono-Regular,Menlo,Monaco,Consolas,"Liberation Mono",monospace;font-size:9px;font-variant-numeric:tabular-nums;font-weight:700;justify-content:center;letter-spacing:0;line-height:1;margin-right:6px;min-height:16px;min-width:16px;padding:1px 4px;width:max-content}
.mm-marker-layout{background:#ecfeff;border-color:#67e8f9;border-left:3px solid #0891b2;border-radius:4px;color:#155e75}
.mm-marker-form-group{background:#f0fdf4;border-color:#86efac;border-left:3px solid #16a34a;border-radius:4px;color:#166534}
.mm-marker-element{background:rgba(255,255,255,.72);border-color:#f59e0b;border-radius:999px;color:#92400e;box-shadow:0 1px 2px rgba(15,23,42,.12)}
.mm-marker-action{background:rgba(255,255,255,.78);border-color:#22c55e;border-radius:4px;color:#166534;box-shadow:0 1px 2px rgba(15,23,42,.12)}
.mm-marker-message{background:#fef2f2;border-color:#fca5a5;border-radius:4px;color:#991b1b;box-shadow:0 1px 2px rgba(15,23,42,.12);margin-right:4px}
.mm-render-warning{background:#fef3c7;border:1px dashed #f59e0b;border-radius:4px;color:#92400e;padding:6px 8px}
</style>`;
}

export function previewLayoutStatus(layout: MarkVSpecLayoutGroup, state: string | undefined, states: Set<string>, options: MarkVSpecRenderOptions) {
  return {
    disabled: isLayoutDisabled(layout, state, states, options),
    selected: isLayoutSelected(layout, state, states, options),
    active: isLayoutActive(layout, state, states, options)
  };
}
