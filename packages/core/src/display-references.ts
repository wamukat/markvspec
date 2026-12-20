import { decisions, type Decision, type DecisionContext } from "./decisions.js";
import type { MarkVSpecElement, MarkVSpecParseResult as Spec } from "./types.js";

export interface DisplayContext extends DecisionContext {
  edits?: Record<string, string>;
  view?: Record<string, string | boolean | number>;
}
export const displayKeys = ["label", "text", "value"] as const;

export function displayReference(value: unknown) {
  return typeof value === "string" && /^\$\{(?:model|rule|view|input|entry)\.[\p{L}\p{N}_.-]+\}$/u.test(value) ? value : undefined;
}

export function displayReferences(spec: Spec, context: DisplayContext = {}, elements = spec.elements) {
  const engine = decisions(spec, { ...context, phase: "display" });
  const defaults = defaultViewValues(spec);
  const sample = spec.viewContextSamples.find(s => s.name === "default");
  return elements.flatMap(element => displayKeys.flatMap(property => {
    const expression = displayReference(element.properties[property]);
    if (!expression) return [];
    const name = expression.startsWith("${view.") ? expression.slice(7, -1) : undefined;
    const supplied = name && context.view && Object.hasOwn(context.view, name);
    const result = displayOperand(element, expression, spec, engine, supplied ? context.view : defaults);
    const origin = name && result.status === "known"
      ? supplied ? "supplied" : sample && Object.hasOwn(sample.values, name) ? "sample" : "default"
      : undefined;
    const edit = property === "value" && context.edits && Object.hasOwn(context.edits, element.id)
      ? context.edits[element.id] : undefined;
    return [{ id: element.id, property, expression, result, edit, origin }];
  }));
}

function displayOperand(element: MarkVSpecElement, expression: string, spec: Spec,
  engine: ReturnType<typeof decisions>, view: DisplayContext["view"]): Decision {
  if (element.documentRole === "template") return { status: "unknown", reason: "Separate template scope" };
  if (expression.startsWith("${view.")) {
    const name = expression.slice(7, -1);
    if (spec.viewContexts.some(v => v.name === name) && view && Object.hasOwn(view, name)) {
      return { status: "known", value: view[name] };
    }
    const reason = spec.viewContexts.some(v => v.name === name) ? "Missing" : "Unknown";
    return { status: "unknown", reason: reason + " View Context " + name };
  }
  const result = engine.value(expression);
  return result.status === "known" && result.value !== null && typeof result.value === "object"
    ? { status: "unknown", reason: "Expected scalar" } : result;
}

export function displayStrings(spec: Spec, element: MarkVSpecElement, context: DisplayContext) {
  const values: Partial<Record<typeof displayKeys[number], string>> & { valueOrigin?: "initial" | "resolved" | "unknown" } = {};
  if (displayKeys.some(k => displayReference(element.properties[k]))) {
    for (const { property, result, edit } of displayReferences(spec, context, [element])) {
      const initial = property === "value" && element.type !== "Checkbox" && element.properties["initial value"];
      if (property === "value") values.valueOrigin = edit !== undefined || result.status === "known"
        ? "resolved" : typeof initial === "string" ? "initial" : "unknown";
      values[property] = edit ?? (result.status === "known" ? String(result.value)
        : typeof initial === "string" ? initial : "[not evaluated in preview]");
    }
  }
  return values;
}

export function defaultViewValues(result: Spec): Record<string, boolean | number | string> {
  const sample = result.viewContextSamples.find((candidate) => candidate.name === "default");
  const values: Record<string, boolean | number | string> = {};
  for (const definition of result.viewContexts) {
    const rawValue = sample?.values[definition.name] ?? definition.defaultValue ?? definition.values[0]?.value;
    if (rawValue === undefined) {
      continue;
    }
    const value = coerceViewValue(rawValue, definition.type);
    values[definition.name] = value;
    values[`view.${definition.name}`] = value;
    values["${view." + definition.name + "}"] = value;
  }
  if (sample) {
    for (const [name, rawValue] of Object.entries(sample.values)) {
      if (values[name] !== undefined) {
        continue;
      }
      values[name] = rawValue;
      values[`view.${name}`] = rawValue;
      values["${view." + name + "}"] = rawValue;
    }
  }
  return values;
}

function coerceViewValue(value: string, type: string | undefined): boolean | string {
  if (type === "boolean") {
    return value === "true";
  }
  return value;
}
