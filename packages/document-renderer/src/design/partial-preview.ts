import { isPartialId } from "./references.js";
import { partialStateForTarget, PARTIAL_PREVIEW_MAX_DEPTH } from "../index.js";
import { pathToFileURL } from "node:url";
import {
  baselineRenderOptions,
  resolveViewport,
  parseFieldErrorTarget,
  resolveDisplayMessageReference,
  renderMarkVSpecHtml,
  renderMarkVSpecHtmlFragment
} from "@markvspec/core";
import type {
  MarkVSpecParseResult,
  MarkVSpecRenderOptions,
  RendererMessages
} from "@markvspec/core";
import { escapeHtml } from "./design-document-renderer.js";
import {
  appendHtmlBeforeClosingRootDiv,
  insertHtmlIntoElementRenderKey,
  namespacePreviewRenderKeys
} from "./preview-html-postprocess.js";

type MarkVSpecDisplayEffect = NonNullable<MarkVSpecParseResult["actions"][number]["processSteps"][number]["outcomes"][number]["display"]>;

interface EmbedPartialPreviewOptions {
  result: MarkVSpecParseResult;
  html: string;
  viewport: string | undefined;
  screenState: string | undefined;
  displayEffects?: MarkVSpecDisplayEffect[];
  fragmentValues?: Pick<MarkVSpecRenderOptions, "modelValues" | "viewValues" | "routeValues" | "sampleOverrides">;
  messagesForResult: (result: MarkVSpecParseResult) => RendererMessages;
  markerLink?: (id: string, category: "layout" | "element" | "action" | "form-group") => string | undefined;
}

interface PartialTarget {
  targetId: string;
  matchesLayout?: (tag: string) => boolean;
  partialId: string;
  stateByScreenState: Map<string, string>;
  defaultState?: string;
  content?: string;
  elementId?: string;
  line?: number;
}

const partialPreviewsByResult = new WeakMap<MarkVSpecParseResult, Map<string, MarkVSpecParseResult>>();
const partialPreviewPathsByResult = new WeakMap<MarkVSpecParseResult, Map<string, string>>();
export function registerPartialPreviews(
  result: MarkVSpecParseResult,
  partials: Map<string, MarkVSpecParseResult>,
  paths: Map<string, string>
): void {
  partialPreviewsByResult.set(result, partials);
  partialPreviewPathsByResult.set(result, paths);
}

export function partialPreviewsForResult(result: MarkVSpecParseResult): Map<string, MarkVSpecParseResult> | undefined {
  return partialPreviewsByResult.get(result);
}

export function partialPreviewPathsForResult(result: MarkVSpecParseResult): Map<string, string> | undefined {
  return partialPreviewPathsByResult.get(result);
}

export function propagatePartialPreviews(source: MarkVSpecParseResult, target: MarkVSpecParseResult): void {
  const partials = partialPreviewsForResult(source);
  const paths = partialPreviewPathsForResult(source);
  if (partials) {
    partialPreviewsByResult.set(target, partials);
  }
  if (paths) {
    partialPreviewPathsByResult.set(target, paths);
  }
}

export function embedPartialPreviews(options: EmbedPartialPreviewOptions): string {
  const partials = partialPreviewsByResult.get(options.result);
  const displayEffects = options.displayEffects ?? [];
  if ((!partials || partials.size === 0) && displayEffects.length === 0) {
    return options.html;
  }
  const paths = partialPreviewPathsByResult.get(options.result);
  return embedPartialPreviewsForResult(
    options.result,
    options.html,
    resolveViewport(options.result, options.viewport),
    options.screenState,
    partials ?? new Map(),
    paths,
    options.messagesForResult,
    options.markerLink,
    displayEffects,
    [],
    0,
    options.fragmentValues
  );
}

