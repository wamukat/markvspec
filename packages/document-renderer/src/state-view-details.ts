import type { MarkVSpecParseResult, StateScreenReadModel } from "@markvspec/core/browser";

export function renderScenarioCases(model: StateScreenReadModel, label: string, escape: (value: string) => string): string {
  if (!model.scenarioCases?.length) return "";
  const references = model.scenarioCases.map(ref => `<code class="mm-inline-token">${escape(ref.raw)}</code>`);
  return `<div class="scenario-cases">${escape(label)}: ${references.join(", ")}</div>`;
}

// columns is metadata, not the number of columns drawn by the renderer.
export function renderLayoutNotes(columns: string | undefined, notes: string, escape: (value: string) => string): string {
  return columns ? `<div>columns: ${escape(columns)}</div>${notes}` : notes;
}

// Composed drawings omit the template's local marker numbers. Identify
// controls by their original IDs without implying a detail in this screen.
export function templateActionLabels(result: MarkVSpecParseResult): ReadonlyMap<string, string> | undefined {
  const template = result.screen.template;
  if (!template) return undefined;
  const labels = new Map<string, string>();
  const actions = result.actions.filter(action => action.documentRole === "template");
  for (const element of result.elements) {
    if (element.documentRole !== "template") continue;
    const ids = actions.filter(action =>
      action.id === element.properties.action || action.trigger?.elementId === element.id
    ).map(action => action.id);
    if (ids.length) labels.set(element.id, [template, element.id, ...ids].join(" / "));
  }
  return labels;
}
