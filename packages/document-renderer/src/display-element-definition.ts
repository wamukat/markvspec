import { isFormControlElement, type MarkVSpecParseResult } from "@markvspec/core/browser";

// A display effect may be the only place an element is used. Return plain
// text for the renderer to escape, without exposing form control values.
export function displayElementDefinition(result: MarkVSpecParseResult, id: string): string {
  const element = result.elements.find(candidate => candidate.id === id);
  if (!element) return "";
  const { message, title, content, text, value, label } = element.properties;
  const first = (...items: unknown[]) =>
    items.find((item): item is string => typeof item === "string" && !!item.trim());
  const body = first(text, isFormControlElement(element) ? undefined : value, label);
  const parts = element.type === "Dialog"
    ? [first(title, label), first(message, content, body)]
    : element.type === "Toast" ? [first(message, body)] : [first(text, content, body)];
  const definition = [...new Set(parts.filter(Boolean))].join(" — ");
  return definition ? ` (${element.type}) — ${definition}` : ` (${element.type})`;
}
