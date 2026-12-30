import type { ReaderDocument, ReaderUse } from "./reader-model.js";
import type { MarkVSpecDiagnostic } from "./types.js";

export function readerDependencies(
  entry: string, documents: ReadonlyMap<string, ReaderDocument>,
  dependencies: ReadonlyMap<string, ReaderUse[]>, uses: readonly ReaderUse[]
) {
  const diagnostics: MarkVSpecDiagnostic[] = [];
  function report(edge: ReaderUse, message: string) {
    diagnostics.push({ severity: "error", code: "reader.dependency", message,
      sourcePath: edge.from.file, line: edge.from.occurrence.line });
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
  // Unplaced declarations have their own views. Validate those components
  // independently rather than merging their IDs into the containing screen.
  // Keep explicit entry points even in a malformed cycle. Inferring them
  // from zero incoming edges would hide conflicts in other branches.
  const roots = new Set([entry]);
  for (const use of uses) if (use.kind === "registration") roots.add(use.to);
  for (const [file, edges] of dependencies) {
    for (const edge of edges) {
      if (edge.kind === "partial" && edge.id && !used.get(file)?.has(edge.id)) roots.add(edge.to);
    }
  }
  function bindingsFor(root: string) {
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
    return bindings;
  }
  for (const root of roots) {
    const screen = documents.get(root)?.definition.screen;
    if (!screen) continue;
    for (const [id, edges] of bindingsFor(root)) {
      if (screen.type === "partial" && id === screen.id) {
        for (const edge of edges) {
          if (edge.to !== root) report(edge, "Circular partial reference to " + id + " in " + root + " via " + edge.to + ".");
        }
      }
      if (new Set(edges.map(e => e.to)).size < 2) continue;
      const locations = edges.map(e => e.from.file + ":" + e.from.occurrence.line + " -> " + e.to).sort();
      for (const edge of edges) report(edge, "Conflicting definitions for " + id + ": " + locations.join(", "));
    }
  }
  function partialsFor(file: string) {
    // Composition diagnostics also run when the dependency graph has errors.
    const partials = new Map<string, ReaderDocument["composed"]>();
    for (const [id, edges] of bindingsFor(file)) {
      const paths = new Set(edges.map(edge => edge.to));
      if (paths.size !== 1) continue;
      const target = documents.get(edges[0].to)?.composed;
      if (target?.screen.type === "partial" && target.screen.id === id) partials.set(id, target);
    }
    return partials;
  }
  return { diagnostics, partialsFor };
}
