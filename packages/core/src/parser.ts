import { actionEffectOwners } from "./action-process-read-model.js";
import { sendingDiagnostics } from "./sending.js";
import { displayMatchPlacementDiagnostics, validateDisplayMatchSamples } from "./display-match.js";
import { parseTransfers } from "./handoffs.js";
import { connectInitialDisplay } from "./initial-display.js";
import { parseEntries } from "./entry-points.js";
import { resolveDocumentBindings } from "./screen-data.js";
import { validateMarkVSpec } from "./validator.js";
import { type MarkdownDocument, firstHeading, parseMarkdownDocument, topLevelProseLines } from "./markdown-document.js";
import { addUnknownFrontMatterDiagnostics } from "./front-matter-diagnostics.js";
import { parseActionSectionSemantics, parseElementSectionSemantics, parseLayoutSectionSemantics, parseSmallSectionSemantics, actionDeclarationPlacementDiagnostics } from "./markdown-section-semantic.js";
import { createMarkVSpecDiagnostic } from "./diagnostic-messages.js";
import type {
  MarkVSpecDiagnostic,
  MarkVSpecDocumentReferences,
  MarkVSpecElement,
  MarkVSpecParseResult,
  MarkVSpecScreenSummary
} from "./types.js";

interface MarkVSpecParseOptions {
  /** The project index provides a template when the screen itself does not name it. */
  deferSharedViews?: boolean;
}

export function parseMarkVSpec(source: string, options?: MarkVSpecParseOptions): MarkVSpecParseResult {
  return parseDocument(source, options);
}

/** Internal to the reader model. Keep the legacy JSON projection unchanged. */
export function parseReaderDocument(source: string, options?: MarkVSpecParseOptions): MarkVSpecParseResult {
  return parseDocument(source, options, { finalizeTransitions: finalizeReaderTransitions, checkDefaults: checkReaderDefaults });
}

interface ReaderHooks {
  finalizeTransitions: typeof finalizeReaderTransitions;
  checkDefaults: typeof checkReaderDefaults;
}

function parseDocument(source: string, options?: MarkVSpecParseOptions, reader?: ReaderHooks): MarkVSpecParseResult {
  const diagnostics: MarkVSpecDiagnostic[] = [];
  const document = parseMarkdownDocument(source, diagnostics);
  addUnknownFrontMatterDiagnostics(document, screenFrontMatterKeys, diagnostics);
  const screen = parseScreen(document.lines, document.bodyStartIndex, document.frontMatter, document.frontMatterData, document.references, firstHeading(document, 1), diagnostics);
  const topLevelDescription = topLevelProseLines(document).join("\n").trim();
  if (topLevelDescription) {
    screen.description = topLevelDescription;
  }

  diagnostics.push(...actionDeclarationPlacementDiagnostics(document));
  const layout = parseLayoutSectionSemantics(document);
  const elements = parseElementSectionSemantics(document);
  const actions = parseActionSectionSemantics(document, Boolean(reader));
  reader?.finalizeTransitions(actions);
  const small = parseSmallSectionSemantics(document, Boolean(reader));
  const sections = [layout, elements, actions, small];
  for (const section of sections) mergeDiagnostics(diagnostics, section.diagnostics);

  const result: MarkVSpecParseResult = {
    screen,
    states: small.states,
    layoutGroups: layout.layoutGroups,
    slotDefinitions: layout.slotDefinitions,
    slotContents: layout.slotContents,
    elements: elements.elements,
    formGroups: small.formGroups,
    events: small.events,
    actions: actions.actions,
    validations: small.validations,
    rules: small.rules,
    errorCodes: small.errorCodes,
    historyFields: small.historyFields,
    historyEntries: small.historyEntries,
    viewContexts: small.viewContexts,
    viewContextSamples: small.viewContextSamples,
    previewScenarios: small.previewScenarios,
    sectionProse: sections.flatMap(section => section.sectionProse),
    notes: small.notes,
    diagnostics
  };
  resolveDocumentBindings(document, result);
  applyCanonicalActionTriggers(result);
  parseEntries(document, result);
  connectInitialDisplay(document, result);
  parseTransfers(document, result);
  const deferPlacement = Boolean(options?.deferSharedViews || screen.template || screen.templateSrc);
  diagnostics.push(...sendingDiagnostics(result, deferPlacement ? undefined : result));
  diagnostics.push(...validateDisplayMatchSamples(result));
  if (!deferPlacement) diagnostics.push(...displayMatchPlacementDiagnostics(result, result));
  reader?.checkDefaults(document, diagnostics);
  const key = document.frontMatter["default-state"] !== undefined ? "default-state" : "default state";
  validateMarkVSpec(result, document.frontMatterLines.get(key), options?.deferSharedViews);
  return result;
}

