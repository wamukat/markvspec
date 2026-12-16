import { decisions, sendControls, type Decision, type RequestEngine } from "./decisions.js";
import type { MarkdownDocument } from "./markdown-document.js";
import type { MarkVSpecProcessStep, MarkVSpecParseResult as Spec } from "./types.js";

type Controls = Record<string, Record<string, unknown>>;
export interface RowContext {
  rows?: Record<string, Controls[]>;
  elements?: Controls;
}
const prefix = "request.params.";
const control = /^(E-[\p{L}\p{N}_-]+)\.(checked|value)$/u;
const repeated = /^([\p{L}\p{N}_-]+)\[\]\.[\p{L}\p{N}_-]+$/u;

function groups(spec: Spec) {
  return spec.actions.flatMap(a => a.processSteps.map(p => ({
    process: p,
    actionId: a.id,
    step: a.id + "." + (p.marker ?? p.name),
    fields: p.details.filter(d => d.key.startsWith(prefix)).map(d => {
      const name = d.key.slice(prefix.length);
      return { name, list: repeated.exec(name)?.[1], expression: d.value, sendWhen: d.sendWhen, line: d.location.line };
    })
  }))).filter(g => g.fields.length);
}

export function checkSending(_doc: MarkdownDocument, spec: Spec) {
  for (const { fields } of groups(spec)) {
    if (!fields.some(f => f.sendWhen || f.name.includes("[]"))) continue;
    const lists = new Set(fields.map(field => field.list).filter(Boolean));
    const seen = new Set<string>();
    for (const { name, list, expression, sendWhen, line } of fields) {
      const error = (message: string) => spec.diagnostics.push({ severity: "error", line, message: name + ": " + message });
      const explicit = /^([^\[]+)\[\d+\]/u.exec(name);
      if (explicit && lists.has(explicit[1])) error("Mixed explicit and repeated indexes");
      if (seen.has(name) || (!list && name.includes("[]"))) error("Duplicate or ambiguous request key");
      seen.add(name);
      const operands = [expression];
      if (sendWhen) {
        try { operands.push(...sendControls(sendWhen)); }
        catch { error("Invalid control condition " + sendWhen); }
      }
      for (const text of operands) {
        const ref = control.exec(text);
        if (!ref) continue;
        const matches = spec.elements.filter(e => e.id === ref[1]);
        const source = String(matches[0]?.properties.src ?? "");
        const owner = /^\$\{data\.([^.[\]]+)\[\]\.[^.[\]]+\}$/u.exec(source)?.[1];
        if (matches.length !== 1 || (ref[2] === "checked" && matches[0].type !== "Checkbox") ||
            owner !== list || (!owner && source.includes("[]"))) error("Cannot resolve same-row control " + text);
      }
    }
  }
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
    const params = fields.flatMap(field => {
      const { list, sendWhen, expression } = field;
      const rows = list ? context.rows?.[list] : [context.elements];
      function evaluate(controls: Controls | undefined, index: number) {
        const name = list && index >= 0 ? field.name.replace("[]", "[" + index + "]") : field.name;
        const base = { ...field, name };
        const blocked = (reason: string) => ({ ...base, status: "blocked", reason });
        if (guard.status === "unknown") return blocked(guard.reason);
        if (!guard.value) return { ...base, status: "skipped", reason: "Process guard" };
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
