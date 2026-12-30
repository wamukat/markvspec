import { createMatchedFieldSummary, isStateViewConditionEvaluable, renderLayoutNotes } from "../state-view-details.js";
import { renderActionOrigins } from "../action-origins.js";
import { escapeHtml, renderPlacementConditions } from "../index.js";
import type { MarkVSpecParseResult, MessageKey } from "@markvspec/core";
import {
  consecutiveRowspans,
  rowspanPrefixCells,
  stringProperty,
  type TableCell
} from "./design-document-renderer.js";
import {
  formControlSpecForElement,
  layoutConditionValues,
  layoutDisplaySettings,
  propertyString,
  stateScreenElementGroups,
  stateScreenControlledPanelPlacementsForModel,
  stateScreenLayoutsForModel,
  stateScreenUnplacedLayoutIdsForModel,
  type ControlledPanelPlacement,
  type DisplayContentSpecRow,
  type StateScreenReadModel
} from "@markvspec/core";
import { markRepeatedHiddenEmptyHtml } from "./preview-html-postprocess.js";

type ParsedElement = MarkVSpecParseResult["elements"][number];
type ParsedAction = MarkVSpecParseResult["actions"][number];
type ParsedLayout = MarkVSpecParseResult["layoutGroups"][number];

export interface StateViewSpecTableHelpers {
  label(key: MessageKey): string;
  conditionLabel(key: string): string;
  text(value: string | undefined): string;
  renderLocalizedTable(headers: string[], rows: Array<Array<string | undefined>>): string;
  renderLocalizedTableWithCells(headers: string[], rows: TableCell[][]): string;
  markerBadgeForId(id: string | undefined, linkAction?: boolean): string;
  renderDetailRefId(id: string): string;
  renderEntityRef(id: string, linkAction?: boolean): string;
  renderLayoutRef(layout: ParsedLayout): string;
  renderIcon(name: "eye-off"): string;
  renderEntityOverview(lines: string[]): string;
  renderEntityNotes(notes: string[]): string;
  renderElementTypeSummary(element: ParsedElement): string;
  renderElementActionReferences(element: ParsedElement): string;
  renderElementDescription(element: ParsedElement): string;
  renderRequiredSpec(element: ParsedElement): string;
  renderFormControlValue(element: ParsedElement, sampleValue: string | undefined): string;
  renderFormControlSource(element: ParsedElement): string;
  renderInputSpec(element: ParsedElement): string;
  renderElementConditionSummary(element: ParsedElement, model?: StateScreenReadModel): string;
  renderContentElementState(element: ParsedElement): string;
  renderDisplayContentValue(element: ParsedElement, value: string, sections?: DisplayContentSpecRow["contentSections"], sampleRowsRef?: DisplayContentSpecRow["sampleRowsRef"]): string;
  renderSourceSummary(value: string | true | undefined): string;
  renderElementLabelSummary(properties: Record<string, string | true>): string;
  renderElementValueSummary(properties: Record<string, string | true>): string;
  renderConditionList(groups: Array<[string, string[]]>): string;
  renderActionOverview(action: ParsedAction): string;
  renderTrigger(trigger: string | undefined): string;
}

export interface StateViewSpecTableRenderer {
  renderElementsTable(
    elements: ParsedElement[],
    layoutIds: ReadonlySet<string>,
    viewport: string | undefined,
    stateName: string | undefined,
    repeatedElementIds: ReadonlySet<string> | undefined,
    model: StateScreenReadModel
  ): string;
  renderLayoutsTable(
    model: StateScreenReadModel,
    repeatedLayoutIds: ReadonlySet<string> | undefined
  ): string;
  renderActionsTable(
    actions: ParsedAction[],
    renderedElementIds: ReadonlySet<string>,
    repeatedActionIds: ReadonlySet<string> | undefined,
    emptyWhenRepeatedHidden: boolean
  ): string;
  renderRepeatedMarkerCell(id: string, repeated: boolean): string;
}

