import { displayKeys, displayReference } from "./display-references.js";
import type { MarkVSpecElement } from "./types.js";

export const markVSpecSourceTypes = [
  "fixed",
  "i18n",
  "data",
  "route",
  "element",
  "asset",
  "external",
  "computed"
] as const;

export type MarkVSpecSourceType = typeof markVSpecSourceTypes[number];

const sourceTypeSet = new Set<string>(markVSpecSourceTypes);

export function isMarkVSpecSourceType(value: string): value is MarkVSpecSourceType {
  return sourceTypeSet.has(value);
}

export function sourceTypeForElement(element: MarkVSpecElement): MarkVSpecSourceType {
  const source = element.properties["source"];
  if (source === undefined) {
    const refs = displayKeys.map(k => displayReference(element.properties[k])).filter(Boolean);
    if (refs.length) return refs.every(ref => ref?.startsWith("${rule.")) ? "computed" : "data";
  }
  return typeof source === "string" && isMarkVSpecSourceType(source) ? source : "fixed";
}
