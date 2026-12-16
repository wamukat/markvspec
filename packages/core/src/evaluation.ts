import { initialRun } from "./initial-display.js";
import type { MarkVSpecParseResult } from "./types.js";
import { receiveEntry, type Received } from "./entry-points.js";

export interface Snapshot {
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
  if (input?.status === "invalid") return input;
  const run = !input || (input.status === "accepted" && (snapshot.point ?? "GET route") === "GET route")
    ? initialRun(spec, snapshot.branch) : undefined;
  const initialization = run?.(snapshot.discarded ? "discard" : "display");
  return { status: input?.status ?? "ready", input, initialization };
}
