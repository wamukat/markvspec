import type { MarkdownDocument } from "./markdown-document.js";
import { resolveRuleResults, type RuleReference } from "./rule-results.js";
import { childItems, itemText, collectSectionAst, type BlockAst, type ListItemBlockAst } from "./markdown-section-ast.js";
import type { MarkVSpecParseResult } from "./types.js";

export interface ScreenDataDeclaration {
  documentId: string;
  actionId?: string;
  name: string;
  type: string;
  source: string;
  scope: string;
  line: number;
  fields: { name: string; type: string; line: number; nullable?: boolean; requiredWhen?: string }[];
}

export interface DataReference {
  documentId: string;
  path: string;
  line: number;
  definitionLine?: number;
  type?: string;
}

// Undefined snapshot means the preview has no evidence about supply.
export function readScreenData(path: string, snapshot?: Readonly<Record<string, unknown>>) {
  if (!snapshot) return { status: "unknown" } as const;
  let value: unknown = snapshot;
  for (const key of path.split(".")) {
    if (!value || typeof value !== "object" || !Object.hasOwn(value, key)) return { status: "missing" } as const;
    value = (value as Record<string, unknown>)[key];
  }
  return value === undefined ? { status: "missing" } as const : { status: "supplied", value } as const;
}

const typedName = /^([\p{L}\p{N}_-]+):\s*(string|integer|boolean|object)$/u;

function declaration(item: ListItemBlockAst, documentId: string, actionId: string | undefined, result: MarkVSpecParseResult) {
  const error = (block: BlockAst, message: string) =>
    result.diagnostics.push({ severity: "error", code: "screenData.invalid", message, line: block.range?.start.line });
  const match = typedName.exec(itemText(item));
  if (!match) {
    error(item, "Expected a Screen Data name and type (string, integer, boolean or object).");
    return;
  }
  const data: ScreenDataDeclaration = {
    name: match[1], type: match[2], documentId, actionId, line: item.range!.start.line,
    scope: "", source: "", fields: []
  };
  const seen = new Set<string>();
  for (const property of childItems(item)) {
    const text = itemText(property);
    const key = text.split(":")[0];
    if (seen.has(key)) error(property, `Duplicate Screen Data property: ${key}.`);
    seen.add(key);
    if (text === "fields:" && data.type === "object") {
      for (const field of childItems(property)) {
        const nullable = itemText(field).endsWith("?");
        const pair = typedName.exec(itemText(field).replace(/\?$/u, ""));
        const nested = childItems(field);
        const requiredWhen = nested.length ? /^required when: (.+)$/u.exec(itemText(nested[0]))?.[1] : undefined;
        if (!pair || nested.length > 1 || (nested.length && !requiredWhen)) {
          error(field, "Expected a typed Screen Data field without nested properties.");
        } else if (data.fields.some(f => f.name === pair[1])) {
          error(field, `Duplicate field ${data.name}.${pair[1]}.`);
        } else {
          data.fields.push({ nullable, requiredWhen, name: pair[1], type: pair[2], line: field.range!.start.line });
        }
      }
    } else if ((key === "source" || key === "scope") && text.includes(":") && !childItems(property).length) {
      data[key] = text.slice(key.length + 1).trim();
    } else {
      error(property, `Invalid Screen Data property: ${text}.`);
    }
  }
  if (!data.source || !data.scope) error(item, `Screen Data ${data.name} requires source and scope.`);
  return data;
}

export function resolveDocumentBindings(document: MarkdownDocument, result: MarkVSpecParseResult): void {
  const documentId = result.screen.id ?? "";
  const definitions = new Map<string, ScreenDataDeclaration>();
  const references: DataReference[] = [];
  const ruleReferences: RuleReference[] = [];
  function collect(block: BlockAst, kind: string, depth = 0): void {
    if (block.type === "listItem") {
      for (const paragraph of block.children) {
        if (paragraph.type !== "paragraph") continue;
        if (depth === 1 && kind === "Elements" && /^src\s*:/iu.test(paragraph.text)) continue;
        if (depth === 1 && kind === "BusinessRules" && !result.rules.some(rule => rule.inputs?.some(i => i.line === paragraph.range?.start.line)) && /^description\s*:/iu.test(paragraph.text)) continue;
        for (const match of paragraph.text.matchAll(/\$\{(model|rule|input)\.([^}]*)\}/gu)) {
          const offset = paragraph.text.slice(0, match.index).split("\n").length - 1;
          const line = paragraph.range!.start.line + offset;
          if (match[1] === "input") {
            const owner = result.rules.find(rule => rule.results?.some(r => r.fromLine === line));
            const [name, ...fields] = match[2].split(".");
            const alias = owner?.inputs?.find(i => i.name === name);
            if (!alias || (fields.length && !alias.path.startsWith("model."))) {
              result.diagnostics.push({ severity: "error", code: "ruleResult.invalid", line, message: "Unknown local input " + name });
            } else if (fields.length) references.push({ documentId, path: [alias.path.slice(6), ...fields].join("."), line });
            continue;
          }
          if (match[1] === "rule") ruleReferences.push({ documentId, name: match[2], section: kind, line });
          else references.push({ documentId, path: match[2], line });
        }
      }
    }
    for (const child of block.children) collect(child, kind, depth + 1);
  }
  for (const section of collectSectionAst(document)) {
    if (section.kind === "Unknown" || section.kind.startsWith("History")) continue;
    let active = section.kind === "ScreenData";
    let actionId: string | undefined;
    for (const block of section.blocks) {
      if (block.type === "heading") {
        if (block.depth === 3 && block.text.trim() === "Section Notes") break;
        if (section.kind === "Actions") {
          if (block.depth === 3) actionId = result.actions.find(a => a.location?.line === block.range?.start.line)?.id;
          active = block.depth === 4 && block.text === "Data";
          if (active && !actionId) result.diagnostics.push({ severity: "error", code: "screenData.invalid", line: block.range?.start.line, message: "Data requires an Action." });
        }
        continue;
      }
      if (block.type !== "list") continue;
      if (!active) {
        collect(block, section.kind);
        continue;
      }
      for (const item of block.children) {
        const data = declaration(item, documentId, actionId, result);
        if (!data) continue;
        for (const field of data.fields) {
          if (!field.requiredWhen) continue;
          const path = /^\$\{model\.([^}]+)\} != null$/u.exec(field.requiredWhen)?.[1];
          if (!path || !path.startsWith(data.name + ".") || !data.fields.some(f => f.name === path.split(".")[1] && !f.requiredWhen)) {
            result.diagnostics.push({ severity: "error", line: field.line, message: "Use a required sibling != null as supply condition." });
          } else references.push({ documentId, path, line: field.line + 1 });
        }
        if (definitions.has(data.name)) {
          result.diagnostics.push({ severity: "error", code: "screenData.invalid", line: data.line, message: `Duplicate Screen Data declaration: ${data.name}.` });
        } else {
          definitions.set(data.name, data);
        }
      }
    }
  }
  for (const ref of references) {
    const parts = ref.path.split(".");
    const data = definitions.get(parts[0]);
    const target = parts.length === 1 ? data : parts.length === 2 ? data?.fields.find(f => f.name === parts[1]) : undefined;
    if (!target) {
      result.diagnostics.push({ severity: "error", code: "screenData.invalid", line: ref.line, message: `Unknown Screen Data reference: model.${ref.path}.` });
    } else {
      ref.definitionLine = target.line;
      ref.type = target.type;
    }
  }
  resolveRuleResults(result, ruleReferences);
  if (definitions.size) result.screenData = [...definitions.values()];
  if (references.length) result.dataReferences = references;
}
