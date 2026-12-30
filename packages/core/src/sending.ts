import { decisions, sendControls, type Decision, type RequestEngine } from "./decisions.js";
import { propertyString } from "./property-accessor.js";
import { repeatRowKey } from "./repeat-domain.js";
import { elementPlacements, placementViewports } from "./repeated-placement.js";
import type { MarkVSpecDiagnostic, MarkVSpecProcessStep, MarkVSpecParseResult as Spec } from "./types.js";

type Controls = Record<string, Record<string, unknown>>;
export interface RowContext {
  rows?: Record<string, Controls[]>;
  elements?: Controls;
}
const prefix = "request.params.";
const control = /^(E-[\p{L}\p{N}_-]+)\.(checked|value)$/u;
const repeated = /^([\p{L}\p{N}_-]+(?:\[\]\.[\p{L}\p{N}_-]+)*)\[\]\.[\p{L}\p{N}_-]+$/u;

// External data fields may use labels outside the request key alphabet.
const repeatControlCode = "request.repeatControl";
const rowSourceCode = "request.rowSource";
const repeatSource = /^\$\{data\.([\p{L}\p{N}_-]+)\}$/u;
const rowSource = /^\$\{data\.([^.[\]]+(?:\[\]\.[^.[\]]+)*)\[\]\.[^.[\]]+\}$/u;

function groups(spec: Spec) {
  return spec.actions.flatMap(a => a.processSteps.map(p => ({
    process: p,
    actionId: a.id,
    step: a.id + "." + (p.marker ?? p.name),
    fields: p.details.filter(d => d.key.startsWith(prefix)).map(d => {
      const name = d.key.slice(prefix.length);
      return {
        name, list: repeated.exec(name)?.[1], expression: d.value, sendWhen: d.sendWhen,
        guardLine: d.sendWhenLocation?.line, line: d.location.line
      };
    })
  }))).filter(g => g.fields.length);
}

export function isSendingPlacementDiagnostic(diagnostic: MarkVSpecDiagnostic): boolean {
  return diagnostic.code === rowSourceCode || diagnostic.code === repeatControlCode;
}

export function sendingDiagnostics(spec: Spec, placements: Spec | undefined, sourcePath?: string): MarkVSpecDiagnostic[] {
  const diagnostics: MarkVSpecDiagnostic[] = [];
  const viewports = placementViewports(placements);
  const repeatsByControl = new Map<string, ReturnType<typeof elementPlacements>[]>();
  function controlPlacements(id: string) {
    const existing = repeatsByControl.get(id);
    if (existing) return existing;
    const occurrences = placements ? viewports.map(viewport => elementPlacements(placements, id, viewport)) : [];
    repeatsByControl.set(id, occurrences);
    return occurrences;
  }
  for (const { fields } of groups(spec)) {
    const checkControls = fields.some(f => f.sendWhen || f.name.includes("[]"));
    const lists = new Set<string>();
    for (const { name, list } of fields) {
      if (list) {
        for (const match of name.matchAll(/\[\]/gu)) lists.add(name.slice(0, match.index));
      }
    }
    const seen = new Set<string>();
    for (const { name, list, expression, sendWhen, line, guardLine } of fields) {
      const error = (message: string, at = line, code?: string) => diagnostics.push({
        severity: "error", line: at, message: name + ": " + message,
        ...(code ? { code } : {}), ...(sourcePath ? { sourcePath } : {})
      });
      if (seen.has(name)) error("Duplicate request key");
      seen.add(name);
      const explicit = /\[\d+\]/u.exec(name);
      const indexedList = explicit && name.slice(0, explicit.index);
      if (indexedList !== null && lists.has(indexedList)) {
        error("Mixed explicit and repeated indexes for " + indexedList);
      } else if (!list && name.includes("[]")) {
        error("Invalid repeated request key. Expected list[].field or list[].children[].field");
      }

      function checkControl(text: string, at = line) {
        const ref = control.exec(text);
        if (!ref) return;
        const matches = spec.elements.filter(e => e.id === ref[1]);
        const placementGroups = matches.length === 1 ? controlPlacements(ref[1]) : [];
        const hasRepeat = placementGroups.some(group => group.some(placement => placement.repeat));
        if (!checkControls && !hasRepeat) return;
        if (!matches.length) return error("Undeclared control " + text, at);
        if (matches.length > 1) return error("Ambiguous control " + text, at);
        if (ref[2] === "checked" && matches[0].type !== "Checkbox") {
          return error("Expected Checkbox for " + text, at, checkControls ? undefined : repeatControlCode);
        }
        if (!placements) return;
        const source = propertyString(matches[0], "src");
        const owner = source ? rowSource.exec(source)?.[1] : undefined;
        const expected = list ? ". Expected " + list + "[]" : ". Expected a standalone control";
        const mismatch = "Mismatched row source for " + text + expected;
        const sourceError = (message: string) => error(message, at, rowSourceCode);
        if (!hasRepeat) {
          if (owner !== list || (!owner && source?.includes("[]"))) sourceError(mismatch);
          return;
        }
        // Undefined is a standalone placement; null is a repeat with an unverifiable source.
        const repeatOwners = placementGroups.flatMap(group => group.map(({ repeat }) =>
          repeat ? repeatSource.exec(repeat.repeat?.src ?? "")?.[1] ?? null : undefined));
        if (placementGroups.some(group => group.length > 1) || repeatOwners.includes(null)) {
          sourceError("Cannot verify row source for " + text + ". Use a unique repeated placement with a data collection, or describe the mapping in params");
          return;
        }
        if (repeatOwners.some(repeatOwner => !repeatOwner || repeatOwner !== list)
          || (source && owner !== list && !repeatRowKey(source))) {
          sourceError(mismatch + " with consistent repeat.src and element src");
        }
      }
      checkControl(expression);
      if (sendWhen) {
        try { sendControls(sendWhen).forEach(text => checkControl(text, guardLine)); }
        catch { error("Invalid control condition " + sendWhen, guardLine); }
      }
    }
  }
  return diagnostics;
}

