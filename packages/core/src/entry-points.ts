import { classifyMarkVSpecProcessStep } from "./action-process-read-model.js";
import { childItems, collectSectionAst, itemText, type ListItemBlockAst } from "./markdown-section-ast.js";
import type { MarkdownDocument } from "./markdown-document.js";
import type { MarkVSpecParseResult as Spec } from "./types.js";

type Scalar = string | number | boolean | null;
export type Received = Record<string, unknown> | URLSearchParams;
export interface EntryParam {
  name: string;
  line: number;
  type: string;
  target?: string;
  validation?: string;
  check?: string;
  message?: string;
  trim?: boolean;
  missing?: Scalar;
  blank?: Scalar;
  replace: [Scalar, Scalar][];
}
export interface EntryPoint {
  name: string;
  line: number;
  params: EntryParam[];
}
const whitespace = /^\p{White_Space}+|\p{White_Space}+$/gu;
const scalarTypes = ["string", "integer", "boolean"];

function matches(type: string, value: unknown): value is Scalar {
  return type === "integer" ? Number.isSafeInteger(value) : typeof value === type;
}

function checks(p: EntryParam): string[] {
  return p.check?.split(",").map(v => v.trim()) ?? [];
}

function inRange(p: EntryParam, stage: string, value: Scalar) {
  const clause = checks(p).find(c => c.startsWith(stage + " "));
  if (!clause) return true;
  const [min, max] = clause.slice(stage.length + 1).split("..").map(Number);
  return typeof value === "number" && value >= min && value <= max;
}

function validFinal(p: EntryParam, value: unknown): value is Scalar {
  if (value === null) return checks(p).includes("nullable");
  if (!matches(p.type, value) || !inRange(p, "final", value)) return false;
  const choice = checks(p).find(c => c.startsWith("one of "));
  return !choice || choice.slice(7).split("|").includes(String(value));
}

function normalize(p: EntryParam, raw: unknown, present: boolean): Scalar | undefined {
  if (!present) return p.missing;
  if (raw === null) return null;
  let value = raw;
  if (typeof raw === "string") {
    const trimmed = raw.replace(whitespace, "");
    if (!trimmed && p.blank !== undefined) return p.blank;
    if (p.trim) value = trimmed;
    if (p.type === "integer") {
      if (!/^[0-9]+$/u.test(raw)) return;
      value = Number(raw);
    }
    if (p.type === "boolean") {
      if (raw !== "true" && raw !== "false") return;
      value = raw === "true";
    }
  }
  if (!matches(p.type, value) || !inRange(p, "input", value)) return;
  const pair = p.replace.find(([before]) => before === value);
  return pair ? pair[1] : value;
}

export function receiveEntry(spec: Spec, received?: Received, name = "GET route") {
  const point = spec.entryPoints?.find(e => e.name === name);
  const entry: Record<string, Scalar> = Object.create(null);
  const model: Record<string, unknown> = Object.create(null);
  const errors: string[] = [];
  if (!point || received === undefined) return { status: "unknown" as const };
  for (const p of point.params) {
    const items = received instanceof URLSearchParams ? received.getAll(p.name)
      : Object.hasOwn(received, p.name) ? [received[p.name]] : [];
    const value = items.length > 1 ? undefined : normalize(p, items[0], items.length === 1);
    if (!validFinal(p, value)) {
      errors.push(p.name + ": " + (p.message || "Invalid entry value"));
    } else if (p.target) {
      const [root, key] = p.target.split(".");
      if (key) {
        const record = (model[root] ??= Object.create(null)) as Record<string, Scalar>;
        record[key] = value;
      } else model[root] = value;
    } else entry[p.name] = value;
  }
  return errors.length ? { status: "invalid" as const, errors }
    : { status: "accepted" as const, entry: Object.freeze(entry), model };
}

function fail(spec: Spec, line: number, message: string) {
  spec.diagnostics.push({ severity: "error", code: "entry.invalid", line, message });
}

function constant(raw: string): Scalar | undefined {
  if (!/^(?:".*"|-?\d+|true|false|null)$/u.test(raw)) return;
  try { return JSON.parse(raw); } catch { return; }
}

