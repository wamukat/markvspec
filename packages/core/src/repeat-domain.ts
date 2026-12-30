import { propertyString } from "./property-accessor.js";
import type { MarkVSpecElement, MarkVSpecRepeatSampleValue, MarkVSpecSampleRow, SourceLocation } from "./types.js";

export type RepeatScalar = string | number | boolean;

export interface ResolvedRepeatChoiceOption {
  id?: RepeatScalar;
  label?: string;
  selected?: boolean;
  location: SourceLocation;
  idLocation?: SourceLocation;
  selectedLocation?: SourceLocation;
}

export interface ResolvedRepeatChoice {
  multiple?: boolean;
  options?: ResolvedRepeatChoiceOption[];
}

const rowReference = /^\$\{row\.([\p{L}_][\p{L}\p{N}_-]*)\}$/u;
const rowComparison = /^(\$\{row\.[^}]+\})\s*=\s*(.+)$/u;
const numericLiteral = /^(-?)(0|[1-9]\d*)(?:\.(\d+))?(?:[eE]([+-]?\d+))?$/u;

// JSON strings and booleans cannot collide with a normalized decimal.
// Compare original numeric keys without rounding or expanding exponents.
export function sampleKey(row: MarkVSpecSampleRow, key: string): string | undefined {
  const value = rowValue(row, key);
  const text = row.fields[key];
  if (typeof value === "object" || !text || text === "[]") return undefined;
  // A numeric literal outside Number's finite range also has a string fallback.
  const number = numericLiteral.exec(text);
  if (!number) return JSON.stringify(value);
  const [, sign, integer, fraction = "", exponent = "0"] = number;
  const digits = (integer + fraction).replace(/([1-9])0+$/, "$1");
  const significant = BigInt(sign + digits);
  return significant ? significant + "e" + (BigInt(exponent) + BigInt(integer.length - digits.length)) : "0";
}

/** Keep authored numeric spelling, including out-of-range exponents. */
export function formatRepeatScalar(value: RepeatScalar, source?: string): string {
  return source && numericLiteral.test(source) ? source : JSON.stringify(value);
}

export function repeatRowKey(expression: string | undefined): string | undefined {
  return expression ? rowReference.exec(expression.trim())?.[1] : undefined;
}

function repeatConditionParts(condition: string): { key: string; equals?: RepeatScalar } | undefined {
  const key = repeatRowKey(condition);
  if (key) {
    return { key };
  }
  const comparison = rowComparison.exec(condition.trim());
  const comparedKey = repeatRowKey(comparison?.[1]);
  const equals = comparison ? parseRepeatLiteral(comparison[2].trim()) : undefined;
  return comparedKey && equals !== undefined ? { key: comparedKey, equals } : undefined;
}

export function isRepeatRowCondition(condition: string | undefined): boolean {
  return condition !== undefined && repeatConditionParts(condition) !== undefined;
}

export function parseRepeatSampleScalar(text: string): RepeatScalar {
  return parseRepeatLiteral(text) ?? text;
}

function parseRepeatLiteral(text: string): RepeatScalar | undefined {
  if (text.startsWith('"')) {
    try {
      const value: unknown = JSON.parse(text);
      return typeof value === "string" ? value : undefined;
    } catch {
      return undefined;
    }
  }
  if (text === "true" || text === "false") {
    return text === "true";
  }
  if (numericLiteral.test(text)) {
    const value = Number(text);
    return Number.isFinite(value) ? value : undefined;
  }
  return undefined;
}

function rowValue(row: MarkVSpecSampleRow | undefined, key: string | undefined): MarkVSpecRepeatSampleValue | undefined {
  return row?.values && key && Object.hasOwn(row.values, key) ? row.values[key] : undefined;
}

export function readRepeatRowValue(row: MarkVSpecSampleRow | undefined, expression: string | undefined): MarkVSpecRepeatSampleValue | undefined {
  return rowValue(row, repeatRowKey(expression));
}

export function evaluateRepeatRowCondition(row: MarkVSpecSampleRow | undefined, condition: string | undefined): boolean | undefined {
  const parts = condition === undefined ? undefined : repeatConditionParts(condition);
  if (!parts) {
    return undefined;
  }
  const value = rowValue(row, parts.key);
  if (parts.equals === undefined) {
    return typeof value === "boolean" ? value : undefined;
  }
  return value !== undefined && typeof value !== "object" ? value === parts.equals : undefined;
}

export function resolveRepeatChoice(element: MarkVSpecElement, row: MarkVSpecSampleRow | undefined): ResolvedRepeatChoice {
  const multiple = evaluateRepeatRowCondition(row, propertyString(element, "multiple when"));
  const mapping = element.choiceOptions;
  const candidates = readRepeatRowValue(row, mapping?.src);
  if (!mapping || typeof candidates !== "object") {
    return { multiple };
  }
  const options = candidates.rows.map((candidate): ResolvedRepeatChoiceOption => {
    const id = rowValue(candidate, mapping.value);
    const label = rowValue(candidate, mapping.label);
    const selected = rowValue(candidate, mapping.selected);
    return {
      id: typeof id === "object" ? undefined : id,
      label: label !== undefined && typeof label !== "object" ? String(label) : undefined,
      selected: typeof selected === "boolean" ? selected : undefined,
      location: candidate.location,
      idLocation: mapping.value ? candidate.fieldLocations[mapping.value]?.[0] : undefined,
      selectedLocation: mapping.selected ? candidate.fieldLocations[mapping.selected]?.[0] : undefined
    };
  });
  return { multiple, options };
}