function embedPartialPreviewsForResult(
  result: MarkVSpecParseResult,
  html: string,
  viewport: string | undefined,
  screenState: string | undefined,
  partials: Map<string, MarkVSpecParseResult>,
  paths: Map<string, string> | undefined,
  messagesForResult: (result: MarkVSpecParseResult) => RendererMessages,
  markerLink: ((id: string, category: "layout" | "element" | "action" | "form-group") => string | undefined) | undefined,
  displayEffects: MarkVSpecDisplayEffect[],
  stack: string[],
  depth: number,
  fragmentValues?: EmbedPartialPreviewOptions["fragmentValues"]
): string {
  let output = html;
  const modalDisplays = displayEffects.filter((display) => !display.target && display.element && elementType(result, display.element) === "Dialog");
  const toastDisplays = displayEffects.filter((display) => !display.target && display.element && elementType(result, display.element) === "Toast");
  for (const display of displayEffects) {
    const fieldErrorElementId = display.target ? parseFieldErrorTarget(display.target) : undefined;
    if (!fieldErrorElementId) {
      continue;
    }
    const content = renderFieldErrorDisplayContent(result, display, viewport, screenState, messagesForResult, markerLink, fragmentValues);
    if (content) {
      output = insertFieldErrorContent(output, fieldErrorElementId, content);
    }
  }
  for (const display of displayEffects) {
    if (!display.message || !display.target || parseFieldErrorTarget(display.target)) {
      continue;
    }
    const content = renderDisplayMessageContent(result, display.message);
    if (content) {
      output = replaceTargetContents(output, display.target, content, undefined, undefined);
    }
  }
  for (const target of [
    ...partialTargets(result, viewport),
    ...partialTargetsFromDisplayEffects(displayEffects)
  ]) {
    const { targetId, partialId } = target;
    if (target.elementId) {
      const renderKey = target.elementId.startsWith("L-")
        ? `layout:${viewport ?? ""}:${target.elementId}`
        : `element:${target.elementId}`;
      const fragment = renderMarkVSpecHtmlFragment(result, renderKey, {
        ...fragmentValues,
        includeConditionalContent: false,
        viewport,
        state: screenState,
        messages: messagesForResult(result),
        markerVisibility: { layout: true, element: true, action: true },
        markerLink,
        includeStyles: false
      });
      if (fragment) {
        output = replaceTargetContents(output, targetId, fragment.html, undefined, undefined);
      }
      continue;
    }
    if (target.content && !partialId) {
      output = replaceTargetContents(output, targetId, `<div class="mm-display-override">${escapeHtml(target.content)}</div>`, undefined, undefined);
      continue;
    }
    if (!partialId) {
      continue;
    }
    if (stack.includes(partialId)) {
      output = replaceTargetContents(output, targetId, renderPartialPreviewPlaceholder(`Circular partial reference: ${[...stack, partialId].join(" -> ")}`), partialId, paths?.get(partialId), target.matchesLayout);
      continue;
    }
    if (depth >= PARTIAL_PREVIEW_MAX_DEPTH) {
      output = replaceTargetContents(output, targetId, renderPartialPreviewPlaceholder(`Partial nesting exceeds maximum depth ${PARTIAL_PREVIEW_MAX_DEPTH}: ${partialId}`), partialId, paths?.get(partialId), target.matchesLayout);
      continue;
    }
    const partial = partials.get(partialId);
    if (!partial) {
      output = replaceTargetContents(output, targetId, renderPartialPreviewPlaceholder(`Missing partial: ${partialId}`), partialId, paths?.get(partialId), target.matchesLayout);
      continue;
    }
    const partialState = partialStateForTarget(target, partial, screenState);
    const childViewport = resolveViewport(partial, viewport);
    const partialHtml = embedPartialPreviewsForResult(partial, renderMarkVSpecHtml(partial, {
      includeConditionalContent: false,
      viewport: childViewport,
      ...baselineRenderOptions(partial, partialState),
      messages: messagesForResult(partial),
      markerVisibility: { layout: false, element: false, action: false },
      markerLink,
      includeStyles: false
    }), childViewport, partialState, partials, paths, messagesForResult, markerLink, [], [...stack, partialId], depth + 1);
    output = replaceTargetContents(output, targetId, namespacePartialPreviewRenderKeys(partialHtml, targetId, partialId), partialId, paths?.get(partialId), target.matchesLayout);
  }
  for (const display of modalDisplays) {
    const elementId = display.element;
    if (!elementId) {
      continue;
    }
    const renderKey = `element:${elementId}`;
    const fragment = renderMarkVSpecHtmlFragment(result, renderKey, {
      ...fragmentValues,
      includeConditionalContent: false,
      viewport,
      state: screenState,
      messages: messagesForResult(result),
      markerVisibility: { layout: true, element: true, action: true },
      markerLink,
      includeStyles: false
    });
    if (fragment) {
      output = appendModalOverlay(output, fragment.html, elementId);
    }
  }
  const toastOverlays = toastDisplays.flatMap((display) => {
    const elementId = display.element;
    if (!elementId) {
      return [];
    }
    const renderKey = `element:${elementId}`;
    const fragment = renderMarkVSpecHtmlFragment(result, renderKey, {
      ...fragmentValues,
      includeConditionalContent: false,
      viewport,
      state: screenState,
      messages: messagesForResult(result),
      markerVisibility: { layout: true, element: true, action: true },
      markerLink,
      includeStyles: false
    });
    return fragment ? [{
      elementId,
      html: fragment.html,
      placement: elementProperty(result, elementId, "placement") || "top-right"
    }] : [];
  });
  if (toastOverlays.length > 0) {
    output = appendToastOverlays(output, toastOverlays);
  }
  return output;
}

