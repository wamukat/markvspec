import { actionAppliesToState } from "./action-applicability.js";
import { displayStrings } from "./display-references.js";
import { actionMarkerOwnerKey, documentPreviewContext } from "./model-paths.js";
import { parseFieldErrorTarget, resolveDisplayMessageReference } from "./display-effect.js";
import { tableColumnSampleKeys } from "./table-columns.js";
import { sourceTypeForElement } from "./source-types.js";
import { propertyBoolean, propertyString, stringProperty } from "./property-accessor.js";
import { evaluateRepeatRowCondition, formatRepeatScalar, isRepeatRowCondition, readRepeatRowValue, repeatRowKey, resolveRepeatChoice } from "./repeat-domain.js";
import { messagesForLocale, type RendererMessages } from "./renderer-messages.js";
import { cssClass, escapeHtml, isActiveCondition, isMarkerVisible, isShownForCondition, renderMarker, sanitizeClassToken } from "./renderer-shared.js";
import {
  anchoredOverlayReference,
  displayLabelForElement,
  elementSizePreset,
  elementWidthPreset
} from "./element-domain.js";
import type { MarkVSpecElement, MarkVSpecLayoutGroup, MarkVSpecParseResult, MarkVSpecRenderOptions, MarkVSpecSampleRow } from "./types.js";

export { isActiveCondition } from "./renderer-shared.js";

export interface ElementActionMarkerReference {
  id: string;
  marker: string;
}

export type ElementControlledPanelKind = "tabs" | "accordion" | "disclosure";

export interface ElementRenderBaseContext {
  result?: MarkVSpecParseResult;
  sampleOverrides: Record<string, MarkVSpecParseResult["previewScenarios"][number]["samples"][number]>;
  routeValues: Record<string, string>;
  elementById?: Map<string, MarkVSpecElement>;
  actionMarkersByElementId?: Map<string, ElementActionMarkerReference[]>;
  suppressMarkers?: boolean;
  normallyContainedLayoutIds?: ReadonlySet<string>;
  controlledPanelLayoutIds?: ReadonlySet<string>;
  slotName?: string;
  slotRenderViewport?: string;
  slotViewport?: string;
  visitedLayouts?: ReadonlySet<MarkVSpecLayoutGroup>;
  repeatRow?: MarkVSpecSampleRow;
  repeatLayout?: MarkVSpecLayoutGroup;
  repeatedPlacement?: () => number;
  nextPlacementId?: () => number;
}

export interface ElementControlledPanelRenderContext extends ElementRenderBaseContext {
  result: MarkVSpecParseResult;
  layoutById: Map<string, MarkVSpecLayoutGroup>;
  slotContentsByName: Map<string, MarkVSpecParseResult["slotContents"][number][]>;
  elementById: Map<string, MarkVSpecElement>;
  actionMarkersByElementId: Map<string, ElementActionMarkerReference[]>;
  controlledPanelContext?: ElementControlledPanelRenderContext;
  renderControlledPanelLayout?: (
    panelId: string,
    activeState: string | undefined,
    stateNames: Set<string>,
    options: MarkVSpecRenderOptions,
    parentDisabled: boolean,
    context: ElementControlledPanelRenderContext,
    kind: ElementControlledPanelKind
  ) => string;
}

export interface ElementRenderContext extends ElementRenderBaseContext {
  controlledPanelContext?: ElementControlledPanelRenderContext;
  renderControlledPanelLayout?: ElementControlledPanelRenderContext["renderControlledPanelLayout"];
}

function emptyRenderContext(): ElementRenderContext {
  return { sampleOverrides: {}, routeValues: {} };
}