function checkReaderDefaults(document: MarkdownDocument, diagnostics: MarkVSpecDiagnostic[]): void {
  let previous: number | undefined;
  for (const [key, line] of document.frontMatterLines) {
    if (key !== "default-state" && key !== "default state") continue;
    if (previous) diagnostics.push({ severity: "error", code: "reader.displayState", line,
      message: `Multiple default state declarations at lines ${previous} and ${line}.` });
    if (!document.frontMatter[key]?.trim()) diagnostics.push({ severity: "error", code: "reader.displayState", line,
      message: "Expected a state name for " + key + "." });
    previous = line;
  }
}

// A case can restrict its source after declaring its destination. Do not let
// bullet order determine the transitions that validation or the reader sees.
function finalizeReaderTransitions(result: Pick<MarkVSpecParseResult, "actions">): void {
  for (const action of result.actions) {
    const owners = actionEffectOwners(action);
    action.transitions = owners.flatMap(owner => {
      const to = owner.to;
      if (!to) return [];
      const starts = "from" in owner && owner.from ? [owner.from] : action.fromStates;
      const branch = "result" in owner ? { result: owner.result } : {};
      return ["state", "navigate"].flatMap(key => (owner.propertyLocations[key] ?? []).flatMap(location =>
        starts.map(from => ({ from, to, ...branch, location, raw: key + ": " + to }))));
    }).sort((a, b) => a.location.line - b.location.line);
  }
}

const screenFrontMatterKeys = new Set([
  "id",
  "type",
  "title",
  "description",
  "route",
  "locale",
  "messages",
  "default-state",
  "default state",
  "template",
  "references"
]);

function applyCanonicalActionTriggers(result: MarkVSpecParseResult): void {
  const actionsById = new Map(result.actions.map((action) => [action.id, action]));

  // Keep the legacy singular projection in source order. Sort only the complete set.
  for (const element of result.elements) {
    const event = elementActionEvent(element);
    const bind = (actionId: string | undefined, location: MarkVSpecElement["location"]) => {
      const action = actionId && actionsById.get(actionId);
      if (!action) return;
      const trigger = { elementId: element.id, event };
      if (!action.triggeredBy) {
        action.triggeredBy = `${element.id}.${event}`;
        action.triggeredByLocation = location;
        action.trigger = trigger;
      } else if (action.trigger) {
        const triggers = action.sharedTriggers ?? [action.trigger];
        if (!triggers.some(candidate => candidate.elementId === element.id)) {
          action.sharedTriggers = [...triggers, trigger];
        }
      }
    };
    const actionId = element.properties["action"];
    if (typeof actionId === "string") {
      bind(actionId, element.propertyLocations.action?.[0] ?? element.location);
    }
    for (const item of [...element.tabs, ...element.accordionItems, ...element.actionMenuItems]) {
      bind(item.action, item.propertyLocations.action?.[0] ?? item.location);
    }
  }

  for (const action of result.actions) {
    action.sharedTriggers?.sort((a, b) => a.elementId < b.elementId ? -1 : a.elementId > b.elementId ? 1 : 0);
  }

  for (const event of result.events) {
    const action = actionsById.get(event.actionId);
    if (!action || action.triggeredBy || !["page.load", "partial.render"].includes(event.event)) {
      continue;
    }
    action.triggeredBy = event.event;
    action.triggeredByLocation = event.location;
  }

  for (const action of result.actions) {
    if (action.triggeredBy) {
      continue;
    }
    const receivedResponse = action.processSteps
      .flatMap((step) => step.receives)
      .find((receive) => /^A-[\p{L}\p{N}-]+\.P[A-Za-z0-9_-]+\.response$/u.test(receive.value));
    if (!receivedResponse) {
      continue;
    }
    action.triggeredBy = receivedResponse.value;
    action.triggeredByLocation = receivedResponse.location;
  }
}