export function createStateViewSpecTableRenderer(
  result: MarkVSpecParseResult,
  helpers: StateViewSpecTableHelpers
): StateViewSpecTableRenderer {
  const stateNames = new Set(result.states.map((state) => state.name));
  const markerIdHeader = () => `${helpers.label("marker")}/${helpers.label("id")}`;
  const renderRepeatedLabel = () => `<span class="mm-chip mm-repeated-badge">${helpers.text(helpers.label("repeated"))}</span>`;
  const renderUnplacedLabel = () => `<span class="mm-chip mm-unplaced-badge" title="${helpers.text(helpers.label("notPlacedInCurrentLayout"))}">${helpers.renderIcon("eye-off")}${helpers.text(helpers.label("notPlacedInCurrentLayout"))}</span>`;
  const renderControlledPanelVia = (placements: ControlledPanelPlacement[]): string => {
    const refs = placements
      .filter((placement) => placement.active)
      .map((placement) => helpers.renderEntityRef(placement.elementId));
    if (refs.length === 0) {
      return "";
    }
    return `<div class="mm-controlled-panel-via">(via: ${refs.join(" ")})</div>`;
  };
  const renderRepeatedMarkerCell = (id: string, repeated: boolean): string => {
    const marker = helpers.markerBadgeForId(id);
    return repeated ? `${marker} ${renderRepeatedLabel()}` : marker;
  };
  const renderRepeatedEntityRefCell = (id: string, repeated: boolean, linkAction = true): string => {
    const ref = helpers.renderEntityRef(id, linkAction);
    return repeated ? `${ref} ${renderRepeatedLabel()}` : ref;
  };
  const renderLayoutEntityRefCell = (layout: ParsedLayout, repeated: boolean, unplaced: boolean, controlledPlacements: ControlledPanelPlacement[] = []): string => {
    const ref = helpers.renderLayoutRef(layout);
    const withRepeated = repeated ? `${ref} ${renderRepeatedLabel()}` : ref;
    const withControlled = `${withRepeated}${renderControlledPanelVia(controlledPlacements)}`;
    return unplaced ? `${withControlled} ${renderUnplacedLabel()}` : withControlled;
  };
  const renderDefaultAlways = (): string =>
    `<span class="spec-default-always">${helpers.text(helpers.label("always"))}</span>`;
  const renderControlledPanelCondition = (): string =>
    `<span class="mm-chip mm-controlled-panel-condition">${helpers.text(helpers.label("controlledContent"))}</span>`;

  const renderElementDetailGroup = (title: string, content: string, emptyWhenRepeatedHidden = false): string =>
    `<div class="element-detail-group"${repeatedHiddenEmptyAttr(emptyWhenRepeatedHidden)}><h4>${helpers.text(title)}</h4>${markRepeatedHiddenEmptyHtml(content, emptyWhenRepeatedHidden)}</div>`;

  const renderElementsTable = (
    elements: ParsedElement[],
    _layoutIds: ReadonlySet<string> = new Set(),
    _viewport?: string,
    _stateName?: string,
    repeatedElementIds?: ReadonlySet<string>,
    model?: StateScreenReadModel
  ): string => {
    if (elements.length === 0) {
      return "";
    }

    const { formControls, displayContentRows } = stateScreenElementGroups(elements, result, model?.stateName, model);
    const repeatedContent = model?.repeatedContent;

    return [
      `<h4>${helpers.label("elementSummary")}</h4>`,
      renderElementSummaryTable(elements, repeatedElementIds, repeatedContent?.elementSummaryEmptyWhenRepeatedHidden ?? false),
      formControls.length > 0 ? renderElementDetailGroup(helpers.label("inputFormSpec"), renderFormControlElementsTable(formControls, repeatedElementIds, repeatedContent?.inputFormSpecEmptyWhenRepeatedHidden ?? false, model), repeatedContent?.inputFormSpecEmptyWhenRepeatedHidden ?? false) : "",
      displayContentRows.length > 0 ? renderElementDetailGroup(helpers.label("displayContentSpec"), renderDisplayContentSpecTable(displayContentRows, repeatedElementIds, repeatedContent?.displayContentSpecEmptyWhenRepeatedHidden ?? false, model), repeatedContent?.displayContentSpecEmptyWhenRepeatedHidden ?? false) : ""
    ].filter(Boolean).join("");
  };

  const renderElementSummaryTable = (elements: ParsedElement[], repeatedElementIds: ReadonlySet<string> | undefined, emptyWhenRepeatedHidden: boolean): string =>
    markRepeatedHiddenEmptyHtml(helpers.renderLocalizedTable(
      [markerIdHeader(), helpers.label("type"), helpers.label("triggeredActions"), helpers.label("description")],
      elements.map((element) => [
        renderRepeatedEntityRefCell(element.id, Boolean(repeatedElementIds?.has(element.id))),
        helpers.renderElementTypeSummary(element),
        helpers.renderElementActionReferences(element),
        helpers.renderElementDescription(element)
      ])
    ), emptyWhenRepeatedHidden);

  const renderConditions = (element: ParsedElement, model?: StateScreenReadModel): string =>
    renderPlacementConditions(element, model, helpers.renderElementConditionSummary(element, model), {
      layouts: helpers.label("layouts"),
      always: helpers.label("always")
    }, escapeHtml);

  const renderFormControlElementsTable = (elements: ParsedElement[], repeatedElementIds: ReadonlySet<string> | undefined, emptyWhenRepeatedHidden: boolean, model?: StateScreenReadModel): string => {
    const summarize = createMatchedFieldSummary(result, model?.viewport, helpers.label, escapeHtml);
    return markRepeatedHiddenEmptyHtml(helpers.renderLocalizedTable(
      [markerIdHeader(), helpers.label("type"), helpers.label("inputRequired"), helpers.label("initialValueSource"), helpers.label("displaySource"), helpers.label("inputSpec"), helpers.label("condition")],
      elements.map((element) => {
        const sampleValue = model?.scenarioSamples.find((sample) => sample.elementId === element.id && sample.value !== undefined)?.value
          ?? routeResolvedValue(formControlSpecForElement(element).value ?? "", model);
        const { required, input } = summarize(element.id, helpers.renderRequiredSpec(element), helpers.renderInputSpec(element));
        return [
          renderRepeatedEntityRefCell(element.id, Boolean(repeatedElementIds?.has(element.id))),
          helpers.text(element.type),
          required,
          helpers.renderFormControlValue(element, sampleValue),
          helpers.renderFormControlSource(element),
          input,
          renderConditions(element, model)
        ];
      })
    ), emptyWhenRepeatedHidden);
  };

  const renderDisplayContentSpecTable = (rows: DisplayContentSpecRow[], repeatedElementIds: ReadonlySet<string> | undefined, emptyWhenRepeatedHidden: boolean, model?: StateScreenReadModel): string => {
    const spans = consecutiveRowspans(rows, (row, index) => repeatedElementIds?.has(row.element.id) ? `${row.element.id}\u0000${index}` : row.element.id);
    return markRepeatedHiddenEmptyHtml(helpers.renderLocalizedTableWithCells(
      [markerIdHeader(), helpers.label("displayLocation"), helpers.label("displayValue"), helpers.label("format"), helpers.label("displaySource"), helpers.label("condition")],
      rows.map((row, index) => [
        ...rowspanPrefixCells(spans[index] ?? 0, [
          renderRepeatedEntityRefCell(row.element.id, Boolean(repeatedElementIds?.has(row.element.id)))
        ]),
        helpers.text(row.location),
        helpers.renderDisplayContentValue(row.element, row.value, row.contentSections, row.sampleRowsRef),
        row.format ? helpers.text(row.format) : "",
        helpers.renderSourceSummary(row.source),
        renderConditions(row.element, model)
      ])
    ), emptyWhenRepeatedHidden);
  };

  const renderLayoutsTable = (
    model: StateScreenReadModel,
    repeatedLayoutIds?: ReadonlySet<string>
  ): string => {
    const layouts = stateScreenLayoutsForModel(result, model);
    const unplacedLayoutIds = stateScreenUnplacedLayoutIdsForModel(result, model);
    const controlledPlacementsByLayoutId = new Map<string, ControlledPanelPlacement[]>();
    for (const placement of stateScreenControlledPanelPlacementsForModel(result, model)) {
      if (!placement.active) {
        continue;
      }
      controlledPlacementsByLayoutId.set(placement.layoutId, [...controlledPlacementsByLayoutId.get(placement.layoutId) ?? [], placement]);
    }
    const overviews = layouts.map((layout) => {
      const description = propertyString(layout, "description")?.trim();
      return helpers.renderEntityOverview(layout.overview ?? []) + (description ? helpers.text(description) : "");
    });
    const showOverview = overviews.some(Boolean);
    const rows = layouts.map((layout, index) => [
      renderLayoutEntityRefCell(layout, Boolean(repeatedLayoutIds?.has(layout.id)), unplacedLayoutIds.has(layout.id), controlledPlacementsByLayoutId.get(layout.id)),
      helpers.text(layout.kind || ""),
      ...(showOverview ? [overviews[index] ?? ""] : []),
      renderLayoutSettingItemsSummary(layout),
      renderLayoutConditionsSummary(layout, Boolean(controlledPlacementsByLayoutId.get(layout.id)?.length), model),
      renderLayoutNotesSummary(layout)
    ]);

    if (rows.length === 0) {
      return "";
    }

    return markRepeatedHiddenEmptyHtml(
      helpers.renderLocalizedTable([markerIdHeader(), helpers.label("kind"), ...(showOverview ? [helpers.label("overview")] : []), helpers.label("settingItems"), helpers.label("condition"), helpers.label("notes")], rows),
      model.repeatedContent.layoutSpecEmptyWhenRepeatedHidden
    );
  };

  const renderActionsTable = (
    actions: ParsedAction[],
    renderedElementIds: ReadonlySet<string>,
    repeatedActionIds?: ReadonlySet<string>,
    emptyWhenRepeatedHidden = false
  ): string => {
    const rows = actions.map((action) => {
      const overview = helpers.renderActionOverview(action);
      return {
        action,
        overview,
        repeated: Boolean(repeatedActionIds?.has(action.id))
      };
    });
    const showOverview = rows.some((row) => row.overview.trim().length > 0);

    return markRepeatedHiddenEmptyHtml(helpers.renderLocalizedTable(
      [
        helpers.label("action"),
        helpers.label("trigger"),
        ...(showOverview ? [helpers.label("overview")] : [])
      ],
      rows.map((row) => renderActionRow(row.action, renderedElementIds, row.repeated, showOverview, row.overview))
    ), emptyWhenRepeatedHidden);
  };

  const renderActionRow = (
    action: ParsedAction,
    renderedElementIds: ReadonlySet<string>,
    repeated = false,
    showOverview = false,
    overview = ""
  ): string[] => [
    renderRepeatedEntityRefCell(action.id, repeated),
    renderActionOrigins(action, escapeHtml(helpers.label("responseSource")), helpers.renderTrigger, renderedElementIds),
    ...(showOverview ? [overview] : [])
  ];

  const renderLayoutSettingItemsSummary = (layout: ParsedLayout): string =>
    renderSpecSections([
      [helpers.label("setting"), layoutSettingSummaryItems(layout)],
      [helpers.label("items"), layoutItemSummaryItems(layout)]
    ]);

  const layoutSettingSummaryItems = (layout: ParsedLayout): string[] => {
    const settings = layoutDisplaySettings(layout);
    return [
      ["align", settings.align],
      ["justify", settings.justify],
      ["overlay", settings.overlay],
      ["gap", settings.gap],
      ["wrap", settings.wrap?.toString()],
      [helpers.label("repeatSource"), layout.repeat?.src]
    ]
      .filter(([, value]) => value)
      .map(([key, value]) => `${helpers.text(key)}: ${helpers.text(value)}`);
  };

  const renderLayoutConditionsSummary = (layout: ParsedLayout, controlledPanel: boolean, model: StateScreenReadModel): string => {
    const annotate = (condition: string) => isStateViewConditionEvaluable(condition, layout, stateNames, model) ? condition : `${condition} ${helpers.label("conditionNotEvaluated")}`;
    const conditions = [
      ...layoutConditionValues(layout, "visible when").map((condition) => [helpers.conditionLabel("visible"), annotate(condition)]),
      ...layoutConditionValues(layout, "hidden when").map((condition) => [helpers.conditionLabel("hidden"), annotate(condition)]),
      [helpers.conditionLabel("disabled"), layoutConditionValues(layout, "disabled when").join(", ")],
      [helpers.conditionLabel("enabled"), layoutConditionValues(layout, "enabled when").join(", ")],
      [helpers.conditionLabel("selected"), layoutConditionValues(layout, "selected when").join(", ")],
      [helpers.conditionLabel("active"), layoutConditionValues(layout, "active when").join(", ")]
    ].filter(([, value]) => value);
    return conditions.length > 0
      ? renderSpecList(conditions.map(([key, value]) => `${helpers.text(key)}: ${helpers.text(value)}`))
      : controlledPanel
        ? renderControlledPanelCondition()
      : renderDefaultAlways();
  };

  const layoutItemSummaryItems = (layout: ParsedLayout): string[] =>
    layout.items.flatMap((item) => {
      if (item.type === "contains") {
        if (isPresentationPanelId(item.targetId)) {
          return [];
        }
        return [helpers.renderDetailRefId(item.targetId)];
      }
      if (item.type === "field") {
        return [`${helpers.text(item.label)}: ${helpers.renderDetailRefId(item.elementId)}`];
      }
      if (item.type === "slot") {
        return [`slot: ${helpers.text(item.name)}`];
      }
      return [];
    });

  const renderLayoutNotesSummary = (layout: ParsedLayout): string => {
    return renderLayoutNotes(propertyString(layout, "columns"), helpers.renderEntityNotes(layout.notes ?? []), escapeHtml);
  };

  return {
    renderElementsTable,
    renderLayoutsTable,
    renderActionsTable,
    renderRepeatedMarkerCell
  };
}

function routeResolvedValue(value: string, model: StateScreenReadModel | undefined): string | undefined {
  if (!value || !model) {
    return undefined;
  }
  const match = /^\$\{\s*route\.([A-Za-z][A-Za-z0-9_-]*)\s*\}$/u.exec(value);
  if (!match) {
    return undefined;
  }
  return model.scenarioRoute.find((sample) => sample.key === match[1])?.value;
}

function repeatedHiddenEmptyAttr(emptyWhenRepeatedHidden: boolean): string {
  return emptyWhenRepeatedHidden ? ` data-mm-repeated-empty="true"` : "";
}

function renderSpecList(items: string[]): string {
  return items.length > 0
    ? `<ul class="spec-list">${items.map((item) => `<li>${item}</li>`).join("")}</ul>`
    : "";
}

function renderSpecSections(sections: Array<[string, string[]]>): string {
  return sections
    .filter(([, items]) => items.length > 0)
    .map(([title, items]) => `<div class="spec-section"><strong>${title}</strong>${renderSpecList(items)}</div>`)
    .join("");
}

function isPresentationPanelId(id: string): boolean {
  return /^P-[\p{L}\p{N}-]+$/u.test(id);
}
