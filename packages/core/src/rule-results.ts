import { bareOperands } from "./decisions.js";
import { childItems, itemText, type ListBlockAst, type ListItemBlockAst } from "./markdown-section-ast.js";
import type { MarkVSpecDiagnostic, MarkVSpecParseResult, MarkVSpecRule } from "./types.js";

export interface RuleResult {
  name: string;
  type: "boolean" | "enum";
  values?: string[];
  from: string;
  fromLine: number;
  mapping?: { key: unknown; value: string }[];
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
    const parts = childItems(item);
    const maps = parts.filter(p => itemText(p) === "map:");
    const children = parts.filter(p => !maps.includes(p));
    const mapping: RuleResult["mapping"] = [];
    if (maps.length) {
      if (maps.length !== 1 || !childItems(maps[0]).length) error(diagnostics, line, "Expected one nonempty map.");
      for (const row of childItems(maps[0])) {
        const [literal, output] = pair(row);
        try {
          const key: unknown = JSON.parse(literal);
          if ((typeof key === "object" && key !== null) || mapping.some(m => m.key === key) ||
              (values ? !values.includes(output) : !["true", "false"].includes(output))) throw new Error();
          mapping.push({ key, value: output });
        } catch { error(diagnostics, row.range!.start.line, "Invalid or duplicate decision mapping."); }
      }
    }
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
        name, from, fromLine: child.range!.start.line, mapping: maps.length ? mapping : undefined, line: definitionLine, status: "unevaluated",
        type: values ? "enum" : "boolean", values
      });
    }
  }
}

export function resolveRuleResults(result: MarkVSpecParseResult, references: RuleReference[]): void {
  const definitions = new Map<string, { ruleId: string; line: number }>();
  const domains = new Map<string, string[]>();
  for (const rule of result.rules) for (const entry of rule.results ?? []) {
    if (entry.values) domains.set(entry.name, entry.values);
  }
  for (const rule of result.rules) {
    if (rule.results) rule.documentId = result.screen.id;
    for (const entry of rule.results ?? []) {
      const operands = bareOperands(entry.from, domains);
      if (rule.inputs?.some(alias => operands.includes(alias.name))) {
        error(result.diagnostics, entry.fromLine, "Use input namespace for local aliases.");
      }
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

export function parseInputs(rule: MarkVSpecRule, list: ListBlockAst, diagnostics: MarkVSpecDiagnostic[]) {
  for (const item of list.children) {
    const [name, source] = pair(item);
    const line = item.range!.start.line;
    const path = /^\$\{((?:model|entry)\.[\p{L}\p{N}_.-]+)\}$/u.exec(source)?.[1];
    if (!namePattern.test(name) || !path || childItems(item).length || rule.inputs?.some(input => input.name === name)) {
      error(diagnostics, line, "Invalid or duplicate local input " + name);
    } else (rule.inputs ??= []).push({ name, path, line });
  }
}
