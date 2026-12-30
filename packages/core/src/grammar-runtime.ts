import type { MarkVSpecDiagnosticSeverity } from "./types.js";

export type GrammarItemClassification = "canonical" | "represented-extension" | "non-canonical" | "unsupported";

interface GrammarItem {
  key: string;
  classification: GrammarItemClassification;
  represented: boolean;
  diagnosticSeverity?: MarkVSpecDiagnosticSeverity;
}

export type GrammarStructuredItemContext =
  | "action.top-level"
  | "action.process-detail"
  | "action.process-syntax"
  | "action.display-property"
  | "action.check-property"
  | "action.field-validation-property"
  | "element.common-property"
  | "element.choice-group-property"
  | "element.choice-group-option-property"
  | "layout.metadata"
  | "layout.repeat-property"
  | "slot.definition"
  | "form-group.property"
  | "view-context.property"
  | "view-context-sample.property"
  | "preview-scenario.property"
  | "preview-scenario.route-property"
  | "preview-scenario.sample-property"
  | "validation.property"
  | "business-rule.property"
  | "error-code.property"
  | "element.tab-item.property"
  | "element.accordion-item.property"
  | "element.action-menu-item.property"
  | "element.display-value-property"
  | "element.display-value-metadata"
  | "history-field.property"
  | "history-entry.property";

export type GrammarSectionKind =
  | "States"
  | "Layout"
  | "Slot"
  | "Slots"
  | "Elements"
  | "FormGroups"
  | "Events"
  | "EntryPoints"
  | "Actions"
  | "ScreenData"
  | "ViewContext"
  | "ViewContextSamples"
  | "PreviewScenarios"
  | "Validations"
  | "FieldValidations"
  | "CrossFieldValidations"
  | "BusinessRules"
  | "ErrorCodes"
  | "HistoryFields"
  | "History";

export const grammarSections = [
  { kind: "States", title: "States", order: 1 },
  { kind: "Layout", title: "Layout", order: 2 },
  { kind: "Slot", title: "Slot", order: 2 },
  { kind: "Slots", title: "Slots", order: 3 },
  { kind: "Elements", title: "Elements", order: 4 },
  { kind: "FormGroups", title: "Form Groups", order: 5 },
  { kind: "EntryPoints", title: "Entry Points", order: 6 },
  { kind: "Events", title: "Events", order: 6 },
  { kind: "Actions", title: "Actions", order: 7 },
  { kind: "ScreenData", title: "Screen Data", order: 8 },
  { kind: "ViewContext", title: "View Context", order: 9 },
  { kind: "ViewContextSamples", title: "View Context Samples", order: 10 },
  { kind: "PreviewScenarios", title: "Preview Scenarios", order: 11 },
  { kind: "FieldValidations", title: "Field Validations", order: 12 },
  { kind: "CrossFieldValidations", title: "Cross-field Validations", order: 13 },
  { kind: "Validations", title: "Validations", order: 14 },
  { kind: "BusinessRules", title: "Business Rules", order: 15 },
  { kind: "ErrorCodes", title: "Error Codes", order: 16 },
  { kind: "HistoryFields", title: "History Fields", order: 17 },
  { kind: "History", title: "History", order: 18 },
] as const satisfies readonly { kind: GrammarSectionKind; title: string; order: number }[];

export const grammarSectionOrderText = "States, Layout:<viewport>/Slot:<name>, Slots, Elements, Form Groups, Entry Points, Events, Actions, Screen Data, View Context, View Context Samples, Preview Scenarios, Field Validations, Cross-field Validations, Validations, Business Rules, Error Codes, History Fields, History";

export const processDetailBlockKeys = new Set(["request", "server", "sync", "response", "validation"]);
export const processSyntaxOnlyBlockKeys = new Set(["content", "display", "input", "params", "receive", "result", "update"]);