export function renderElement(
  element: MarkVSpecElement,
  actionMarkersByElementId: Map<string, ElementActionMarkerReference[]>,
  activeState: string | undefined,
  stateNames: Set<string>,
  options: MarkVSpecRenderOptions,
  forceDisabled = false,
  context: ElementRenderContext = emptyRenderContext()
): string {
  const original = { activeState, stateNames, options };
  ({ activeState, stateNames, options } = documentPreviewContext(element, activeState, stateNames, options));
  if (element.documentRole === "template" && options.templatePreview) {
    const renderPanel = context.renderControlledPanelLayout;
    context = {
      ...context,
      routeValues: options.routeValues ?? {},
      sampleOverrides: options.sampleOverrides ?? {},
      renderControlledPanelLayout: renderPanel &&
        ((id, _state, _states, _options, disabled, panel, kind) =>
          renderPanel(
            id, original.activeState, original.stateNames, original.options, disabled, panel, kind))
    };
  }
  const messages = { ...messagesForLocale(context.result?.screen.locale), ...options.messages };
  if (!options.includeConditionalContent) {
    const visible = elementVisibility(element, activeState, stateNames, options, context.repeatRow);
    if (visible === false) return "";
    if (visible === undefined) {
      const conditions = element.visibleWhen.filter(isRepeatRowCondition).join(", ");
      return `<span class="mm-repeat-status" role="note" data-mm-unevaluated-id="${escapeHtml(element.id)}">${escapeHtml(conditions)} ${escapeHtml(messages.conditionNotEvaluated)}</span>`;
    }
  }

  const replacement = options.renderDisplay?.(element.id, forceDisabled, false, context.slotName);
  if (replacement !== undefined) return replacement;
  const repeatedField = context.repeatLayout && context.repeatRow
    ? { layout: context.repeatLayout, row: context.repeatRow } : undefined;
  const errors = options.renderDisplay?.(element.id, forceDisabled, true, context.slotName, repeatedField)
    ?? renderFieldMessages(element.id, options.fieldErrorDisplays, context.result);
  const templateLabel = options.showTemplateActionLabels && !context.suppressMarkers
    ? templateControlCaption(element, context.result, activeState, options) : "";
  const classes = [
    "mm-element",
    cssClass("mm-element", element.type.toLowerCase()),
    typeof element.properties["variant"] === "string" ? cssClass("mm-variant", element.properties["variant"]) : "",
    typeof element.properties["tone"] === "string" ? cssClass("mm-tone", element.properties["tone"]) : "",
    elementWidthPreset(element) ? cssClass("mm-width", elementWidthPreset(element) ?? "") : "",
    elementSizePreset(element) ? cssClass("mm-size", elementSizePreset(element) ?? "") : ""
  ].filter(Boolean).join(" ");

  const snapshot = { ...options.snapshot, state: activeState, view: options.snapshot?.view ?? options.viewValues };
  const sourceValue = sourceTypeForElement(element) === "element" ? elementValueFromElementSource(element, context, new Set(), snapshot) : undefined;
  const formattedSourceValue = sourceValue === undefined ? "" : formatModelValue(sourceValue, stringProperty(element, "format"));
  const sampleOverride = context.sampleOverrides[element.id];
  const sourceDataSample = sourceTypeForElement(element) === "data" ? routeResolvedStringProperty(element, "sample", context) : "";
  const refs = context.result ? displayStrings(context.result, element, snapshot) : {};
  const sample = refs.value !== undefined || refs.text !== undefined ? "" : sampleOverride?.value ?? (formattedSourceValue || sourceDataSample);
  const value = refs.value ?? routeResolvedStringProperty(element, "value", context);
  const rowLabel = rowDisplayProperty(element, "label", context, messages);
  const rowText = rowDisplayProperty(element, "text", context, messages);
  const label = rowLabel ?? refs.label ?? routeResolvedStringProperty(element, "label", context);
  const textValue = rowText ?? refs.text ?? routeResolvedStringProperty(element, "text", context);
  const staticLabel = label || textValue || sample || value;
  const displayValue = rowText ?? refs.text ?? refs.value ?? rowLabel ?? (sample || textValue || value || label);
  const displayLabel = rowLabel ?? refs.label ?? (displayLabelForElement(
    element,
    undefined,
    (candidate, property) => property === "title" ? undefined : routeResolvedStringProperty(candidate, property, context)
  ) || sample);
  const disabled = forceDisabled || isElementDisabled(element, activeState, stateNames, options);
  const disabledAttribute = disabled ? " disabled" : "";
  const ariaDisabled = disabled ? ` aria-disabled="true"` : "";
  const marker = context.suppressMarkers || (element.documentRole === "template" && !options.showTemplateMarkers) ? "" : renderMarker(element.id, stringProperty(element, "marker"), "element", options);
  const actionMarkers = context.suppressMarkers
    ? ""
    : (actionMarkersByElementId.get(actionMarkerOwnerKey(element.id, element.documentRole)) ?? [])
      .map((actionMarker) => renderMarker(actionMarker.id, actionMarker.marker, "action", options))
      .join("");
  const markers = `${marker}${actionMarkers}`;

  const attributes = `class="${classes}" data-mm-id="${escapeHtml(element.id)}"`;
  const renderAnnotatedElement = (html: string, style?: string) =>
    wrapElement(markers, element.type,
      label && (refs.label !== undefined || refs.value !== undefined) &&
      ["Input", "Textarea", "DatePicker", "DateInput", "TimeInput", "NumberInput", "Select", "MultiSelect"].includes(element.type)
        ? `<label>${escapeHtml(label)}${html}</label>` : html, style, errors, templateLabel, context.repeatedPlacement);

  if (element.type === "Heading") {
    const level = normalizeHeadingLevel(stringProperty(element, "level"));
    return renderAnnotatedElement(`<h${level} ${attributes}>${escapeHtml(staticLabel)}</h${level}>`);
  }

  if (element.type === "Paragraph") {
    return renderAnnotatedElement(`<p ${attributes}>${escapeHtml(displayValue)}</p>`);
  }

  if (element.type === "Text" || element.type === "Badge") {
    return renderAnnotatedElement(`<span ${attributes}>${escapeHtml(displayValue)}</span>`);
  }

  const initial = stringProperty(element, "initial value");
  const inputValue = refs.value ?? (initial || sample || inputLiteralValue(value));
  const selectedValue = refs.value ?? (initial || inputLiteralValue(value));
  // A declared checked flag takes precedence over the initial fallback.
  // Neither the submitted value nor a sample is a declaration of selection.
  const checkedExpression = propertyString(element, "checked");
  const rowChecked = repeatRowKey(checkedExpression) !== undefined;
  const isChecked = rowChecked ? evaluateRepeatRowCondition(context.repeatRow, checkedExpression)
    : propertyBoolean(element, "checked", isTruthyInitialValue(initial));

  if (options.renderControl && ["Input", "Textarea", "DatePicker", "DateInput", "TimeInput", "NumberInput",
    "Select", "MultiSelect", "CheckboxGroup", "RadioGroup", "ChoiceGroup", "Checkbox", "Switch", "FileUpload", "FileInput"].includes(element.type)) {
    const choice = ["Select", "MultiSelect", "CheckboxGroup", "RadioGroup"].includes(element.type);
    const multiple = element.type === "MultiSelect" || element.type === "CheckboxGroup";
    const toggle = element.type === "Checkbox" || element.type === "Switch";
    const content = choice ? selectedValue : inputValue;
    const sampleOrigin = sampleOverride?.value !== undefined ? "override" : formattedSourceValue ? "resolved" : "sample";
    const origin = refs.valueOrigin ?? (initial ? "initial" :
      !choice && sample ? sampleOrigin : content ? "value" : "none");
    const control = options.renderControl({
      element, classes, disabled, caption: rowLabel ?? (label || textValue),
      value: content, origin,
      unusedSample: toggle || origin !== "override" ? sampleOverride?.value : undefined,
      selected: multiple ? selectedValueSet(content) : new Set(content ? [content] : []),
      checked: toggle ? isChecked : undefined,
      rowChecked: toggle && rowChecked,
      repeatChoice: element.type === "ChoiceGroup" ? resolveRepeatChoice(element, context.repeatRow) : undefined,
      placeholder: routeResolvedStringProperty(element, "placeholder", context),
      hint: routeResolvedStringProperty(element, "hint", context)
    });
    return renderAnnotatedElement(control, elementWidthWrapperStyle(element));
  }

  if (["Input", "Textarea", "DatePicker", "DateInput", "TimeInput", "NumberInput"].includes(element.type)) {
    const placeholder = escapeHtml(routeResolvedStringProperty(element, "placeholder", context));
    const content = escapeHtml(inputValue);
    const style = elementWidthWrapperStyle(element);
    if (element.type === "Textarea") {
      const rows = normalizePositiveInteger(stringProperty(element, "rows"), 3);
      return renderAnnotatedElement(`<textarea ${attributes} rows="${rows}" placeholder="${placeholder}"${disabledAttribute}>${content}</textarea>`, style);
    }
    const generic = element.type === "Input";
    const type = generic ? stringProperty(element, "type") || "text"
      : element.type === "TimeInput" ? "time" : element.type === "NumberInput" ? "number" : "date";
    const range = generic ? "" : ["min", "max", "step"].map(key => {
      const limit = stringProperty(element, key);
      return limit ? ` ${key}="${escapeHtml(limit)}"` : "";
    }).join("");
    return renderAnnotatedElement(`<input ${attributes} type="${escapeHtml(type)}" placeholder="${placeholder}" value="${content}"${range}${disabledAttribute}>`, style);
  }

  if (element.type === "FileUpload" || element.type === "FileInput") {
    const accept = stringProperty(element, "accept");
    const acceptAttribute = accept ? ` accept="${escapeHtml(accept)}"` : "";
    const multipleAttribute = element.properties["multiple"] === true ? " multiple" : "";
    const helperText = routeResolvedStringProperty(element, "hint", context) || sample;
    const helper = helperText ? `<span class="mm-file-upload-helper">${escapeHtml(helperText)}</span>` : "";
    return renderAnnotatedElement(`<label ${attributes}${ariaDisabled}><input type="file"${acceptAttribute}${multipleAttribute}${disabledAttribute}>${escapeHtml(displayLabel || "Select file")}${helper}</label>`, elementWidthWrapperStyle(element));
  }

  if (element.type === "Select" || element.type === "MultiSelect") {
    const multiple = element.type === "MultiSelect";
    const selected = multiple ? selectedValueSet(selectedValue) : new Set([selectedValue]);
    const labels = element.selectOptions.map(option => option.label);
    if (!multiple && refs.value !== undefined && !labels.includes(selectedValue)) labels.unshift(selectedValue);
    const size = multiple ? ` multiple size="${Math.min(Math.max(labels.length, 2), 5)}"` : "";
    const fallback = multiple ? displayLabel || "Option" : selectedValue;
    const optionHtml = labels.length
      ? labels.map(label => renderSelectOption(label, label, selected)).join("")
      : renderSelectOption(fallback, fallback || "Select", selected);
    return renderAnnotatedElement(`<select ${attributes}${size}${disabledAttribute}>${optionHtml}</select>`, elementWidthWrapperStyle(element));
  }

  if (element.type === "Checkbox") {
    const checked = isChecked ? " checked" : "";
    const inputValue = value ? ` value="${escapeHtml(value)}"` : "";
    const caption = rowLabel ?? (displayLabel || element.id);
    const input = isChecked === undefined
      ? `<span class="mm-repeat-status">${escapeHtml(messages.repeatSelectionUnevaluated)}</span>`
      : `<input type="checkbox"${inputValue}${checked}${disabledAttribute}>`;
    return renderAnnotatedElement(`<label ${attributes}${ariaDisabled}>${input}${escapeHtml(caption)}</label>`);
  }

  if (element.type === "Switch") {
    const checked = isChecked ? " checked" : "";
    return renderAnnotatedElement(`<label ${attributes}${ariaDisabled}><input type="checkbox" role="switch"${checked}${disabledAttribute}><span class="mm-switch-track"><span class="mm-switch-thumb"></span></span>${escapeHtml(displayLabel || element.id)}</label>`);
  }

  if (element.type === "ChoiceGroup") {
    return renderAnnotatedElement(renderRepeatChoice(element, context, classes, displayLabel, disabled, messages));
  }

  if (element.type === "RadioGroup" || element.type === "CheckboxGroup") {
    const selectedValues = selectedValueSet(selectedValue);
    const name = stringProperty(element, "name") || element.id;
    const options = element.selectOptions.length > 0 ? element.selectOptions.map((option) => option.label) : [selectedValue || displayLabel || "Option"];
    const inputType = element.type === "CheckboxGroup" ? "checkbox" : "radio";
    const optionHtml = options
      .map((option) => {
        const checked = element.type === "CheckboxGroup"
          ? selectedValues.has(option) ? " checked" : ""
          : option === selectedValue ? " checked" : "";
        return `<label class="mm-choice-group-option"><input type="${inputType}" name="${escapeHtml(name)}"${checked}${disabledAttribute}>${escapeHtml(option)}</label>`;
      })
      .join("");
    const legend = displayLabel ? `<legend>${escapeHtml(displayLabel)}</legend>` : "";
    const group = `<fieldset ${attributes}${ariaDisabled}>${legend}${optionHtml}</fieldset>`;
    return renderAnnotatedElement(context.repeatedPlacement ? isolatedChoiceGroup(group) : group);
  }

  function renderPanel(panel: string | undefined, kind: "tabs" | "accordion" | "disclosure"): string {
    if (!panel) return "";
    const body = context.controlledPanelContext &&
      context.renderControlledPanelLayout?.(panel, activeState, stateNames, options, disabled, context.controlledPanelContext, kind);
    const style = kind === "tabs" ? "tabs" : "accordion";
    return body || `<div class="mm-${style}-panel-note">panel: ${escapeHtml(panel)}</div>`;
  }

  if (element.type === "Tabs") {
    const active = stringProperty(element, "active");
    const items = element.tabs.length > 0 ? element.tabs : [{ label: active || displayLabel || "Tab", activeWhen: [], openWhen: [], propertyLocations: { panel: [], action: [], "active when": [], "open when": [] }, location: element.location, raw: active || displayLabel || "Tab" }];
    const activeItem = resolveActiveTabItem(items, active, activeState, stateNames, options);
    const activeLabel = activeItem?.label || "";
    const tabs = items
      .map((item) => {
        const selected = item.label === activeLabel;
        const classes = ["mm-tab-item", selected ? "mm-tab-item-active" : ""].filter(Boolean).join(" ");
        const panel = item.panel ? ` data-mm-tab-panel="${escapeHtml(item.panel)}"` : "";
        const action = item.action ? ` data-mm-tab-action="${escapeHtml(item.action)}"` : "";
        return `<span class="${classes}"${selected ? " aria-selected=\"true\"" : ""}${panel}${action}>${escapeHtml(item.label)}</span>`;
      })
      .join("");
    const panel = activeItem?.panel;
    return renderAnnotatedElement(`<div ${attributes}><div class="mm-tab-strip">${tabs}</div>${renderPanel(panel, "tabs")}</div>`);
  }

  if (element.type === "Accordion") {
    const open = stringProperty(element, "open");
    const items = element.accordionItems.length > 0 ? element.accordionItems : [{ label: open || displayLabel || "Section", activeWhen: [], openWhen: [], propertyLocations: { panel: [], action: [], "active when": [], "open when": [] }, location: element.location, raw: open || displayLabel || "Section" }];
    const openItem = resolveOpenAccordionItem(items, open, activeState, stateNames, options);
    const openLabel = openItem?.label || "";
    const itemHtml = items.map((item) => {
      const expanded = item.label === openLabel;
      const panel = item.panel ? ` data-mm-accordion-panel="${escapeHtml(item.panel)}"` : "";
      const action = item.action ? ` data-mm-accordion-action="${escapeHtml(item.action)}"` : "";
      return `<div class="mm-accordion-item${expanded ? " mm-accordion-item-open" : ""}"${panel}${action}><div class="mm-accordion-header">${expanded ? "v" : ">"} ${escapeHtml(item.label)}</div>${renderPanel(expanded ? item.panel : undefined, "accordion")}</div>`;
    }).join("");
    return renderAnnotatedElement(`<div ${attributes}>${itemHtml}</div>`);
  }

  if (element.type === "Disclosure") {
    const open = isDisclosureOpen(element, activeState, stateNames, options);
    const panel = stringProperty(element, "panel");
    const panelAttr = panel ? ` data-mm-disclosure-panel="${escapeHtml(panel)}"` : "";
    return renderAnnotatedElement(`<div class="${classes} ${open ? "mm-disclosure-open" : "mm-disclosure-closed"}" data-mm-id="${escapeHtml(element.id)}"${panelAttr}><div class="mm-accordion-header">${open ? "v" : ">"} ${escapeHtml(displayLabel || element.id)}</div>${renderPanel(open ? panel : undefined, "disclosure")}</div>`);
  }

  if (element.type === "ActionMenu") {
    const open = isActionMenuOpen(element, activeState, stateNames, options);
    const placement = stringProperty(element, "placement");
    const placementAttr = placement ? ` data-mm-placement="${escapeHtml(placement)}"` : "";
    const items = open
      ? `<div class="mm-action-menu-panel">${element.actionMenuItems.map((item) => {
        const action = item.action ? ` data-mm-action-menu-action="${escapeHtml(item.action)}"` : "";
        const disabled = item.disabledWhen.some((condition) => isActiveCondition(condition, activeState, stateNames, options)) ? " mm-action-menu-item-disabled" : "";
        const tone = item.tone ? ` mm-action-menu-item-${sanitizeClassToken(item.tone)}` : "";
        const meta = [
          item.action ? `action: ${escapeHtml(item.action)}` : "",
          item.disabledWhen.length > 0 ? `disabled when: ${escapeHtml(item.disabledWhen.join(", "))}` : ""
        ].filter(Boolean).join(" / ");
        return `<div class="mm-action-menu-item${disabled}${tone}"${action}><span>${escapeHtml(item.label)}</span>${meta ? `<span class="mm-action-menu-meta">${meta}</span>` : ""}</div>`;
      }).join("")}</div>`
      : "";
    return renderAnnotatedElement(`<div class="${classes} ${open ? "mm-action-menu-open" : "mm-action-menu-closed"}" data-mm-id="${escapeHtml(element.id)}"${placementAttr}><button class="mm-action-menu-trigger" type="button">${escapeHtml(displayLabel || element.id)} ...</button>${items}</div>`);
  }

  if (element.type === "Button") {
    return renderAnnotatedElement(`<button ${attributes}${disabledAttribute}>${escapeHtml(displayLabel || element.id)}</button>`);
  }

  if (element.type === "Link") {
    const href = safePreviewHref(routeResolvedStringProperty(element, "href", context));
    return renderAnnotatedElement(`<a ${attributes} href="${escapeHtml(href)}"${ariaDisabled}>${escapeHtml(displayLabel || href)}</a>`);
  }

  if (element.type === "Banner") {
    return renderAnnotatedElement(`<div ${attributes} role="status">${escapeHtml(displayValue)}</div>`);
  }

  if (element.type === "Toast") {
    const message = routeResolvedStringProperty(element, "message", context) || displayValue || element.id;
    const placement = stringProperty(element, "placement") || "top-right";
    const duration = stringProperty(element, "duration") || "medium";
    const actionLabel = stringProperty(element, "action") ? `<span class="mm-toast-action">${escapeHtml(label || "Action")}</span>` : "";
    return renderAnnotatedElement(`<div ${attributes} role="status" data-mm-toast-placement="${escapeHtml(placement)}" data-mm-toast-duration="${escapeHtml(duration)}"><span class="mm-toast-message">${escapeHtml(message)}</span>${actionLabel}</div>`);
  }

  if (element.type === "Popover" || element.type === "Tooltip") {
    const overlayText = textValue || routeResolvedStringProperty(element, "content", context) || displayValue || element.id;
    const overlay = anchoredOverlayReference(element);
    const anchor = overlay?.anchorId ?? "";
    const placement = overlay?.placement || "auto";
    const meta = [anchor ? `anchor: ${anchor}` : "", placement ? `placement: ${placement}` : ""].filter(Boolean).join(" / ");
    const body = element.type === "Tooltip"
      ? `<div ${attributes} data-mm-anchor="${escapeHtml(anchor)}" data-mm-placement="${escapeHtml(placement)}"><span class="mm-overlay-meta">${escapeHtml(meta)}</span><span class="mm-tooltip-bubble">${escapeHtml(overlayText)}</span></div>`
      : `<div ${attributes} data-mm-anchor="${escapeHtml(anchor)}" data-mm-placement="${escapeHtml(placement)}"><div class="mm-overlay-meta">${escapeHtml(meta)}</div><div class="mm-popover-panel">${escapeHtml(overlayText)}</div></div>`;
    return renderAnnotatedElement(body);
  }

  if (element.type === "List") {
    const items = listItemsForElement(element, context);
    const itemHtml = items.map((item) => `<li>${escapeHtml(item)}</li>`).join("");
    return renderAnnotatedElement(`<ul ${attributes}>${itemHtml}</ul>`);
  }

  if (element.type === "Table") {
    const columns = element.tableColumns;
    const rowSet = tableRowsForElement(element, columns, context);
    const rows = rowSet.rows;
    const columnWidth = columns.length > 0 ? `${100 / columns.length}%` : "";
    const colgroupHtml = columns.length > 0
      ? `<colgroup>${columns.map(() => `<col style="width:${columnWidth}">`).join("")}</colgroup>`
      : "";
    const headerHtml = columns.length > 0
      ? `<thead><tr>${columns.map((column) => `<th>${renderTableColumnHeader(column)}</th>`).join("")}</tr></thead>`
      : "";
    const bodyHtml = rows.length > 0
      ? rows.map((row) => `<tr>${renderTableCells(columns, row.cells)}</tr>`).join("")
      : rowSet.explicitEmpty
        ? `<tr><td class="mm-table-empty" colspan="${Math.max(columns.length, 1)}">(no data)</td></tr>`
        : "";
    return renderAnnotatedElement(
      `<table ${attributes}><caption>${escapeHtml(displayLabel || element.id)}</caption>${colgroupHtml}${headerHtml}<tbody>${bodyHtml}</tbody></table>`,
      "display:block;max-width:100%;min-width:0;width:100%"
    );
  }

  if (element.type === "Dialog") {
    const title = routeResolvedStringProperty(element, "title", context) || displayLabel || element.id;
    const content = routeResolvedStringProperty(element, "message", context) || routeResolvedStringProperty(element, "content", context) || displayValue;
    const actions = renderDialogActionButtons(element, actionMarkersByElementId, activeState, stateNames, options, context);
    const actionHtml = actions ? `<div class="mm-dialog-actions">${actions}</div>` : "";
    return renderAnnotatedElement(`<section ${attributes} role="dialog" aria-modal="true" aria-label="${escapeHtml(title)}"><div class="mm-dialog-title">${escapeHtml(title)}</div><div class="mm-dialog-body">${escapeHtml(content)}</div>${actionHtml}</section>`);
  }

  if (element.type === "Image") {
    const src = routeResolvedStringProperty(element, "src", context);
    const alt = routeResolvedStringProperty(element, "alt", context) || displayLabel || element.id;
    return renderAnnotatedElement(`<figure ${attributes}><div class="mm-image-placeholder">${escapeHtml(alt)}</div>${src ? `<figcaption>${escapeHtml(src)}</figcaption>` : ""}</figure>`);
  }

  if (element.type === "Icon") {
    const name = routeResolvedStringProperty(element, "name", context) || displayValue || element.id;
    return renderAnnotatedElement(`<span ${attributes} aria-label="${escapeHtml(displayLabel || name)}"><span class="mm-icon-symbol">${escapeHtml(name)}</span></span>`);
  }

  if (element.type === "Spinner") {
    const spinnerLabel = displayLabel || "Loading";
    return renderAnnotatedElement(`<span ${attributes} role="status" aria-label="${escapeHtml(spinnerLabel)}"><span class="mm-spinner-symbol" aria-hidden="true"></span><span class="mm-spinner-label">${escapeHtml(spinnerLabel)}</span></span>`);
  }

  if (element.type === "Divider") {
    const dividerLabel = displayLabel || sample;
    const labelHtml = dividerLabel ? `<span class="mm-divider-label">${escapeHtml(dividerLabel)}</span>` : "";
    return renderAnnotatedElement(`<div ${attributes} role="separator">${labelHtml}</div>`);
  }

  return renderAnnotatedElement(`<div ${attributes}>${escapeHtml(displayLabel || element.type)}</div>`);
}

