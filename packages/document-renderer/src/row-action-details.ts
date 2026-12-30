import {
  formatRepeatScalar,
  resolveDisplayMatchForPreview,
  resolveMarkVSpecRowFrom,
  type MarkVSpecParseResult,
  type RendererMessages,
  type StateScreenReadModel
} from "@markvspec/core/browser";

type Step = MarkVSpecParseResult["actions"][number]["processSteps"][number];
type Display = NonNullable<Step["display"]>;
type Escape = (value: string) => string;

export interface RowActionDetailsPresenter {
  origin(step: Step): string;
  match(effect: Display, allMatchingRowsLabel?: string): string;
}

export function createRowActionDetailsPresenter(
  result: MarkVSpecParseResult,
  views: readonly StateScreenReadModel[],
  messages: RendererMessages,
  text: Escape,
  line: (location: { line: number }) => string = location => `L${location.line}`
): RowActionDetailsPresenter {
  const code = (value: string) => `<code>${text(value)}</code>`;
  const source = (location: { line: number } | undefined) =>
    location ? ` <span class="process-card-meta">${line(location)}</span>` : "";
  const list = (items: string[]) => items.length ? `<ul class="spec-list">${items.map(item => `<li>${item}</li>`).join("")}</ul>` : "";

  return {
    origin(step) {
      const binding = resolveMarkVSpecRowFrom(result, step);
      if (!binding) return "";
      const { declaration, viewports } = binding;
      const viewportRows = viewports.map(view => {
        const repeat = view.placements[0]?.repeat;
        const status = view.status === "resolved" && repeat
          ? `${code(repeat.id)} · ${text(messages.rowFromClicked)}${repeat.repeat?.src ? ` · ${code(repeat.repeat.src)}` : ""}`
          : text(view.status === "ambiguous" ? messages.rowFromAmbiguous
            : view.status === "outside-repeat" ? messages.rowFromOutside : messages.rowFromUnplaced);
        return `${text(view.viewport)} · ${status}`;
      });
      if (!viewportRows.length) viewportRows.push(text(messages.rowFromUnplaced));
      return `${code(declaration.elementId)}${source(declaration.location)}${list(viewportRows)}`;
    },
    match(effect, allMatchingRowsLabel) {
      if (effect.matchBy === undefined) return "";
      const authored = code(effect.matchBy) + source(effect.propertyLocations["match by"]?.[0]);
      const scenarios = views.filter(view => view.displayEffects.includes(effect));
      if (!scenarios.length) return authored + ` · ${text(messages.displayMatchNotSampled)}`;
      return authored + list(scenarios.map(view => {
        const heading = view.viewport ? `${text(view.viewport)} · ${text(view.title)}` : text(view.title);
        const sampleOverrides = Object.fromEntries(view.scenarioSamples.map(sample => [sample.elementId, sample]));
        const match = resolveDisplayMatchForPreview(result, effect, view.viewport ?? "", { sampleOverrides, templatePreview: view.templatePreview });
        if (!match) return `${heading} · ${text(messages.displayMatchUnresolved)}`;
        const contract = `${heading} · ${code(match.validationId)} → ${code(match.layout.id)}`;
        if (!match.violations) return `${contract} · ${text(messages.displayMatchNoViolationSample)}`;
        if (!match.violations.length) return `${contract} · ${text(messages.displayMatchEmptyViolations)}`;
        if (!match.displayRows) return `${contract} · ${text(messages.displayMatchNoRows)}`;
        const displayRows = match.displayRows;
        const keys = match.violations.map(violation => {
          const rows = (violation.matchedRows ?? []).map(row =>
            messages.displayMatchRow.replace("{row}", String(displayRows.indexOf(row) + 1)));
          const target = rows.join(", ") || (match.unknownDisplayRows.length ? messages.displayMatchUnknownRows : messages.displayMatchNoTarget);
          const label = rows.length > 1 && allMatchingRowsLabel ? ` · ${text(allMatchingRowsLabel)}` : "";
          const key = formatRepeatScalar(violation.key, violation.source?.fields[match.key]);
          return `${code(key)} → ${text(target)}${label}`;
        });
        if (match.unknownDisplayRows.length) keys.push(text(messages.displayMatchUnknownRows));
        return contract + list(keys);
      }));
    }
  };
}

export function renderRowStepDetails(
  presenter: RowActionDetailsPresenter, step: Step, messages: RendererMessages, text: Escape
): string {
  const origin = presenter.origin(step);
  const match = step.display && presenter.match(step.display);
  return (origin ? `<div class="spec-section process-row-origin"><strong>${text(messages.rowFromOrigin)}</strong> ${origin}</div>` : "")
    + (match ? `<div class="spec-section process-row-match"><strong>${text(messages.displayMatchBy)}</strong> ${match}</div>` : "");
}
