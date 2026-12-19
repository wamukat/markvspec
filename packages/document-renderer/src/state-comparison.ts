import {
  previewElementStatus, previewLayoutStatus, ruleVisibility, scenarioRouteValues,
  isPreviewEvaluableCondition, layoutConditionValues, propertyString, stateScreenLayoutsForModel,
  type MarkVSpecParseResult as Spec, type RendererMessages, type StateScreenReadModel as View
} from "@markvspec/core/browser";

type Layout = Spec["layoutGroups"][number];
type Viewport = { viewport?: string; models: View[] };

export function stateViewAnchor(result: Spec, model: View): string {
  // Separate segments even for identifiers containing punctuation.
  return "view-" + [result.screen.id, model.viewport, model.stateName, model.scenario ? model.title : ""]
    .map(part => Array.from(part ?? "", char => /[A-Za-z0-9-]/.test(char) ? char : "_" + char.codePointAt(0)!.toString(16) + "_").join(""))
    .join(".");
}

function layoutConditions(layout: Layout): string[] {
  return [...layoutConditionValues(layout, "visible when"), ...layoutConditionValues(layout, "hidden when")];
}

function comparisonCell(result: Spec, layout: Layout, model: View, elements: Map<string, Spec["elements"][number]>,
  layouts: Map<string, Layout>, parents: string[], messages: RendererMessages): string {
  const ids = model.renderedIds;
  const unknown = (conditions: string[]) => conditions.some(c =>
    !ids.knownConditions?.has(c) && !isPreviewEvaluableCondition(c, model.stateNames));
  const parts: string[] = [];
  if (unknown(layoutConditions(layout))) parts.push(messages.conditionNotEvaluated);
  const paths = ids.layoutAncestors?.get(layout.id);
  if (!ids.layoutIds.has(layout.id) || (paths && !paths.some(path =>
    path.length === parents.length && path.every((id, i) => id === parents[i])))) return parts.join(" ") || "—";
  const ancestors = parents.map(id => layouts.get(id)).filter((group): group is Layout => !!group);

  const options = {
    modelValues: model.modelValues, viewValues: model.viewValues, routeValues: scenarioRouteValues(model.scenarioRoute),
    ruleVisibility: ruleVisibility(result, model.stateName)
  };
  const status = previewLayoutStatus(layout, model.stateName, model.stateNames, options);
  const availability = [...ancestors, layout].flatMap(group =>
    [...layoutConditionValues(group, "disabled when"), ...layoutConditionValues(group, "enabled when")]);
  const disabled = status.disabled || ancestors.some(group =>
    previewLayoutStatus(group, model.stateName, model.stateNames, options).disabled);
  if (disabled) parts.push(messages.conditionDisabledShort);
  else if (availability.length && !unknown(availability)) parts.push(messages.conditionEnabledShort);
  if (unknown(availability)) parts.push(messages.conditionNotEvaluated);
  if (status.selected) parts.push(messages.comparisonSelected);
  if (status.active) parts.push(messages.controlledActiveInThisState);
  if (layout.partial?.id) {
    const mapped = layout.partial.states[model.stateName ?? ""];
    parts.push([layout.partial.id, mapped].filter(Boolean).join(" → "));
  }
  for (const item of layout.items) {
    const id = item.type === "field" ? item.elementId : item.type === "contains" ? item.targetId : undefined;
    const element = id && elements.get(id);
    if (!element || !ids.elementIds.has(element.id)) continue;
    const conditionalParent = [...ancestors, layout].some(group => unknown(layoutConditions(group)));
    const uncertain = conditionalParent || unknown([...element.visibleWhen, ...element.hiddenWhen, ...element.disabledWhen,
      ...element.openWhen, ...element.tabs.flatMap(item => item.activeWhen), ...element.accordionItems.flatMap(item => item.openWhen),
      ...element.actionMenuItems.flatMap(item => item.disabledWhen)]);
    const control = previewElementStatus(element, model.stateName, model.stateNames, options);
    parts.push([propertyString(element, "marker"), element.id, control.disabled ? messages.conditionDisabledShort : "",
      control.open ? messages.comparisonOpen : "", control.tab, control.accordion,
      ...control.disabledItems.map(label => label + " " + messages.conditionDisabledShort),
      uncertain ? messages.conditionNotEvaluated : ""].filter(Boolean).join(" "));
  }
  return parts.join(" · ") || "—";
}

export function renderStateComparison(result: Spec, views: Viewport[], messages: RendererMessages,
  escape: (text: string) => string): string {
  const elements = new Map(result.elements.map(element => [element.id, element]));
  const sections = views.map(({ viewport, models }) => {
    const states = models.filter(model => model.stateName && !model.scenario);
    if (states.length < 2) return "";
    const layouts = new Map(states.flatMap(model =>
      stateScreenLayoutsForModel(result, model).map(layout => [layout.id, layout] as const)));
    const columns = [...layouts.values()].flatMap(layout => {
      // A reusable group can be enabled in one branch and disabled in another.
      const paths = new Map<string, string[]>();
      for (const model of states) {
        for (const path of model.renderedIds.layoutAncestors?.get(layout.id) ?? []) {
          paths.set(JSON.stringify(path), path);
        }
      }
      const heading = [propertyString(layout, "marker"), layout.name, layout.id].filter(Boolean).join(" · ");
      return [...paths.values()].map(parents => ({
        heading: paths.size > 1 ? [...parents, heading].join(" → ") : heading,
        cells: states.map(model => comparisonCell(result, layout, model, elements, layouts, parents, messages))
      }));
    }).filter(column => new Set(column.cells).size > 1);
    const tables: string[] = [];
    // Repeat the state axis for each printable group. Keep a state index even with no changing placements.
    for (let offset = 0; offset < Math.max(1, columns.length); offset += 4) {
      const group = columns.slice(offset, offset + 4);
      const rows = states.map((state, index) => {
        const link = (model: View, title: string) =>
          `<a href="#${stateViewAnchor(result, model)}">${escape(title)}</a>`;
        const examples = models.filter(m => m.scenario && m.stateName === state.stateName)
          .map(m => `<small>↳ ${link(m, m.title)}</small>`).join("");
        const badge = state.initial ? `<span class="state-badge">★ ${escape(messages.initial)}</span>` : "";
        return `<tr><th scope="row">${link(state, state.stateName!)}${badge}${examples}</th>` +
          group.map(column => `<td data-region="${escape(column.heading)}">${escape(column.cells[index])}</td>`).join("") + "</tr>";
      });
      tables.push(`<div class="spec-table-wrap" tabindex="0"><table class="spec-table"><thead><tr><th scope="col">${escape(messages.state)}</th>` +
        group.map(column => `<th scope="col">${escape(column.heading)}</th>`).join("") +
        `</tr></thead><tbody>${rows.join("")}</tbody></table></div>`);
    }
    return `<h4>${escape(viewport || messages.default)}</h4>${tables.join("")}`;
  }).join("");
  return sections ? `<div class="state-comparison" data-mm-render-key="states:comparison" id="state-comparison"><h3>${escape(messages.stateComparison)}</h3><p>${escape(messages.comparisonGuide)}</p>${sections}</div>` : "";
}