function appendModalOverlay(html: string, dialogHtml: string, dialogId: string): string {
  const overlay = `<div class="mm-modal-overlay" data-mm-display-modal="${escapeHtml(dialogId)}"><div class="mm-modal-content">${dialogHtml}</div></div>`;
  return appendHtmlBeforeClosingRootDiv(html, overlay);
}

function appendToastOverlays(
  html: string,
  toasts: Array<{ elementId: string; html: string; placement: string }>
): string {
  const groups = new Map<string, Array<{ elementId: string; html: string }>>();
  for (const toast of toasts) {
    const placement = normalizeToastPlacement(toast.placement);
    const group = groups.get(placement) ?? [];
    group.push({ elementId: toast.elementId, html: toast.html });
    groups.set(placement, group);
  }

  const overlays = [...groups.entries()]
    .map(([placement, group]) => {
      const items = group
        .map((toast) => `<div class="mm-toast-item" data-mm-display-toast="${escapeHtml(toast.elementId)}">${toast.html}</div>`)
        .join("");
      return `<div class="mm-toast-region mm-toast-region-${escapeHtml(placement)}" data-mm-display-toast-region="${escapeHtml(placement)}">${items}</div>`;
    })
    .join("");
  return appendHtmlBeforeClosingRootDiv(html, overlays);
}

function normalizeToastPlacement(value: string): string {
  return ["top-right", "top-left", "bottom-right", "bottom-left", "top", "bottom"].includes(value)
    ? value
    : "top-right";
}

function elementType(result: MarkVSpecParseResult, elementId: string): string | undefined {
  return result.elements.find((element) => element.id === elementId)?.type;
}

function elementProperty(result: MarkVSpecParseResult, elementId: string, key: string): string | undefined {
  const value = result.elements.find((element) => element.id === elementId)?.properties[key];
  return typeof value === "string" ? value : undefined;
}

function renderPartialPreviewPlaceholder(message: string): string {
  return `<div class="mm-layout-placeholder">${escapeHtml(message)}</div>`;
}

function namespacePartialPreviewRenderKeys(html: string, targetId: string, partialId: string): string {
  const prefix = `partial-content:${targetId}:${partialId}:`;
  return namespacePreviewRenderKeys(html, prefix);
}

function partialTargets(result: MarkVSpecParseResult, viewport?: string): PartialTarget[] {
  const targets: PartialTarget[] = [];
  const seen = new Set<string>();
  const active = resolveViewport(result, viewport);
  function add(group: MarkVSpecParseResult["layoutGroups"][number], matchesLayout?: (tag: string) => boolean) {
    if (!group.partial?.id || !isPartialId(group.partial.id)) return;
    const target = partialTargetFromLayout(group);
    targets.push({ ...target, matchesLayout });
    seen.add(`${target.targetId}:${target.partialId}`);
  }
  const slotKeys = new Set<string>();
  for (const slot of result.slotContents) {
    if (slot.viewport && slot.viewport !== active) continue;
    for (const group of slot.layoutGroups) {
      const key = escapeHtml(`slot-content:${slot.name}:${slot.viewport ?? "default"}:${group.id}`);
      slotKeys.add(key);
      add(group, tag => tag.includes(`data-mm-render-key="${key}"`));
    }
  }
  for (const group of result.layoutGroups) {
    if (!active || !group.viewport || group.viewport === active) {
      add(group, tag => !slotKeys.has(/data-mm-render-key="([^"]*)"/u.exec(tag)?.[1] ?? ""));
    }
  }
  for (const action of result.actions) {
    for (const step of action.processSteps) {
      for (const outcome of step.outcomes) {
        if (outcome.target && outcome.content && isPartialId(outcome.content)) {
          const key = `${outcome.target}:${outcome.content}`;
          if (!seen.has(key)) {
            seen.add(key);
            targets.push({
              targetId: outcome.target,
              partialId: outcome.content,
              stateByScreenState: new Map(),
              line: firstPropertyLine(outcome, "content") ?? outcome.location?.line
            });
          }
        }
      }
    }
    for (const outcome of action.outcomes) {
      if (outcome.target && outcome.content && isPartialId(outcome.content)) {
        const key = `${outcome.target}:${outcome.content}`;
        if (!seen.has(key)) {
          seen.add(key);
          targets.push({
            targetId: outcome.target,
            partialId: outcome.content,
            stateByScreenState: new Map(),
            line: firstPropertyLine(outcome, "content") ?? outcome.location?.line
          });
        }
      }
    }
  }
  return targets;
}