function elementWidthWrapperStyle(element: MarkVSpecElement): string | undefined {
  const width = elementWidthPreset(element);
  if (!width) {
    return undefined;
  }
  const widthValue = width === "short" ? "120px" : width === "medium" ? "220px" : width === "long" ? "360px" : "100%";
  return `width:min(${widthValue},100%)`;
}


function renderDialogActionButtons(
  element: MarkVSpecElement,
  actionMarkersByElementId: Map<string, ElementActionMarkerReference[]>,
  activeState: string | undefined,
  stateNames: Set<string>,
  options: MarkVSpecRenderOptions,
  context: ElementRenderContext
): string {
  const buttonIds = parseDelimitedList(stringProperty(element, "actions"), ",");
  if (buttonIds.length === 0 || !context.elementById) {
    return "";
  }

  return buttonIds
    .map((buttonId) => context.elementById?.get(buttonId))
    .filter((button): button is MarkVSpecElement => button?.type === "Button")
    .map((button) => renderElement(
      button,
      context.actionMarkersByElementId ?? actionMarkersByElementId,
      activeState,
      stateNames,
      options,
      false,
      {
        ...context,
        suppressMarkers: context.suppressMarkers
      }
    ))
    .join("");
}

function elementVisibility(element: MarkVSpecElement, activeState: string | undefined, stateNames: Set<string>, options: MarkVSpecRenderOptions, row: MarkVSpecSampleRow | undefined): boolean | undefined {
  if (element.hiddenWhen.some((condition) => isActiveCondition(condition, activeState, stateNames, options))) return false;
  if (element.visibleWhen.length === 0) return true;

  const conditions = element.visibleWhen.map((condition) => isRepeatRowCondition(condition)
    ? evaluateRepeatRowCondition(row, condition)
    : isShownForCondition(condition, activeState, stateNames, options));
  if (conditions.includes(true)) return true;
  return conditions.includes(undefined) ? undefined : false;
}