function operand(text: string, controls: Controls | undefined, engine: RequestEngine, guard: boolean): Decision {
  if (guard) return engine.condition(text, key => readControl(key, controls));
  if (!control.test(text)) return engine.value(text);
  try { return { status: "known", value: readControl(text, controls) }; }
  catch { return { status: "unknown", reason: "Missing or invalid control " + text }; }
}

function readControl(text: string, controls: Controls | undefined): unknown {
  const ref = control.exec(text)!;
  const item = controls && Object.hasOwn(controls, ref[1]) ? controls[ref[1]] : undefined;
  const value = item && Object.hasOwn(item, ref[2]) ? item[ref[2]] : undefined;
  if (value === undefined || (ref[2] === "checked" && typeof value !== "boolean")) {
    throw new Error("Missing or invalid control " + text);
  }
  return value;
}

export function requestGuard(process: MarkVSpecProcessStep, engine: RequestEngine): Decision {
  let pending: Decision | undefined;
  for (const [guards, skip] of [[process.when, false], [process.skipWhen, true]] as const) {
    for (const text of guards) {
      const result = engine.condition(text);
      if (result.status === "unknown") pending ??= result;
      else if (result.value === skip) return { status: "known", value: false };
    }
  }
  return pending ?? { status: "known", value: true };
}

export function requests(spec: Spec, source = decisions(spec), context: RowContext = {}) {
  const ordinary = source.forRequest();
  return groups(spec).map(({ step, fields, process, actionId }) => {
    const link = spec.initialLinks?.find(l => l.target === actionId);
    const engine = link ? source.forRequest(link.state) : ordinary;
    const guard = requestGuard(process, engine);
    const params = fields.flatMap(({ guardLine: _, ...field }) => {
      const { list, sendWhen, expression } = field;
      const nested = list?.includes("[]");
      const rows = nested ? undefined : list ? context.rows?.[list] : [context.elements];
      function evaluate(controls: Controls | undefined, index: number) {
        const name = list && index >= 0 ? field.name.replace("[]", "[" + index + "]") : field.name;
        const base = { ...field, name };
        const blocked = (reason: string) => ({ ...base, status: "blocked", reason });
        if (guard.status === "unknown") return blocked(guard.reason);
        if (!guard.value) return { ...base, status: "skipped", reason: "Process guard" };
        if (nested) return blocked("Nested rows unavailable: " + list + "[]");
        if (index < 0) return blocked("Unknown rows: " + list);
        if (sendWhen) {
          const condition = operand(sendWhen, controls, engine, true);
          if (condition.status === "unknown") return blocked(condition.reason);
          if (condition.value === false) return { ...base, status: "omitted", reason: "Condition false" };
        }
        const result = operand(expression, controls, engine, false);
        if (result.status === "unknown") return blocked(result.reason);
        const value = result.value;
        if (typeof value !== "string" && typeof value !== "boolean" && !Number.isSafeInteger(value)) {
          return blocked("Undefined wire representation");
        }
        return { ...base, status: "send", value, reason: "" };
      }
      return Array.isArray(rows) ? rows.map(evaluate) : [evaluate(undefined, -1)];
    });
    return { step, params, ready: guard.status === "known" && guard.value === true && !spec.diagnostics.some(d => d.severity === "error") && params.every(p => p.status !== "blocked") };
  });
}
