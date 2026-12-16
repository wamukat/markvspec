import { displayReferences, type DisplayContext } from "./display-references.js";
import { requests, type RowContext } from "./sending.js";
import { applyTransfers } from "./handoffs.js";
import { decisions } from "./decisions.js";
import { initialRun } from "./initial-display.js";
import type { MarkVSpecParseResult } from "./types.js";
import { receiveEntry, type Received } from "./entry-points.js";

export interface Snapshot extends DisplayContext, RowContext {
  transferCase?: string;
  handoffs?: Record<string, unknown>;
  branch?: string;
  discarded?: boolean;
  point?: string;
  query?: Received | string;
  model?: Record<string, unknown>;
}

export function evaluateScreen(spec: MarkVSpecParseResult, snapshot: Snapshot = {}) {
  if (spec.diagnostics.some(d => d.severity === "error")) return { status: "invalid", diagnostics: spec.diagnostics };
  const received = typeof snapshot.query === "string" ? new URLSearchParams(snapshot.query) : snapshot.query;
  const input = spec.entryPoints ? receiveEntry(spec, received, snapshot.point) : undefined;
  if (input?.status === "invalid") return { status: "invalid", errors: input.errors };
  const model = snapshot.model || input?.model ? { ...snapshot.model } : undefined;
  if (model && input?.model) {
    for (const [name, value] of Object.entries(input.model)) {
      const current = Object.hasOwn(model, name) ? model[name] : undefined;
      const merged = current && typeof current === "object" && value && typeof value === "object"
        ? { ...current, ...value } : value;
      Object.defineProperty(model, name, { value: merged, enumerable: true, configurable: true, writable: true });
    }
  }
  const transfer = snapshot.transferCase ? applyTransfers(spec, snapshot.transferCase, model, snapshot.handoffs) : undefined;
  if (transfer?.status === "invalid") return { status: "invalid", reason: transfer.reason };
  const engine = decisions(spec, { ...snapshot, model: transfer?.model ?? model, entry: input?.entry, phase: snapshot.phase ?? "display" });
  const projections = requests(spec, engine, snapshot);
  const run = !input || (input.status === "accepted" && (snapshot.point ?? "GET route") === "GET route")
    ? initialRun(spec, snapshot.branch, engine, projections) : undefined;
  const initialization = run?.(snapshot.discarded ? "discard" : "display");
  const validations = Object.fromEntries(spec.validations.flatMap(v => typeof v.properties.when === "string"
    ? [[v.id, engine.condition(v.properties.when)]] : []));
  const visibility = Object.fromEntries(spec.elements.filter(e => e.visibleWhen.length)
    .map(e => [e.id, e.visibleWhen.map(text => engine.condition(text))]));
  const display = displayReferences(spec, { ...snapshot, model: transfer?.model ?? model });
  return { display, requests: projections, transfer, visibility, status: input?.status ?? "ready", input, initialization, results: engine.results(), validations };
}