function elementActionEvent(element: MarkVSpecElement): string {
  const explicitEvent = element.properties["action event"];
  if (typeof explicitEvent === "string" && explicitEvent.trim().length > 0) {
    return explicitEvent.trim();
  }
  if (element.type === "custom:Form") {
    return "submit";
  }
  return "click";
}

function mergeDiagnostics(target: MarkVSpecDiagnostic[], diagnostics: MarkVSpecDiagnostic[]): void {
  const seen = new Set(target.map((diagnostic) => diagnosticKey(diagnostic)));
  for (const diagnostic of diagnostics) {
    const key = diagnosticKey(diagnostic);
    if (seen.has(key)) {
      continue;
    }
    seen.add(key);
    target.push(diagnostic);
  }
}

function diagnosticKey(diagnostic: MarkVSpecDiagnostic): string {
  return `${diagnostic.severity}:${diagnostic.line ?? ""}:${diagnostic.message}`;
}

function parseScreen(
  lines: string[],
  bodyStartIndex: number,
  frontMatter: Record<string, string>,
  frontMatterData: Record<string, unknown>,
  references: MarkVSpecDocumentReferences,
  heading: { text: string; line: number } | undefined,
  diagnostics: MarkVSpecDiagnostic[]
): MarkVSpecScreenSummary {
  const template = parseTemplateFrontMatter(frontMatterData["template"], diagnostics);
  const screen: MarkVSpecScreenSummary = {
    id: frontMatter["id"],
    type: frontMatter["type"] === "template" || frontMatter["type"] === "partial" ? frontMatter["type"] : "screen",
    title: frontMatter["title"],
    description: frontMatter["description"],
    route: frontMatter["route"],
    template: template?.id,
    templateSrc: template?.src,
    locale: frontMatter["locale"],
    defaultState: frontMatter["default-state"] ?? frontMatter["default state"],
    frontMatter,
    references
  };

  if (heading) {
    const match = /^(\S+)\s+(.+)$/.exec(heading.text);

    if (match) {
      const [, headingId, headingTitle] = match;
      screen.heading = lines[heading.line - 1];
      screen.location = { line: heading.line };

      if (screen.id && headingId !== screen.id) {
        diagnostics.push({
          severity: "warning",
          message: `Heading document ID ${headingId} differs from Front Matter ID ${screen.id}.`,
          line: heading.line
        });
      }

      if (screen.title && headingTitle !== screen.title) {
        diagnostics.push({
          severity: "warning",
          message: `Heading title ${headingTitle} differs from Front Matter title ${screen.title}.`,
          line: heading.line
        });
      }
    }
  }

  void bodyStartIndex;
  for (const key of ["id", "type", "title"]) {
    if (!frontMatter[key]) {
      diagnostics.push(createMarkVSpecDiagnostic("error", "frontMatter.missingRequired", { field: key }, 1));
    }
  }

  if (
    frontMatter["type"] &&
    frontMatter["type"] !== "screen" &&
    frontMatter["type"] !== "template" &&
    frontMatter["type"] !== "partial"
  ) {
    diagnostics.push({
      severity: "error",
      message: "Front Matter field type must be screen, template, or partial.",
      line: 1
    });
  }

  return screen;
}

function parseTemplateFrontMatter(value: unknown, diagnostics: MarkVSpecDiagnostic[]): { id: string; src: string } | undefined {
  if (value === undefined) {
    return undefined;
  }

  if (!isRecord(value)) {
    diagnostics.push({
      severity: "error",
      message: "template must be a map with id and src.",
      line: 1
    });
    return undefined;
  }

  const id = value["id"];
  const src = value["src"];
  if (typeof id !== "string" || typeof src !== "string" || !id.trim() || !src.trim()) {
    diagnostics.push({
      severity: "error",
      message: "template must be a map with id and src.",
      line: 1
    });
    return undefined;
  }

  return { id: id.trim(), src: src.trim() };
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}