export const commonElementPropertyKeys = [
  "marker",
  "label",
  "label src",
  "placeholder src",
  "description",
  "help",
  "help src",
  "hint",
  "message",
  "message src",
  "sample",
  "source",
  "purpose",
  "text",
  "value",
  "src",
  "format",
  "initial value",
  "required",
  "readonly",
  "optional",
  "visible when",
  "hidden when",
  "disabled when",
  "variant",
  "tone",
  "validation",
  "input rule",
  "error text",
  "action",
  "action event"
] as const;

export const layoutGroupMetadataPropertyKeys = [
  "active when",
  "align",
  "columns",
  "description",
  "disabled when",
  "enabled when",
  "gap",
  "hidden when",
  "justify",
  "marker",
  "overlay",
  "partial",
  "purpose",
  "repeat",
  "selected when",
  "variant",
  "visible when",
  "wrap",
] as const;

export const slotDefinitionPropertyKeys = ["required", "default", "purpose", "description"] as const;

export const grammarActionTopLevelItems = [
  canonicalItem("#### Data"),
  canonicalItem("#### From"),
  canonicalItem("#### Pn: Process"),
  canonicalItem("#### Otherwise"),
  legacyItem("Triggered"),
] as const;

export const grammarActionProcessDetailItems = [
  canonicalItem("request"),
  canonicalItem("supersede requests in"),
  canonicalItem("receive"),
  canonicalItem("sync"),
  canonicalItem("server"),
  canonicalItem("response"),
  canonicalItem("validation"),
  canonicalItem("validations for field"),
  canonicalItem("when"),
  canonicalItem("skip when"),
  canonicalItem("row from"),
  canonicalItem("check"),
  canonicalItem("parallel"),
  canonicalItem("resolve"),
  canonicalItem("case"),
  canonicalItem("includes violation"),
  canonicalItem("state"),
  canonicalItem("navigate"),
  canonicalItem("display"),
  canonicalItem("update"),
  canonicalItem("model"),
  canonicalItem("view"),
  canonicalItem("stop"),
  ...canonicalItems(["save", "restore", "consume", "discard"]),
  canonicalItem("send when"),
  canonicalItem("after initial display"),
  canonicalItem("continue"),
  legacyItem("Effects"),
  legacyItem("input"),
  legacyItem("inputs"),
  legacyItem("condition"),
  legacyItem("conditions"),
  legacyItem("cases"),
] as const;

export const grammarItems: Readonly<Record<GrammarStructuredItemContext, readonly GrammarItem[]>> = {
  "action.top-level": grammarActionTopLevelItems,
  "action.process-detail": grammarActionProcessDetailItems,
  "action.process-syntax": canonicalItems(["content", "display", "input", "params", "receive", "result", "update"]),
  "action.display-property": canonicalItems(["target", "element", "message", "partial", "match by"]),
  "action.check-property": canonicalItems(["when", "passed", "violation"]),
  "action.field-validation-property": canonicalItems(["first violation"]),
  "element.common-property": canonicalItems(commonElementPropertyKeys),
  "layout.metadata": canonicalItems(layoutGroupMetadataPropertyKeys),
  "layout.repeat-property": canonicalItems(["src"]),
  "element.choice-group-property": canonicalItems(["multiple when", "options"]),
  "element.choice-group-option-property": canonicalItems(["src", "label", "value", "selected"]),
  "slot.definition": canonicalItems(slotDefinitionPropertyKeys),
  "form-group.property": canonicalItems(["marker", "description", "purpose", "fields", "submit"]),
  "view-context.property": canonicalItems(["type", "scope", "values"]),
  "view-context-sample.property": [
    extensionItem("view context key"),
  ],
  "preview-scenario.property": canonicalItems(["state", "model", "view", "route", "samples", "before", "cases", "template", "partials"]),
  "preview-scenario.route-property": [
    extensionItem("route parameter key"),
  ],
  "preview-scenario.sample-property": [
    extensionItem("element id"),
    extensionItem("layout id"),
    extensionItem("validation id"),
    canonicalItem("rows"),
    canonicalItem("row"),
    extensionItem("source row key"),
  ],
  "validation.property": canonicalItems(["marker", "description", "target", "scope", "run", "inputs", "rules", "constraints", "check", "when", "message", "messages", "error code"]),
  "business-rule.property": canonicalItems(["marker", "description", "when", "effect", "message", "messages", "appliesTo", "priority", "first violation"]),
  "error-code.property": canonicalItems(["marker", "business rule", "target", "message", "display", "tone", "description"]),
  "element.tab-item.property": canonicalItems(["panel", "action", "active when"]),
  "element.accordion-item.property": canonicalItems(["panel", "action", "open when"]),
  "element.action-menu-item.property": canonicalItems(["action", "tone", "disabled when"]),
  "element.display-value-property": canonicalItems(["value", "label", "placeholder", "text", "message", "hint", "href", "src", "alt"]),
  "element.display-value-metadata": canonicalItems(["kind", "source", "format"]),
  "history-field.property": canonicalItems(["label", "required", "type"]),
  "history-entry.property": [
    extensionItem("field key"),
  ],
};

