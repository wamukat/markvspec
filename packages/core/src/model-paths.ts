import { opaqueExpressionBody } from "./ids.js";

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
