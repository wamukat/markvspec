import { formatRepeatScalar, isPreviewEvaluableCondition, isRepeatRowCondition, matchedFieldValidations, propertyString, validationMarker, validationRun } from "@markvspec/core/browser";
import type { MarkVSpecParseResult, RendererMessages, StateScreenReadModel } from "@markvspec/core/browser";

export function isStateViewConditionEvaluable(
  condition: string,
  owner: { documentRole?: "template" },
  screenStateNames: ReadonlySet<string>,
  model?: StateScreenReadModel
): boolean {
  if (isRepeatRowCondition(condition)) return true;
  const frame = owner.documentRole === "template" ? model?.templatePreview : undefined;
  if (frame) {
    return isPreviewEvaluableCondition(condition, frame.stateNames) || frame.ruleVisibility?.(condition) !== undefined;
  }
  return isPreviewEvaluableCondition(condition, screenStateNames) || Boolean(model?.renderedIds.knownConditions?.has(condition));
}

export function renderRepeatChoiceSpecification(
  element: MarkVSpecParseResult["elements"][number],
  label: (key: keyof RendererMessages) => string,
  escape: (value: string) => string,
  renderValue: (value: string) => string
): string[] {
  if (element.type !== "ChoiceGroup") return [];
  const mapping = element.choiceOptions;
  const fields: Array<[keyof RendererMessages, string | undefined]> = [
    ["repeatChoiceMode", propertyString(element, "multiple when")],
    ["options", mapping?.src],
    ["label", mapping?.label],
    ["value", mapping?.value],
    ["repeatSelection", mapping?.selected]
  ];
  return fields.flatMap(([key, value]) => value ? [`${escape(label(key))}: ${renderValue(value)}`] : []);
}

export function renderRepeatScenarioRows(
  rows: NonNullable<StateScreenReadModel["scenarioSamples"][number]["rows"]>,
  escape: (value: string) => string
): string {
  const entries = rows.rows.map((row) => {
    const fields = Object.entries(row.values ?? {}).map(([key, value]) => {
      const rendered = typeof value === "object" ? renderRepeatScenarioRows(value, escape) || "<code>[]</code>"
        : `<code>${escape(formatRepeatScalar(value, row.fields[key]))}</code>`;
      return `<li><strong>${escape(key)}</strong> ${rendered}</li>`;
    }).join("");
    return `<li><ul>${fields}</ul></li>`;
  }).join("");
  return entries ? `<ol>${entries}</ol>` : "";
}

export function renderScenarioCases(model: StateScreenReadModel, label: string, escape: (value: string) => string): string {
  const composition = model.scenarioComposition;
  if (!composition || (!composition.screen.scenario?.template && !composition.screen.scenario?.partials)) {
    if (!model.scenarioCases?.length) return "";
    const references = model.scenarioCases.map(ref => `<code class="mm-inline-token">${escape(ref.raw)}</code>`);
    return `<div class="scenario-cases">${escape(label)}: ${references.join(", ")}</div>`;
  }

  // Keep references bound to their declaring document, even when action and case IDs coincide.
  const groups: string[] = [];
  function addCases(doc: NonNullable<StateScreenReadModel["scenarioComposition"]>["screen"], owner: string, placement?: string) {
    const scenario = doc.scenario;
    if (!scenario?.cases.length) return;
    const id = doc.result.screen.id ?? "";
    const source = placement ? ` data-mm-source-document="${escape(id)}"` : "";
    function anchor(key: string, line?: number) {
      if (!line) return "";
      const uid = [model.viewport, model.stateName, model.title, placement, id, key].join(":");
      return ` data-mm-source-anchor="scenario:${escape(uid)}" data-mm-source-start-line="${line}"${source}`;
    }
    const title = owner ? `${owner}（${scenario.name}）` : scenario.name;
    const origin = `<span${anchor(scenario.name, scenario.location.line)}>${escape(title)}</span>`;
    const refs = scenario.cases.map(ref => {
      const action = doc.result.actions.find(item => item.id === ref.actionId);
      const process = action?.processSteps.find(item => item.marker === ref.processMarker);
      const outcomes = process?.outcomes.filter(item => item.result === ref.caseName);
      const outcome = outcomes?.length === 1 && !outcomes[0].additionalCaseLocations?.length ? outcomes[0] : undefined;
      return `<code class="mm-inline-token"${anchor(ref.raw, outcome?.location?.line)}>${escape(ref.raw)}</code>`;
    });
    groups.push(`${origin} · ${refs.join(", ")}`);
  }
  addCases(composition.screen, "");
  const frame = composition.template;
  if (frame) addCases(frame, frame.result.screen.title || frame.result.screen.id || "", "template");
  for (const [host, child] of composition.partials) {
    addCases(child, child.placement?.name || host, host);
  }
  return groups.length ? `<div class="scenario-cases">${escape(label)}: ${groups.join("<br>")}</div>` : "";
}

// columns is metadata, not the number of columns drawn by the renderer.
export function renderLayoutNotes(columns: string | undefined, notes: string, escape: (value: string) => string): string {
  return columns ? `<div>columns: ${escape(columns)}</div>${notes}` : notes;
}

// A badge has its own visibility rule. Keep the control's required flag
// separate from server checks on the repeated field in both output formats.
export function createMatchedFieldSummary(
  result: MarkVSpecParseResult,
  viewport: string | undefined,
  label: (key: keyof RendererMessages) => string,
  escape: (value: string) => string
) {
  const fields = matchedFieldValidations(result, viewport ?? "");
  return (id: string, required: string, input: string) => {
    const markers: string[] = [];
    const rules: string[] = [];
    for (const validation of fields.get(id) ?? []) {
      const check = propertyString(validation, "check");
      if (!check || validationRun(validation) !== "server") continue;
      const marker = validationMarker(validation);
      const when = propertyString(validation, "when");
      markers.push(marker);
      rules.push(`<div class="spec-section"><strong>${escape(marker)}</strong><br>` +
        (when ? escape(label("conditionWhenShort") + ": " + when) + "<br>" : "") +
        escape(check) + "</div>");
    }
    if (!markers.length) return { required, input };
    return {
      required: escape(label("element")) + ": " + required + "<br>" +
        escape(label("validationRunServer") + ": " + markers.join(", ")),
      input: input + rules.join("")
    };
  };
}