export function isElementVisible(element: MarkVSpecElement, activeState: string | undefined, stateNames: Set<string>, options: MarkVSpecRenderOptions, row?: MarkVSpecSampleRow): boolean {
  return elementVisibility(element, activeState, stateNames, options, row) === true;
}

function isElementDisabled(element: MarkVSpecElement, activeState: string | undefined, stateNames: Set<string>, options: MarkVSpecRenderOptions): boolean {
  return element.disabledWhen.some((condition) => isActiveCondition(condition, activeState, stateNames, options));
}

function resolveActiveTabItem(
  items: MarkVSpecElement["tabs"],
  active: string,
  activeState: string | undefined,
  stateNames: Set<string>,
  options: MarkVSpecRenderOptions
): MarkVSpecElement["tabs"][number] | undefined {
  return items.find((item) => item.activeWhen.some((condition) => isActiveCondition(condition, activeState, stateNames, options)))
    ?? items.find((item) => item.label === active)
    ?? items[0];
}

function resolveOpenAccordionItem(
  items: MarkVSpecElement["accordionItems"],
  open: string,
  activeState: string | undefined,
  stateNames: Set<string>,
  options: MarkVSpecRenderOptions
): MarkVSpecElement["accordionItems"][number] | undefined {
  return items.find((item) => item.openWhen.some((condition) => isActiveCondition(condition, activeState, stateNames, options)))
    ?? items.find((item) => item.label === open);
}

