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
  return elements.flatMap(element => displayKeys.flatMap(property => {
    const expression = displayReference(element.properties[property]);
    if (!expression) return [];
    const result = displayOperand(element, expression, spec, engine, context);
    const edit = property === "value" && context.edits && Object.hasOwn(context.edits, element.id)
      ? context.edits[element.id] : undefined;
    return [{ id: element.id, property, expression, result, edit }];
  }));
}

function displayOperand(element: MarkVSpecElement, expression: string, spec: Spec,
  engine: ReturnType<typeof decisions>, context: DisplayContext): Decision {
  if (element.documentRole === "template") return { status: "unknown", reason: "Separate template scope" };
  if (expression.startsWith("${view.")) {
    const name = expression.slice(7, -1);
    if (spec.viewContexts.some(v => v.name === name) && context.view && Object.hasOwn(context.view, name)) {
      return { status: "known", value: context.view[name] };
    }
    return { status: "unknown", reason: "Unknown View Context " + name };
  }
  const result = engine.value(expression);
  return result.status === "known" && result.value !== null && typeof result.value === "object"
    ? { status: "unknown", reason: "Expected scalar" } : result;
}

export function displayStrings(spec: Spec, element: MarkVSpecElement, context: DisplayContext) {
  const values: Partial<Record<typeof displayKeys[number], string>> = {};
  if (displayKeys.some(k => displayReference(element.properties[k]))) {
    for (const { property, result, edit } of displayReferences(spec, context, [element])) {
      const initial = property === "value" && element.type !== "Checkbox" && element.properties["initial value"];
      values[property] = edit ?? (result.status === "known" ? String(result.value)
        : typeof initial === "string" ? initial : "[not evaluated in preview]");
    }
  }
  return values;
}
