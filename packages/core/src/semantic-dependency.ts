import type { SemanticDependency } from "./markdown-section-semantic.js";

export function referenceDependency(sourceId: string, targetId: string, kind: "references" | "validates" | "derives" = "references"): SemanticDependency {
  return {
    source: { type: "entity", id: sourceId },
    target: { type: "entity", id: targetId },
    direction: "source-invalidates-target",
    kind
  };
}

export function renderDependency(sectionId: string, renderKey: string): SemanticDependency {
  return {
    source: { type: "section", id: sectionId },
    target: { type: "render", id: renderKey },
    direction: "source-invalidates-target",
    kind: "renders"
  };
}