function isDisclosureOpen(element: MarkVSpecElement, activeState: string | undefined, stateNames: Set<string>, options: MarkVSpecRenderOptions): boolean {
  return element.openWhen.some((condition) => isActiveCondition(condition, activeState, stateNames, options))
    || isTruthyInitialValue(stringProperty(element, "open"));
}

function isActionMenuOpen(element: MarkVSpecElement, activeState: string | undefined, stateNames: Set<string>, options: MarkVSpecRenderOptions): boolean {
  return element.openWhen.some((condition) => isActiveCondition(condition, activeState, stateNames, options))
    || isTruthyInitialValue(stringProperty(element, "open"));
}

function routeResolvedStringProperty(element: MarkVSpecElement, key: string, context: ElementRenderContext): string {
  return resolveRouteExpressionValue(stringProperty(element, key), context.routeValues);
}

function rowDisplayProperty(element: MarkVSpecElement, key: string, context: ElementRenderContext, messages: RendererMessages): string | undefined {
  const expression = propertyString(element, key);
  const rowKey = repeatRowKey(expression);
  if (!rowKey) return undefined;
  const value = readRepeatRowValue(context.repeatRow, expression);
  if (typeof value === "number") return formatRepeatScalar(value, context.repeatRow?.fields[rowKey]);
  return value !== undefined && typeof value !== "object" ? String(value) : messages.repeatValueUnevaluated;
}

