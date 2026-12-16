import type { MarkVSpecDiagnostic, MarkVSpecParseResult as Spec } from "./types.js";
import type { MarkdownDocument } from "./markdown-document.js";
import { decisions } from "./decisions.js";
import { readScreenData } from "./screen-data.js";

export interface Transfer {
  operation: string;
  endpoint: string;
  branch: string;
  model?: string;
  line: number;
}

export function parseTransfers(_document: MarkdownDocument, spec: Spec) {
  for (const action of spec.actions) for (const step of action.processSteps) for (const outcome of step.outcomes) {
    const branch = [spec.screen.id, action.id, step.marker, outcome.result].join(".");
    for (const { key, value, location } of outcome.transfers ?? []) {
      const line = location.line;
      const match = /^([\p{L}\p{N}_.-]+)(?: = \$\{model\.([\p{L}\p{N}_-]+)\})?$/u.exec(value);
      const endpoint = key === "save" ? branch + "." + match?.[1] : match?.[1];
      const model = match?.[2];
      if (!step.marker || !endpoint || endpoint.split(".").length !== 5 ||
          (key === "discard" ? !!model : !spec.screenData?.some(data => data.name === model)) ||
          spec.transfers?.some(t => t.branch === branch && t.endpoint === endpoint && t.operation === key)) {
        spec.diagnostics.push({ severity: "error", message: "Invalid or duplicate transfer: " + value, line });
        continue;
      }
      (spec.transfers ??= []).push({ operation: key, endpoint, model, line, branch });
    }
  }
}

export function transferDiagnostics(spec: Spec, screens: Spec[]): MarkVSpecDiagnostic[] {
  const diagnostics: MarkVSpecDiagnostic[] = [];
  for (const transfer of spec.transfers ?? []) {
    if (transfer.operation === "save") continue;
    const { endpoint, line } = transfer;
    const error = (message: string) => diagnostics.push({ severity: "error", line, message: endpoint + ": " + message });
    const owners = screens.filter(s => s.screen.id === endpoint.split(".")[0]);
    const publications = owners.flatMap(owner => (owner.transfers ?? []).filter(t => t.operation === "save" && t.endpoint === endpoint));
    if (owners.length !== 1 || publications.length !== 1) {
      error("Missing or ambiguous publication");
      continue;
    }
    if (!transfer.model) continue;
    const source = owners[0].screenData?.find(d => d.name === publications[0].model);
    const dest = spec.screenData?.find(d => d.name === transfer.model);
    if (!source || !dest || source.type !== dest.type) {
      error("Incompatible transfer type");
      continue;
    }
    for (const field of dest.fields) {
      const from = source.fields.find(f => f.name === field.name);
      if (!from && source.source.startsWith("external ")) {
        diagnostics.push({ severity: "info", line, message: "Unverified external field: " + source.source + "." + field.name });
      } else if (!from || from.type !== field.type || (from.nullable && !field.nullable)) {
        error("Missing or incompatible field " + field.name);
      } else if (from.requiredWhen && from.requiredWhen.replace("model." + source.name + ".", "model." + dest.name + ".") !== field.requiredWhen) {
        error("Insufficient conditional supply for " + field.name);
      }
    }
  }
  return diagnostics;
}

export function applyTransfers(spec: Spec, branch: string, supplied: Record<string, unknown> = {}, saved: Record<string, unknown> = {}) {
  const model = { ...supplied };
  const handoffs = { ...saved };
  const operations = spec.transfers?.filter(t => t.branch === spec.screen.id + "." + branch);
  if (!operations?.length && spec.actions.some(a => a.processSteps.some(p =>
    p.outcomes.some(o => [a.id, p.marker, o.result].join(".") === branch)))) {
    return { status: "applied" as const, model, handoffs };
  }
  if (!operations?.length) return { status: "invalid" as const, reason: "Unknown transfer case " + branch };
  for (const t of operations) {
    const saving = t.operation === "save";
    const source = saving ? model : handoffs;
    const key = saving ? t.model! : t.endpoint;
    if (!Object.hasOwn(source, key) || source[key] === undefined) {
      return { status: "invalid" as const, reason: "Missing payload " + key };
    }
    const value = source[key];
    if (t.model) {
      const data = spec.screenData!.find(d => d.name === t.model)!;
      const current = { ...model, [t.model]: value };
      const engine = decisions(spec, { model: current });
      if (value === null || (data.type === "integer" ? !Number.isSafeInteger(value) : typeof value !== data.type || Array.isArray(value))) {
        return { status: "invalid" as const, reason: "Invalid payload " + t.model };
      }
      for (const field of data.fields) {
        const path = t.model + "." + field.name;
        const item = readScreenData(path, current);
        if (item.status !== "supplied") {
          if (field.requiredWhen) {
            const check = engine.condition(field.requiredWhen);
            if (check.status === "unknown") return { status: "invalid" as const, reason: check.reason };
            if (check.value === false) continue;
          }
          return { status: "invalid" as const, reason: "Missing field " + path };
        }
        if (item.value === null ? !field.nullable : field.type === "integer" ? !Number.isSafeInteger(item.value) : typeof item.value !== field.type) {
          return { status: "invalid" as const, reason: "Invalid field " + path };
        }
      }
      if (saving) handoffs[t.endpoint] = value;
      else Object.defineProperty(model, t.model, { value, enumerable: true, configurable: true });
    }
    if (t.operation === "discard" || t.operation === "consume") delete handoffs[t.endpoint];
  }
  return { status: "applied" as const, model, handoffs };
}
