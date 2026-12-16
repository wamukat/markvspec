import { childItems, itemText, type ListBlockAst, type ListItemBlockAst } from "./markdown-section-ast.js";
import type { MarkVSpecDiagnostic, MarkVSpecParseResult, MarkVSpecRule } from "./types.js";

export interface RuleResult {
  name: string;
  type: "boolean" | "enum";
  values?: string[];
  from: string;
  line: number;
  status: "unevaluated";
}

export interface RuleReference {
  name: string;
  section: string;
  documentId: string;
  line: number;
  ruleId?: string;
  definitionLine?: number;
}

const namePattern = /^[\p{L}\p{N}_-]+$/u;

function error(diagnostics: MarkVSpecDiagnostic[], line: number, message: string): void {
  diagnostics.push({ severity: "error", code: "ruleResult.invalid", line, message });
}

function pair(item: ListItemBlockAst): [string, string] {
  const text = itemText(item);
  const colon = text.indexOf(":");
  return colon < 0 ? [text, ""] : [text.slice(0, colon).trim(), text.slice(colon + 1).trim()];
}

export function parseResults(rule: MarkVSpecRule, list: ListBlockAst, diagnostics: MarkVSpecDiagnostic[]): void {
  for (const item of list.children) {
    const [key, type] = pair(item);
    const line = item.range!.start.line;
    const values = /^enum\((.+)\)$/u.exec(type)?.[1].split(",").map(v => v.trim());
    if (type !== "boolean" && (!values || values.length < 2 || values.some(v => !namePattern.test(v)) || new Set(values).size !== values.length)) {
      error(diagnostics, line, "Expected boolean or enum with at least two distinct values.");
      continue;
    }
    const children = childItems(item);
    const batch = key === "each";
    if (!children.length || (!batch && (children.length !== 1 || pair(children[0])[0] !== "from"))) {
      error(diagnostics, line, batch ? "Specify a named input for each result." : "Specify one from property for the result.");
      continue;
    }
    for (const child of children) {
      const [binding, from] = pair(child);
      const name = batch ? binding : key;
      const definitionLine = batch ? child.range!.start.line : line;
      if (!namePattern.test(name) || name === "each" || !from || childItems(child).length) {
        error(diagnostics, child.range!.start.line, `Invalid rule result binding: ${name}.`);
        continue;
      }
      (rule.results ??= []).push({
        name, from, line: definitionLine, status: "unevaluated",
        type: values ? "enum" : "boolean", values
      });
    }
  }
}

export function resolveRuleResults(result: MarkVSpecParseResult, references: RuleReference[]): void {
  const definitions = new Map<string, { ruleId: string; line: number }>();
  for (const rule of result.rules) {
    if (rule.results) rule.documentId = result.screen.id;
    for (const entry of rule.results ?? []) {
      if (definitions.has(entry.name)) {
        error(result.diagnostics, entry.line, `Duplicate rule result: ${entry.name}.`);
      } else {
        definitions.set(entry.name, { ruleId: rule.id, line: entry.line });
      }
    }
  }
  for (const reference of references) {
    const definition = definitions.get(reference.name);
    if (!definition) {
      error(result.diagnostics, reference.line, `Unknown rule result: rule.${reference.name}.`);
    } else {
      reference.ruleId = definition.ruleId;
      reference.definitionLine = definition.line;
    }
  }
  if (references.length) result.ruleReferences = references;
}
