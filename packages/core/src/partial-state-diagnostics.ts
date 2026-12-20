import { resolveDisplayState } from "./display-state.js";
import { allResolvedLayoutGroups } from "./layout-resolution.js";
import type { MarkVSpecDiagnostic, MarkVSpecParseResult } from "./types.js";

/** Check the original host layouts so warnings point to the declaring state map. */
export function partialStateDiagnostics(
  result: MarkVSpecParseResult,
  partials: ReadonlyMap<string, MarkVSpecParseResult>,
  contextPartialId?: string
): MarkVSpecDiagnostic[] {
  const diagnostics: MarkVSpecDiagnostic[] = [];
  for (const group of allResolvedLayoutGroups(result)) {
    const reference = group.partial;
    const partial = reference?.id && partials.get(reference.id);
    if (!reference || !partial) {
      continue;
    }
    const states = new Map(partial.states.map(state => [state.name, state]));
    for (const [parent, state] of Object.entries(reference.states)) {
      const selected = states.get(state);
      if (state && (!selected || selected.preInitial)) {
        const fallback = resolveDisplayState(partial);
        const reason = selected ? "pre-initial" : "missing";
        diagnostics.push({
          severity: "warning",
          message: `${contextPartialId ? `Partial ${contextPartialId} ` : ""}Layout ${group.id} references ${reason} partial state ${state} in ${reference.id}.` +
            (selected && fallback ? ` Using ${fallback.name}.` : ""),
          line: reference.propertyLocations[`states ${parent}`]?.[0]?.line ?? reference.location.line
        });
      }
    }
  }
  return diagnostics;
}
