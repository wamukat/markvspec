import { opaqueExpressionBody } from "./ids.js";
import { isNamespacedCondition, isStateScopedCondition } from "./preview-condition.js";
import type { MarkVSpecRenderOptions } from "./types.js";

export function isShownForCondition(condition: string | undefined, activeState: string | undefined, stateNames: Set<string>, options: MarkVSpecRenderOptions): boolean {
  if (!condition) {
    return true;
  }

  if (condition.includes("${rule.")) return options.ruleVisibility?.(condition) ?? true;
  if (isNamespacedCondition(condition)) {
    return isActiveNamespacedCondition(condition, activeState, options);
  }

  if (!isStateScopedCondition(condition, stateNames)) {
    return true;
  }

  return isActiveStateCondition(condition, activeState);
}

export function isActiveCondition(condition: string | undefined, activeState: string | undefined, _stateNames: Set<string>, options: MarkVSpecRenderOptions): boolean {
  if (!condition) {
    return false;
  }

  if (condition.includes("${rule.")) return options.ruleVisibility?.(condition) ?? false;
  if (isNamespacedCondition(condition)) {
    return isActiveNamespacedCondition(condition, activeState, options);
  }

  return isActiveStateCondition(condition, activeState);
}

function isActiveStateCondition(condition: string, activeState: string | undefined): boolean {
  const normalized = condition.trim();
  if (!activeState) {
    return false;
  }

  return normalized === activeState || normalized === `state is ${activeState}`;
}

function isActiveNamespacedCondition(condition: string, activeState: string | undefined, options: MarkVSpecRenderOptions): boolean {
  const normalized = condition.trim();
  const negated = normalized.startsWith("not ");
  const expression = negated ? normalized.slice(4).trim() : normalized;
  const equality = /^(\$\{(?:model|view|state|route)\.[^}]+\})\s*=\s*(.+)$/u.exec(expression);
  const key = equality?.[1] ?? expression;
  const expected = equality?.[2]?.trim();
  const body = opaqueExpressionBody(key) ?? key;
  let value: boolean | number | string | undefined;
  if (body.startsWith("model.")) {
    value = options.modelValues?.[key] ?? options.modelValues?.[body];
  } else if (body.startsWith("view.")) {
    const viewKey = body.slice("view.".length);
    value = options.viewValues?.[key] ?? options.viewValues?.[body] ?? options.viewValues?.[viewKey];
  } else if (body.startsWith("state.")) {
    const stateName = body.slice("state.".length);
    value = activeState === stateName;
  } else if (body.startsWith("route.")) {
    const routeKey = body.slice("route.".length);
    value = options.routeValues?.[key] ?? options.routeValues?.[body] ?? options.routeValues?.[routeKey];
  }
  const active = expected === undefined
    ? (value === undefined ? false : Boolean(value))
    : String(value) === expected;
  return negated ? !active : active;
}

export function renderMarker(
  id: string,
  marker: string | undefined,
  category: "layout" | "element" | "action" | "form-group",
  options: MarkVSpecRenderOptions
): string {
  if (!isMarkerVisible(category, options)) {
    return "";
  }
  if (options.markerFilter && !options.markerFilter(id, category)) {
    return "";
  }

  const value = marker?.trim() || id;
  const badge = `<code class="mm-id mm-marker mm-marker-${category}" data-mm-marker-category="${category}">${escapeHtml(value)}</code>`;
  const href = options.markerLink?.(id, category);
  return href ? `<a class="mm-marker-link" href="${escapeHtml(href)}">${badge}</a>` : badge;
}

export function isMarkerVisible(category: "layout" | "element" | "action" | "form-group", options: MarkVSpecRenderOptions): boolean {
  if (category === "form-group") {
    return options.markerVisibility?.formGroup ?? options.markerVisibility?.layout ?? options.showIds ?? false;
  }
  return options.markerVisibility?.[category] ?? options.showIds ?? false;
}

export function cssClass(prefix: string, value: string): string {
  return `${prefix}-${sanitizeClassToken(value, "unknown")}`;
}

export function sanitizeClassToken(value: string, fallback = "custom"): string {
  return value.toLowerCase().replace(/[^a-z0-9_-]+/g, "-").replace(/^-+|-+$/g, "") || fallback;
}

export function escapeHtml(value: string): string {
  return value
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll("\"", "&quot;");
}
