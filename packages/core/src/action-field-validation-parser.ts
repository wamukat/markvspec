import { createMarkVSpecDiagnostic, type MarkVSpecDiagnosticCode } from "./diagnostic-messages.js";
import { normalizeGrammarKey } from "./grammar-runtime.js";
import { elementIdPattern, ruleIdRegex, validationIdRegex } from "./ids.js";
import type { MarkVSpecDiagnostic, MarkVSpecFieldValidationSequence, MarkVSpecProcessStep, SourceLocation } from "./types.js";

export const validationsForFieldKey = "validations for field";
const firstViolationKey = "first violation";
const elementIdRegex = new RegExp(`^${elementIdPattern}$`, "u");
const freeFormBlocks = new Set(["receive", "request", "response", "result", "server", "sync", "validation"]);

interface ListItem {
  text: string;
  depth: number;
}

function fieldValidationField(text: string): { key: string; value: string } | undefined {
  const colon = text.indexOf(":");
  if (colon < 0) return undefined;
  return { key: normalizeGrammarKey(text.slice(0, colon)), value: text.slice(colon + 1).trim() };
}

/** Take only DSL declarations out of the process lists, leaving other items in their original order. */
export function collectFieldValidationDeclarations<Item extends ListItem>(
  items: Item[],
  step: MarkVSpecProcessStep | undefined,
  inParameterMap: (parents: readonly Item[], depth: number) => boolean,
  locationOf: (item: Item) => SourceLocation,
  diagnostics: MarkVSpecDiagnostic[]
): Item[] {
  const remaining: Item[] = [];
  const parents: Item[] = [];
  for (let index = 0; index < items.length; index += 1) {
    const item = items[index]!;
    const { depth, text } = item;
    parents.length = depth;
    const token = fieldValidationField(text);
    const rootKey = fieldValidationField(parents[0]?.text ?? "")?.key;
    const isFreeForm = depth > 0 && rootKey !== undefined && freeFormBlocks.has(rootKey);
    const next = items[index + 1];
    const child = next?.depth === depth + 1 ? next : undefined;
    const isFieldDeclaration = token?.key === validationsForFieldKey && (
      !isFreeForm || fieldValidationField(child?.text ?? "")?.key === firstViolationKey
    );
    // In prose, only the field declaration with its nested list identifies the new syntax.
    // A stand-alone first violation list follows the existing free-form and Business Rule rules.
    const isMisplacedList = !isFreeForm && token?.key === firstViolationKey && token.value === "" &&
      child !== undefined && !ruleIdRegex.test(child.text.trim());
    if ((!isFieldDeclaration && !isMisplacedList) || inParameterMap(parents, depth)) {
      parents.push(item);
      remaining.push(item);
      continue;
    }

    let end = index + 1;
    while (end < items.length && items[end]!.depth > depth) end += 1;
    if (!isFieldDeclaration || !step || depth !== 0) {
      diagnostics.push(createMarkVSpecDiagnostic(
        "error", isFieldDeclaration ? "fieldValidation.placement" : "fieldValidation.firstViolationPlacement", {}, locationOf(item).line
      ));
    } else {
      const sequence = parseFieldValidationSequence(token.value, item, items.slice(index + 1, end), locationOf, diagnostics);
      if (sequence) (step.validationsForFields ??= []).push(sequence);
    }
    index = end - 1;
  }
  return remaining;
}

function parseFieldValidationSequence<Item extends ListItem>(
  fieldId: string,
  header: Item,
  children: Item[],
  locationOf: (item: Item) => SourceLocation,
  diagnostics: MarkVSpecDiagnostic[]
): MarkVSpecFieldValidationSequence | undefined {
  const location = locationOf(header);
  if (!elementIdRegex.test(fieldId)) {
    diagnostics.push(createMarkVSpecDiagnostic("error", "fieldValidation.fieldId", {}, location.line));
    return undefined;
  }

  const sequence: MarkVSpecFieldValidationSequence = { fieldId, location, firstViolation: [] };
  let insideList = false;
  let hasListChild = false;
  const diagnostic = (code: MarkVSpecDiagnosticCode, itemLocation: SourceLocation) => {
    diagnostics.push(createMarkVSpecDiagnostic("error", code, { fieldId }, itemLocation.line));
  };
  for (const child of children) {
    const itemLocation = locationOf(child);
    if (child.depth === 1) {
      insideList = false;
      const token = fieldValidationField(child.text);
      if (token?.key !== firstViolationKey) {
        diagnostic("fieldValidation.firstViolationPlacement", itemLocation);
      } else if (sequence.firstViolationLocation) {
        diagnostic("fieldValidation.duplicateFirstViolation", itemLocation);
      } else {
        sequence.firstViolationLocation = itemLocation;
        insideList = true;
        if (token.value !== "") diagnostic("fieldValidation.firstViolationValue", itemLocation);
      }
    } else if (insideList) {
      hasListChild = true;
      const id = child.text.trim();
      if (child.depth === 2 && validationIdRegex.test(id)) {
        sequence.firstViolation.push({ id, line: itemLocation.line });
      } else {
        diagnostic("fieldValidation.validationId", itemLocation);
      }
    }
  }
  if (!sequence.firstViolationLocation) {
    diagnostic("fieldValidation.missingFirstViolation", location);
  } else if (!hasListChild) {
    diagnostic("fieldValidation.emptyFirstViolation", sequence.firstViolationLocation);
  }
  return sequence;
}