function partialTargetsFromDisplayEffects(displayEffects: MarkVSpecDisplayEffect[]): PartialTarget[] {
  return displayEffects
    .filter((display): display is MarkVSpecDisplayEffect & { target: string } => typeof display.target === "string" && !parseFieldErrorTarget(display.target))
    .map((display) => {
      const partialId = display.partial ?? display.contentSource.find((detail) => detail.key === "partial")?.value;
      const partialState = display.contentSource.find((detail) => detail.key === "state")?.value;
      return {
        targetId: display.target,
        partialId: partialId && isPartialId(partialId) ? partialId : "",
        stateByScreenState: new Map(),
        defaultState: partialState,
        content: partialId ? undefined : display.content,
        elementId: display.element,
        line: firstPropertyLine(display, "target") ?? display.location.line
      };
    });
}

function renderFieldErrorDisplayContent(
  result: MarkVSpecParseResult,
  display: MarkVSpecDisplayEffect,
  viewport: string | undefined,
  screenState: string | undefined,
  messagesForResult: (result: MarkVSpecParseResult) => RendererMessages,
  markerLink: ((id: string, category: "layout" | "element" | "action" | "form-group") => string | undefined) | undefined,
  fragmentValues?: EmbedPartialPreviewOptions["fragmentValues"]
): string {
  if (display.message) {
    return renderDisplayMessageContent(result, display.message, "mm-field-error-message");
  }
  if (!display.element) {
    return "";
  }

  const renderKey = display.element.startsWith("L-")
    ? `layout:${viewport ?? ""}:${display.element}`
    : `element:${display.element}`;
  const fragment = renderMarkVSpecHtmlFragment(result, renderKey, {
    ...fragmentValues,
    includeConditionalContent: false,
    viewport,
    state: screenState,
    messages: messagesForResult(result),
    markerVisibility: { layout: true, element: true, action: true },
    markerLink,
    includeStyles: false
  });
  return fragment?.html ?? "";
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

function insertFieldErrorContent(html: string, elementId: string, content: string): string {
  return insertHtmlIntoElementRenderKey(html, `element:${elementId}`, `<div class="mm-field-error" data-mm-field-error-for="${escapeHtml(elementId)}">${content}</div>`);
}

function partialTargetFromLayout(group: MarkVSpecParseResult["layoutGroups"][number]): PartialTarget {
  const stateByScreenState = new Map(Object.entries(group.partial?.states ?? {}));

  return {
    targetId: group.id,
    partialId: group.partial?.id ?? "",
    stateByScreenState,
    line: firstPropertyLine(group, "partial states") ?? firstPropertyLine(group, "partial") ?? group.location.line
  };
}

function firstPropertyLine(
  owner: { propertyLocations: Record<string, Array<{ line: number }>> },
  key: string
): number | undefined {
  return owner.propertyLocations[key]?.[0]?.line;
}

function replaceTargetContents(html: string, targetId: string, content: string, partialId: string | undefined, partialPath: string | undefined, matchesLayout?: (tag: string) => boolean): string {
  if (targetId.startsWith("E-")) {
    return replaceElementContents(html, targetId, content, partialId, partialPath);
  }
  return replaceLayoutContents(html, targetId, content, partialId, partialPath, matchesLayout);
}

function replaceLayoutContents(html: string, layoutId: string, content: string, partialId: string | undefined, partialPath: string | undefined, matchesLayout?: (tag: string) => boolean): string {
  const marker = `data-mm-id="${escapeHtml(layoutId)}"`;
  const embedded = partialId
    ? `<div class="mm-partial-preview" data-mm-partial-preview="true" data-mm-partial-id="${escapeHtml(partialId)}">${renderPartialPreviewBadge(partialId, partialPath)}${content}</div>`
    : `<div class="mm-partial-preview mm-display-preview" data-mm-display-preview="true">${content}</div>`;
  // Scan only the original wireframe. A nested partial may reuse the same
  // layout ID, and the same host can appear more than once in Items.
  const sections = /<section\b[^>]*>/gu;
  let output = "";
  let cursor = 0;
  let match: RegExpExecArray | null;
  while ((match = sections.exec(html))) {
    const tag = match[0];
    if (!tag.includes(marker) || tag.includes('data-mm-render-key="partial-content:')) continue;
    if (matchesLayout && !matchesLayout(tag)) continue;
    const close = findMatchingSectionClose(html, match.index);
    if (close < 0) break;
    output += html.slice(cursor, sections.lastIndex) + extractLeadingLayoutMarker(html.slice(sections.lastIndex, close)) + embedded;
    cursor = sections.lastIndex = close;
  }
  return output + html.slice(cursor);
}

function replaceElementContents(html: string, elementId: string, content: string, partialId: string | undefined, partialPath: string | undefined): string {
  const marker = `data-mm-id="${escapeHtml(elementId)}"`;
  const targetMarkerAttr = `data-mm-target-id="${escapeHtml(elementId)}"`;
  const markerIndex = html.indexOf(marker) === -1 ? html.indexOf(targetMarkerAttr) : html.indexOf(marker);
  if (markerIndex === -1) {
    return html;
  }
  const wrapperStart = html.lastIndexOf('<div class="mm-element-wrap', markerIndex);
  if (wrapperStart === -1) {
    return html;
  }
  const wrapperOpenEnd = html.indexOf(">", wrapperStart);
  if (wrapperOpenEnd === -1 || wrapperOpenEnd > markerIndex) {
    return html;
  }
  const wrapperCloseStart = findMatchingTagClose(html, wrapperStart, "div");
  if (wrapperCloseStart === -1 || wrapperCloseStart < markerIndex) {
    return html;
  }
  const wrapperCloseEnd = html.indexOf(">", wrapperCloseStart);
  if (wrapperCloseEnd === -1) {
    return html;
  }
  const renderKeyStart = html.lastIndexOf(`<!--mm-render-key:element:${escapeHtml(elementId)}-->`, wrapperStart);
  const replaceStart = renderKeyStart !== -1 && html.slice(renderKeyStart, wrapperStart).trim() === ""
    ? renderKeyStart
    : wrapperStart;
  const targetMarker = `<span class="mm-display-target-marker" data-mm-target-id="${escapeHtml(elementId)}" aria-hidden="true"></span>`;
  const embedded = partialId
    ? `<div class="mm-element-wrap mm-partial-preview" data-mm-partial-preview="true" data-mm-partial-id="${escapeHtml(partialId)}">${targetMarker}${renderPartialPreviewBadge(partialId, partialPath)}${content}</div>`
    : `<div class="mm-element-wrap mm-partial-preview mm-display-preview" data-mm-display-preview="true">${targetMarker}${content}</div>`;
  return `${html.slice(0, replaceStart)}${embedded}${html.slice(wrapperCloseEnd + 1)}`;
}

function renderPartialPreviewBadge(partialId: string, partialPath: string | undefined): string {
  const badge = `<span class="mm-partial-preview-badge">partial: ${escapeHtml(partialId)}</span>`;
  if (!partialPath) {
    return badge;
  }

  return `<a href="${escapeHtml(referenceHref(partialPath))}" class="mm-reference-link mm-partial-preview-link" data-mm-open-reference="${escapeHtml(partialId)}" data-mm-reference-path="${escapeHtml(partialPath)}" title="Open ${escapeHtml(partialId)}: ${escapeHtml(partialPath)}">${badge}</a>`;
}

function referenceHref(path: string): string {
  return pathToFileURL(path).href;
}

function extractLeadingLayoutMarker(content: string): string {
  const match = content.match(/^(\s*(?:<a class="mm-marker-link" href="[^"]*">)?<code class="mm-id mm-marker mm-marker-layout" data-mm-marker-category="layout">[\s\S]*?<\/code>(?:<\/a>)?)/u);
  return match?.[1] ?? "";
}

function findMatchingSectionClose(html: string, sectionStart: number): number {
  return findMatchingTagClose(html, sectionStart, "section");
}

function findMatchingTagClose(html: string, tagStart: number, tagName: string): number {
  const escapedTagName = tagName.replace(/[.*+?^${}()|[\]\\]/gu, "\\$&");
  const tagPattern = new RegExp(`</?${escapedTagName}\\b[^>]*>`, "gu");
  tagPattern.lastIndex = tagStart;
  let depth = 0;
  let match: RegExpExecArray | null;
  while ((match = tagPattern.exec(html)) !== null) {
    if (match[0].startsWith("</")) {
      depth -= 1;
      if (depth === 0) {
        return match.index;
      }
      continue;
    }
    if (!match[0].endsWith("/>")) {
      depth += 1;
    }
  }
  return -1;
}
