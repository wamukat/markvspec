import { PARTIAL_REFERENCE_MAX_DEPTH } from "./project-loader.js";
import type { ReaderUse } from "./reader-model.js";
import type { MarkVSpecDiagnostic } from "./types.js";

export function readerDependencyDiagnostics(
  roots: readonly string[], dependencies: ReadonlyMap<string, ReaderUse[]>, uses: readonly ReaderUse[]
): MarkVSpecDiagnostic[] {
  const diagnostics: MarkVSpecDiagnostic[] = [];
  function report(edge: ReaderUse, message: string) {
    diagnostics.push({ severity: "error", code: "reader.dependency", message,
      sourcePath: edge.from.file, line: edge.from.occurrence.line });
  }

  // Count partials independently of the enclosing template. Check the template
  // recursion guard separately. Neither budget depends on the other one.
  for (const kind of ["partial", "template"] as const) {
    const visited = new Map<string, Set<number>>();
    const queue = roots.map(file => ({ file, depth: 0 }));
    // Equal depths have identical remaining budgets. Check each outgoing edge
    // at most limit + 1 times, even when many paths converge on the same file.
    for (const { file, depth } of queue) {
      const depths = visited.get(file) ?? new Set<number>();
      if (depths.has(depth)) continue;
      depths.add(depth);
      visited.set(file, depths);
      for (const edge of dependencies.get(file) ?? []) {
        const next = depth + (edge.kind === kind ? 1 : 0);
        if (next > PARTIAL_REFERENCE_MAX_DEPTH) {
          const label = kind === "partial" ? "Partial" : "Template";
          report(edge, label + " nesting exceeds maximum depth " + PARTIAL_REFERENCE_MAX_DEPTH + " at " + edge.id + ".");
        } else {
          queue.push({ file: edge.to, depth: next });
        }
      }
    }
  }

  // A static screen resolves partials by ID. Check only real uses within
  // each composition. Registration alone must not combine sibling screens.
  const used = new Map<string, Set<string>>();
  for (const use of uses) {
    if (!use.id || (use.kind !== "partial" && use.kind !== "display")) continue;
    const ids = used.get(use.from.file) ?? new Set<string>();
    ids.add(use.id);
    used.set(use.from.file, ids);
  }
  for (const root of roots) {
    const bindings = new Map<string, ReaderUse[]>();
    const reachable = new Set([root]);
    for (const file of reachable) {
      for (const edge of dependencies.get(file) ?? []) {
        if (edge.kind === "partial") {
          if (!edge.id || !used.get(file)?.has(edge.id)) continue;
          const entries = bindings.get(edge.id) ?? [];
          entries.push(edge);
          bindings.set(edge.id, entries);
        }
        reachable.add(edge.to);
      }
    }
    for (const [id, edges] of bindings) {
      if (new Set(edges.map(e => e.to)).size < 2) continue;
      const locations = edges.map(e => e.from.file + ":" + e.from.occurrence.line + " -> " + e.to).sort();
      for (const edge of edges) report(edge, "Conflicting definitions for " + id + ": " + locations.join(", "));
    }
  }
  return diagnostics;
}
