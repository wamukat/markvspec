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
    const stateNames = new Set(partial.states.map((state) => state.name));
    for (const [parent, state] of Object.entries(reference.states)) {
      if (state && !stateNames.has(state)) {
        diagnostics.push({
          severity: "warning",
          message: `${contextPartialId ? `Partial ${contextPartialId} ` : ""}Layout ${group.id} references missing partial state ${state} in ${reference.id}.`,
          line: reference.propertyLocations[`states ${parent}`]?.[0]?.line ?? reference.location.line
        });
      }
    }
  }
  return diagnostics;
}