function parseParam(spec: Spec, item: ListItemBlockAst): EntryParam {
  const line = item.range!.start.line;
  const name = /^([\p{L}\p{N}_-]+):$/u.exec(itemText(item))?.[1] ?? "";
  const p: EntryParam = { name, line, type: "", replace: [] };
  const seen = new Set<string>();
  if (!name) fail(spec, line, "Expected a named entry parameter.");
  for (const child of childItems(item)) {
    const text = itemText(child);
    const at = child.range!.start.line;
    const key = text.split(":")[0];
    const value = text.slice(key.length + 1).trim();
    if (seen.has(key)) fail(spec, at, "Duplicate entry property " + key);
    seen.add(key);
    if (key !== "replace" && childItems(child).length) fail(spec, at, "Unexpected nested entry property.");
    if (key === "target") {
      p.target = /^\$\{model\.([^}]+)\}$/u.exec(value)?.[1];
      const type = spec.dataReferences?.find(ref => ref.line === at && ref.path === p.target)?.type;
      if (!type || !scalarTypes.includes(type)) fail(spec, at, "Expected a declared scalar model target.");
      else p.type = type;
    } else if (key === "type") p.type = value;
    else if (key === "validation") p.validation = value;
    else if (text === "trim: true") p.trim = true;
    else if (key === "on missing" || key === "on blank") {
      const literal = constant(value);
      if (literal === undefined) fail(spec, at, "Expected a typed entry constant.");
      p[key === "on missing" ? "missing" : "blank"] = literal;
    } else if (text === "replace:" && childItems(child).length) {
      for (const row of childItems(child)) {
        const pair = /^("(?:\\.|[^"\\])*"|[^:]+):\s*(.+)$/u.exec(itemText(row));
        const before = constant(pair?.[1] ?? "");
        const after = constant(pair?.[2] ?? "");
        if (before === undefined || after === undefined || childItems(row).length) fail(spec, row.range!.start.line, "Expected replace constants.");
        else p.replace.push([before, after]);
      }
    } else fail(spec, at, "Unknown entry property " + text);
  }
  if (seen.has("target") === seen.has("type") || !scalarTypes.includes(p.type) || (p.trim && p.type !== "string")) {
    fail(spec, line, "Use either target or a scalar type. Only strings support trim.");
  }
  if (seen.has("validation")) {
    const v = spec.validations.find(v => v.id === p.validation);
    if (!v || v.properties.target !== "${entry." + name + "}") fail(spec, line, "Entry validation must target the received key.");
    p.check = String(v?.properties.check ?? "");
    p.message = String(v?.properties.message ?? "");
    for (const c of checks(p)) {
      if (c === "nullable" || (p.type === "string" && /^one of [^|]+(?:\|[^|]+)*$/u.test(c))) continue;
      const range = /^(input|final) (\d+)\.\.(\d+)$/u.exec(c);
      if (p.type === "integer" && (c === "digits" || (range && +range[2] <= +range[3] && Number.isSafeInteger(+range[3])))) continue;
      fail(spec, v?.location.line ?? line, "Unsupported entry check " + c);
    }
  }
  for (const value of [p.missing, p.blank]) {
    if (value !== undefined && !validFinal(p, value)) fail(spec, line, "Invalid entry default for " + name);
  }
  const keys = p.replace.map(pair => pair[0]);
  for (const [before, after] of p.replace) {
    if (!matches(p.type, before) || !matches(p.type, after) || !inRange(p, "input", before) ||
        !validFinal(p, after) || keys.includes(after) || keys.indexOf(before) !== keys.lastIndexOf(before)) {
      fail(spec, line, "Invalid, duplicate or chained replacement for " + name);
    }
  }
  return p;
}

export function parseEntries(document: MarkdownDocument, spec: Spec) {
  const sections = collectSectionAst(document);
  const points: EntryPoint[] = [];
  const endpoint = (name: string) => name === "GET route" ? "GET " + spec.screen.route : name;
  for (const section of sections.filter(s => s.kind === "EntryPoints")) {
    let point: EntryPoint | undefined;
    for (const block of section.blocks) {
      const line = block.range!.start.line;
      if (block.type === "heading" && block.depth === 3 && block.text === "Section Notes") break;
      if (block.type === "heading" && block.depth === 3) {
        if (!/^(?:GET route|(?:GET|POST) \/[\S]*)$/u.test(block.text) || points.some(p => endpoint(p.name) === endpoint(block.text)) ||
            (block.text === "GET route" && !spec.screen.route)) fail(spec, line, "Invalid or duplicate entry " + block.text);
        point = { name: block.text, line, params: [] };
        points.push(point);
      } else if (block.type === "list") {
        for (const group of block.children) {
          if (!point || itemText(group) !== "params:") {
            fail(spec, line, "Expected params under an entry heading.");
            continue;
          }
          for (const item of childItems(group)) {
            const p = parseParam(spec, item);
            if (point.params.some(other => other.name === p.name || (p.target && p.target === other.target))) {
              fail(spec, p.line, "Duplicate entry key or target " + p.name);
            }
            point.params.push(p);
          }
        }
      }
    }
  }
  if (points.length) spec.entryPoints = points;
  for (const section of sections) {
    if (!["Actions", "Validations", "FieldValidations", "CrossFieldValidations", "BusinessRules", "Elements", "Layout", "Slot", "EntryPoints"].includes(section.kind)) continue;
    let action: Spec["actions"][number] | undefined;
    for (const block of section.blocks) {
      if (block.type === "heading" && block.depth === 3) {
        if (block.text === "Section Notes") break;
        action = spec.actions.find(a => a.location.line === block.range!.start.line);
      }
      if (block.type !== "list") continue;
      block.sourceLines?.forEach((text, offset) => {
        const line = block.range!.start.line + offset;
        for (const match of text.matchAll(/\$\{entry\.([^}]*)\}/gu)) {
          const key = match[1];
          const validation = spec.validations.find(v => v.propertyLocations.target?.some(l => l.line === line));
          const candidates = points.filter(e => e.params.some(p => p.name === key &&
            (validation ? p.validation === validation.id : !p.target)));
          const initial = action?.triggeredBy === "page.load" && !action.processSteps.some(s => classifyMarkVSpecProcessStep(s) === "HttpRequest");
          if (candidates.length !== 1 || !(validation || section.kind === "BusinessRules" ||
              (initial && candidates[0]?.name === "GET route" && !/^\s*-\s*(?:model|target):\s*$/u.test(text.slice(0, match.index))))) {
            fail(spec, line, "Ambiguous or unavailable entry value " + key);
          }
        }
      });
    }
  }
}