function renderRepeatChoice(
  element: MarkVSpecElement, context: ElementRenderContext, classes: string, label: string, disabled: boolean, messages: RendererMessages
): string {
  const choice = resolveRepeatChoice(element, context.repeatRow);
  const legend = label ? `<legend>${escapeHtml(label)}</legend>` : "";
  const note = (message: string) => `<span class="mm-repeat-status" role="note">${escapeHtml(message)}</span>`;
  const modeNote = choice.multiple === undefined ? note(messages.repeatChoiceModeUnevaluated) : "";
  const optionHtml = choice.options?.map((option) => {
    const label = escapeHtml(option.label ?? messages.repeatValueUnevaluated);
    if (choice.multiple === undefined || option.id === undefined || option.selected === undefined) {
      const selection = option.selected === undefined ? messages.repeatSelectionUnevaluated
        : option.selected ? messages.repeatChoiceSelected : messages.repeatChoiceUnselected;
      return `<span class="mm-choice-group-option">${label} ${note(selection)}</span>`;
    }
    const type = choice.multiple ? "checkbox" : "radio";
    const name = escapeHtml(element.id);
    // The authored ID remains the value even when two labels are identical.
    const value = escapeHtml(String(option.id));
    return `<label class="mm-choice-group-option"><input type="${type}" name="${name}" value="${value}"${option.selected ? " checked" : ""}${disabled ? " disabled" : ""}>${label}</label>`;
  }).join("") ?? note(messages.repeatOptionsUnevaluated);
  const disabledAttribute = disabled ? " disabled" : "";
  const groupMode = choice.multiple === undefined ? "unknown" : choice.multiple ? "multiple" : "single";
  return isolatedChoiceGroup(`<fieldset class="${classes}" data-mm-id="${escapeHtml(element.id)}" data-mm-choice-mode="${groupMode}"${disabledAttribute}>${legend}${modeNote}${optionHtml}</fieldset>`);
}

function isolatedChoiceGroup(group: string): string {
  // Native radio groups have a form owner. Each wireframe placement owns only its options.
  return `<form class="mm-choice-group-form">${group}</form>`;
}

