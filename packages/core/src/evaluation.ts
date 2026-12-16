import type { MarkVSpecParseResult } from "./types.js";
import { receiveEntry, type Received } from "./entry-points.js";

export interface Snapshot {
  point?: string;
  query?: Received | string;
  model?: Record<string, unknown>;
}

export function evaluateScreen(spec: MarkVSpecParseResult, snapshot: Snapshot = {}) {
  if (spec.diagnostics.some(d => d.severity === "error")) return { status: "invalid", diagnostics: spec.diagnostics };
  const received = typeof snapshot.query === "string" ? new URLSearchParams(snapshot.query) : snapshot.query;
  const input = spec.entryPoints ? receiveEntry(spec, received, snapshot.point) : undefined;
  if (input?.status === "invalid") return input;
  return { status: input?.status ?? "ready", input };
}
