import type { MarkVSpecParseResult } from "@markvspec/core";

// A display effect may be the only place an element is used. Keep its
// definition next to the reference even when no scenario renders it.
export function displayElementDefinition(result: MarkVSpecParseResult, id: string): string {
  const element = result.elements.find(candidate => candidate.id === id);
  if (!element) return "";
  const { text, label } = element.properties;
  const content = [text, label].find(value => typeof value === "string" && value.trim());
  return content ? ` (${element.type}) — ${content}` : ` (${element.type})`;
}