function resolveRouteExpressionValue(value: string, routeValues: Record<string, string>): string {
  const match = /^\$\{\s*route\.([A-Za-z][A-Za-z0-9_-]*)\s*\}$/u.exec(value);
  if (!match) {
    return value;
  }
  return routeValues[match[1]] ?? value;
}

function elementValueFromElementSource(
  element: MarkVSpecElement,
  context: ElementRenderContext,
  visited: Set<string>,
  snapshot: import("./display-references.js").DisplayContext
): string | undefined {
  if (visited.has(element.id)) {
    return undefined;
  }
  visited.add(element.id);

  const targetId = elementValueReferenceId(stringProperty(element, "value"));
  const target = targetId ? context.elementById?.get(targetId) : undefined;
  if (!target) {
    return undefined;
  }

  if (sourceTypeForElement(target) === "element") {
    const nested = elementValueFromElementSource(target, context, visited, snapshot);
    if (nested !== undefined) {
      return nested;
    }
  }

  const resolved = context.result && displayStrings(context.result, target, snapshot).value;
  return resolved ?? stringProperty(target, "initial value")
    ?? stringProperty(target, "sample")
    ?? inputLiteralValue(stringProperty(target, "value"))
    ?? undefined;
}

function elementValueReferenceId(value: string): string | undefined {
  const match = /^(E-[\p{L}\p{N}-]+)\.value$/u.exec(value);
  return match?.[1];
}

function formatModelValue(value: string, format: string): string {
  if (format.trim() === "date yyyy/MM/dd") {
    const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(value);
    if (match) {
      return `${match[1]}/${match[2]}/${match[3]}`;
    }
  }
  const mapping = parseFormatMapping(format);
  return mapping.get(value) ?? value;
}

function parseFormatMapping(format: string): Map<string, string> {
  const mapping = new Map<string, string>();
  for (const part of format.split(",")) {
    const [from, to] = part.split("->").map((value) => value?.trim());
    if (from && to) {
      mapping.set(from, to);
    }
  }
  return mapping;
}

function inputLiteralValue(value: string): string {
  return /^model\.[^\s]+$/.test(value) ? "" : value;
}

function isTruthyInitialValue(value: string): boolean {
  const normalized = value.trim().toLowerCase();
  return Boolean(normalized && normalized !== "false" && normalized !== "0" && normalized !== "no" && normalized !== "off");
}

function parseDelimitedList(value: string, delimiter: string): string[] {
  if (!value.trim()) {
    return [];
  }

  return value
    .split(delimiter)
    .map((part) => part.trim())
    .filter(Boolean);
}

function renderSelectOption(value: string, label: string, selectedValues: Set<string>): string {
  const selected = selectedValues.has(value) ? " selected" : "";
  return `<option value="${escapeHtml(value)}"${selected}>${escapeHtml(label)}</option>`;
}

function selectedValueSet(value: string): Set<string> {
  return new Set(parseDelimitedList(value, ","));
}

function normalizePositiveInteger(value: string, fallback: number): number {
  const parsed = Number.parseInt(value, 10);
  return Number.isFinite(parsed) && parsed > 0 ? parsed : fallback;
}

function renderTableCells(
  columns: MarkVSpecElement["tableColumns"],
  cells: MarkVSpecElement["tableRows"][number]["cells"]
): string {
  if (columns.length === 0) {
    return cells.map((cell) => `<td>${escapeHtml(cell.value)}</td>`).join("");
  }

  return columns
    .map((column) => {
      const columnKeys = tableColumnSampleKeys(column);
      const cell = cells.find((candidate) => candidate.column === column.label || columnKeys.includes(candidate.column));
      return `<td>${escapeHtml(cell?.value ?? "")}</td>`;
    })
    .join("");
}

function listItemsForElement(element: MarkVSpecElement, context: ElementRenderContext): string[] {
  const overrideRows = context.sampleOverrides[element.id]?.rows;
  const sourceDataRows = sourceTypeForElement(element) === "data" ? element.sampleRows : undefined;
  const rows = overrideRows ?? sourceDataRows;
  if (rows) {
    if (rows.explicitEmpty && rows.rows.length === 0) {
      return ["(no data)"];
    }
    return rows.rows.map((row) => Object.values(row.fields).filter(Boolean).join(" / ")).filter(Boolean);
  }
  return parseDelimitedList(stringProperty(element, "items"), ",");
}

function renderTableColumnHeader(column: MarkVSpecElement["tableColumns"][number]): string {
  const sortLabel = column.sort === "asc" ? " &#8593;" : column.sort === "desc" ? " &#8595;" : column.sortable ? " &#8597;" : "";
  return `${escapeHtml(column.label)}${sortLabel}`;
}

interface RenderedTableRows {
  rows: MarkVSpecElement["tableRows"];
  explicitEmpty: boolean;
}

function tableRowsForElement(
  element: MarkVSpecElement,
  columns: MarkVSpecElement["tableColumns"],
  context: ElementRenderContext
): RenderedTableRows {
  const overrideRows = context.sampleOverrides[element.id]?.rows;
  if (overrideRows) {
    return {
      rows: sampleRowsToTableRows(overrideRows.rows, columns),
      explicitEmpty: overrideRows.explicitEmpty
    };
  }

  if (sourceTypeForElement(element) === "data" && element.sampleRows) {
    return {
      rows: sampleRowsToTableRows(element.sampleRows.rows, columns),
      explicitEmpty: element.sampleRows.explicitEmpty
    };
  }

  return { rows: element.tableRows, explicitEmpty: false };
}

function sampleRowsToTableRows(
  rows: NonNullable<MarkVSpecElement["sampleRows"]>["rows"],
  columns: MarkVSpecElement["tableColumns"]
): MarkVSpecElement["tableRows"] {
  return rows.map((row) => ({
    location: row.location,
    raw: row.raw,
    cells: columns.length > 0
      ? columns.map((column) => {
          const key = tableColumnSampleKeys(column).find((candidate) => row.fields[candidate] !== undefined) ?? column.label;
          return {
            column: key,
            value: row.fields[key] ?? row.fields[column.label] ?? "",
            location: row.fieldLocations[key]?.[0] ?? row.location,
            raw: `${key}: ${row.fields[key] ?? ""}`
          };
        })
      : Object.entries(row.fields).map(([key, value]) => ({
          column: key,
          value,
          location: row.fieldLocations[key]?.[0] ?? row.location,
          raw: `${key}: ${value}`
        }))
  }));
}

