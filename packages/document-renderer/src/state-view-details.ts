import type { StateScreenReadModel } from "@markvspec/core/browser";

export function renderScenarioCases(model: StateScreenReadModel, label: string, escape: (value: string) => string): string {
  if (!model.scenarioCases?.length) return "";
  const references = model.scenarioCases.map(ref => `<code class="mm-inline-token">${escape(ref.raw)}</code>`);
  return `<div class="scenario-cases">${escape(label)}: ${references.join(", ")}</div>`;
}

// columns is metadata, not the number of columns drawn by the renderer.
export function renderLayoutNotes(columns: string | undefined, notes: string, escape: (value: string) => string): string {
  return columns ? `<div>columns: ${escape(columns)}</div>${notes}` : notes;
}
