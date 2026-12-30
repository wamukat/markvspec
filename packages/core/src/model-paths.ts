import { opaqueExpressionBody } from "./ids.js";
import type { MarkVSpecRenderOptions } from "./types.js";

export function sourcePathKey(source: string): string {
  return opaqueExpressionBody(source) ?? source;
}

// The enclosing screen and its template share a render pass, not a model.
export function documentModelOptions<T extends { modelValues?: Record<string, unknown> }>(
  owner: { documentRole?: "template" }, options: T
): T {
  if (owner.documentRole !== "template") return options;
  if (!options.modelValues) return { ...options, ruleVisibility: undefined };
  const modelValues = Object.fromEntries(Object.entries(options.modelValues)
    .filter(([key]) => key.startsWith("template:"))
    .map(([key, value]) => [key.slice("template:".length), value]));
  return { ...options, modelValues, ruleVisibility: undefined };
}

/** Resolve conditions and data against the document that owns the item. */
export function documentPreviewContext<T extends MarkVSpecRenderOptions>(
  owner: { documentRole?: "template" },
  activeState: string | undefined,
  stateNames: Set<string>,
  options: T
) {
  const frame = owner.documentRole === "template" ? options.templatePreview : undefined;
  if (!frame) {
    return { activeState, stateNames, options: documentModelOptions(owner, options) };
  }
  return {
    activeState: frame.state,
    stateNames: frame.stateNames,
    options: {
      ...options,
      snapshot: undefined,
      modelValues: frame.modelValues,
      viewValues: frame.viewValues,
      routeValues: frame.routeValues,
      sampleOverrides: frame.sampleOverrides,
      ruleVisibility: frame.ruleVisibility
    }
  };
}

export function actionMarkerOwnerKey(id: string, role: "template" | undefined): string {
  return role === "template" ? "template:" + id : id;
}