function normalizeHeadingLevel(value: string): 1 | 2 | 3 | 4 | 5 | 6 {
  const level = Number.parseInt(value, 10);
  if (level >= 1 && level <= 6) {
    return level as 1 | 2 | 3 | 4 | 5 | 6;
  }

  return 2;
}

function renderFieldMessages(
  elementId: string,
  displays: MarkVSpecRenderOptions["fieldErrorDisplays"],
  result: MarkVSpecParseResult | undefined
): string {
  if (!result || !displays?.length) return "";
  let html = "";
  for (const { target, message, matchBy } of displays) {
    if (matchBy !== undefined || !target || !message || parseFieldErrorTarget(target) !== elementId) continue;
    const resolved = resolveDisplayMessageReference(message, result);
    if (!resolved?.textSummary.length) continue;
    const source = `data-mm-display-source="${escapeHtml(resolved.sourceId)}"`;
    const marker = `<code class="mm-id mm-marker mm-marker-message" data-mm-marker-category="message" ${source}>${escapeHtml(resolved.marker)}</code>`;
    html += `<div class="mm-field-error" data-mm-field-error-for="${escapeHtml(elementId)}"><div class="mm-field-error-message" ${source}>${marker}${resolved.textSummary.map(escapeHtml).join("<br>")}</div></div>`;
  }
  return html;
}

// A composed control belongs to its template in every view. Only the
// actions applicable to this view appear beside it, without local links.
function templateControlCaption(
  element: MarkVSpecElement,
  result: MarkVSpecParseResult | undefined,
  state: string | undefined,
  options: MarkVSpecRenderOptions
): string {
  if (element.documentRole !== "template" || !result?.screen.template) return "";
  const controls = result.actions.filter(action => action.documentRole === "template" && (
    action.id === element.properties.action || action.trigger?.elementId === element.id ||
    action.sharedTriggers?.some(trigger => trigger.elementId === element.id)
  ));
  if (!controls.length) return "";
  const owner = isMarkerVisible("element", options)
    ? `<span class="mm-template-element"> / ${escapeHtml(element.id)}</span>` : "";
  const actions = isMarkerVisible("action", options)
    ? controls.filter(action => actionAppliesToState(action, state, { unscoped: "always" }))
      .map(action => `<span class="mm-template-action"> / ${escapeHtml(action.id)}</span>`).join("")
    : "";
  if (!owner && !actions) return "";
  // Long IDs use their own line, outside the numbered marker overlay.
  return `<small class="mm-template-caption" style="display:block;overflow-wrap:anywhere;line-height:1.3">${escapeHtml(result.screen.template)}${owner}${actions}</small>`;
}

function wrapElement(markers: string, elementType: string, elementHtml: string, wrapperStyle: string | undefined, errors: string, templateLabel: string, repeatedPlacement?: () => number): string {
  const classes = [
    "mm-element-wrap",
    cssClass("mm-element-wrap", elementType),
    markers ? "mm-element-wrap-annotated" : ""
  ].filter(Boolean).join(" ");
  const styleAttribute = wrapperStyle ? ` style="${escapeHtml(wrapperStyle)}"` : "";
  const elementId = /\sdata-mm-id="([^"]+)"/u.exec(elementHtml)?.[1];
  const renderKey = elementId ? `<!--mm-render-key:element:${elementId}-->` : "";
  const renderKeyAttribute = elementId ? ` data-mm-render-key="${escapeHtml(`element:${elementId}`)}"` : "";
  const placement = repeatedPlacement ? ` data-mm-placement="${repeatedPlacement()}"` : "";
  return `${renderKey}<div class="${classes}"${styleAttribute}${renderKeyAttribute}${placement}>${elementHtml}<span class="mm-annotation-row">${markers}</span>${templateLabel}${errors}</div>`;
}

function safePreviewHref(value: string | undefined): string {
  const normalized = value?.trim() || "#";
  const lower = decodedHtmlUrl(normalized);
  if (/^(?:javascript|vbscript|data):/u.test(lower)) {
    return "#";
  }
  return normalized;
}

function decodedHtmlUrl(value: string): string {
  return value
    .replace(/&#(?:x([0-9a-f]+)|([0-9]+));/giu, (_match, hex: string | undefined, decimal: string | undefined) => {
      const codePoint = Number.parseInt(hex ?? decimal ?? "0", hex ? 16 : 10);
      return Number.isFinite(codePoint) && codePoint >= 0 && codePoint <= 0x10ffff ? String.fromCodePoint(codePoint) : "";
    })
    .trim()
    .replace(/[\u0000-\u001f\u007f\s]+/gu, "")
    .toLowerCase();
}

// Keep the comparison index aligned with the wireframe, including item-level conditions.
export function previewElementStatus(element: MarkVSpecElement, state: string | undefined, states: Set<string>, options: MarkVSpecRenderOptions) {
  ({ activeState: state, stateNames: states, options } = documentPreviewContext(element, state, states, options));
  const open = element.type === "Disclosure" ? isDisclosureOpen(element, state, states, options)
    : element.type === "ActionMenu" && isActionMenuOpen(element, state, states, options);
  return {
    disabled: isElementDisabled(element, state, states, options),
    open,
    disabledItems: open ? element.actionMenuItems.filter(item =>
      item.disabledWhen.some(condition => isActiveCondition(condition, state, states, options))).map(item => item.label) : [],
    tab: resolveActiveTabItem(element.tabs, stringProperty(element, "active"), state, states, options)?.label,
    accordion: resolveOpenAccordionItem(element.accordionItems, stringProperty(element, "open"), state, states, options)?.label
  };
}