export const nonCanonicalProcessBlockKeys = new Set(
  grammarItems["action.process-detail"]
    .filter((definition) => definition.classification === "non-canonical")
    .map((definition) => normalizeGrammarKey(definition.key))
);

export function normalizeGrammarKey(value: string): string {
  return value.trim().replace(/:$/, "").trim().toLowerCase();
}

export function grammarSectionForTitle(title: string): { kind: GrammarSectionKind; viewport?: string; slotName?: string } | undefined {
  const layout = /^Layout:\s*(.*?)\s*$/u.exec(title);
  if (layout) {
    return { kind: "Layout", viewport: layout[1].trim() };
  }

  const slot = /^Slot:\s*([^:]*?)(?:\s*:\s*(.*?))?\s*$/u.exec(title);
  if (slot) {
    const slotName = slot[1].trim();
    const viewport = slot[2]?.trim();
    return {
      kind: "Slot",
      slotName,
      ...(viewport ? { viewport } : {})
    };
  }

  const definition = grammarSections.find((candidate) => candidate.title === title);
  if (!definition && title === "履歴フィールド") {
    return { kind: "HistoryFields" };
  }
  return definition ? { kind: definition.kind } : undefined;
}

export function grammarSectionOrderRank(kind: string): number {
  return grammarSections.find((definition) => definition.kind === kind)?.order ?? 0;
}

export function grammarStructuredItem<T extends { key: string }>(definitions: readonly T[], key: string): T | undefined {
  const normalized = normalizeGrammarKey(key);
  return definitions.find((definition) => normalizeGrammarKey(definition.key) === normalized);
}

export function grammarItemForContext(context: GrammarStructuredItemContext, key: string): GrammarItem | undefined {
  return grammarStructuredItem(grammarItems[context] ?? [], key);
}

export function grammarAllowedStructuredItemKeys(context: GrammarStructuredItemContext): string[] {
  return (grammarItems[context] ?? []).map((definition) => definition.key);
}

export function grammarStructuredItemContexts(): GrammarStructuredItemContext[] {
  return Object.keys(grammarItems) as GrammarStructuredItemContext[];
}

export function isGrammarStructuredItemCanonical(context: GrammarStructuredItemContext, key: string): boolean {
  return grammarItemForContext(context, key)?.classification === "canonical";
}

function canonicalItem(key: string): GrammarItem {
  return { key, classification: "canonical", represented: true, diagnosticSeverity: undefined };
}

function extensionItem(key: string): GrammarItem {
  return { key, classification: "represented-extension", represented: true, diagnosticSeverity: "info" };
}

function legacyItem(key: string): GrammarItem {
  return { key, classification: "non-canonical", represented: false, diagnosticSeverity: "warning" };
}

function canonicalItems(keys: readonly string[]): GrammarItem[] {
  return keys.map(canonicalItem);
}
