import {
  entityMarkerReadModel,
  preferredLayoutGroupForViewport,
  type MarkVSpecMarkerEntity,
  type MarkVSpecParseResult
} from "@markvspec/core";
import {
  escapeHtml,
  text
} from "./design-document-renderer.js";
import { sourceAnchorAttributesForId } from "./source-anchor.js";

export type EntityReferenceKind = "action" | "layout" | "element" | "form-group" | "message" | "document" | "error-code";

export interface EntityReference {
  readonly id: string;
  readonly category: EntityReferenceKind;
  readonly marker?: string;
  readonly hideDuplicateId?: boolean;
  readonly label?: string;
  readonly href?: string;
  readonly displaySource?: string;
  readonly sourceAnchorAttributes?: string;
}

export function referenceForDetailId(result: MarkVSpecParseResult, id: string | undefined): string {
  if (!id) {
    return "";
  }

  if (id.startsWith("L-")) {
    return referenceChipForId(result, id) || renderDetailRefId(id);
  }

  if (id.startsWith("E-")) {
    return referenceChipForId(result, id) || renderDetailRefId(id);
  }

  if (id.startsWith("A-")) {
    return referenceChipForId(result, id) || renderDetailRefId(id);
  }

  if (id.startsWith("F-")) {
    const formGroup = result.formGroups.find((candidate) => candidate.id === id);
    return referenceChipForId(result, id) || (formGroup ? renderFormGroupReferenceId(id) : renderDetailRefId(id));
  }

  return referenceChipForId(result, id) || (isDocumentRefId(id) ? renderDocumentRefId(id) : isInternalId(id) ? renderDetailRefId(id) : text(id));
}

export function renderDetailRefId(id: string): string {
  return `<span class="mm-detail-ref-id">${escapeHtml(id)}</span>`;
}

export function renderFormGroupReferenceId(id: string): string {
  return `<a class="mm-detail-ref-link" href="#${formGroupsAnchor()}">${renderDetailRefId(id)}</a>`;
}

export function formGroupsAnchor(): string {
  return "form-groups";
}

export function screenAnchor(): string {
  return "screen";
}

export function stateViewsAnchor(): string {
  return "state-views";
}

export function validationRulesAnchor(): string {
  return "validation-rules";
}

export function businessRulesAnchor(): string {
  return "business-rules";
}

export function errorCodesAnchor(): string {
  return "error-codes";
}

export function renderDocumentRefId(id: string): string {
  return `<code class="mm-document-ref-id">${escapeHtml(id)}</code>`;
}

export function isDocumentRefId(value: string): boolean {
  return /^(?:SCR|TPL|PRT)-[\p{L}\p{N}-]+$/u.test(value);
}

export function findMarker(result: MarkVSpecParseResult, id: string): string | undefined {
  const layout = preferredLayoutById(result, id);
  if (layout) {
    return markerForEntity(layout);
  }

  const element = result.elements.find((candidate) => candidate.id === id);
  if (element) {
    return markerForEntity(element);
  }

  const action = result.actions.find((candidate) => candidate.id === id);
  if (action) {
    return markerForEntity(action);
  }

  const formGroup = result.formGroups.find((candidate) => candidate.id === id);
  if (formGroup) {
    return markerForEntity(formGroup);
  }

  return undefined;
}

export function renderEntityRefChip(input: EntityReference): string {
  const marker = input.marker?.trim() || input.id;
  const markerAttributes = [
    `class="mm-id mm-marker mm-marker-${input.category}"`,
    `data-mm-marker-category="${escapeHtml(input.category)}"`,
    input.displaySource ? `data-mm-display-source="${escapeHtml(input.displaySource)}"` : ""
  ].filter(Boolean).join(" ");
  const markerHtml = `<code ${markerAttributes}>${escapeHtml(marker)}</code>`;
  const labelHtml = input.category === "element"
    ? input.hideDuplicateId && marker === input.id ? "" : ` ${renderDetailRefId(input.id)}`
    : input.label
      ? ` ${text(input.label)}`
      : "";
  const classes = `mm-ref-chip mm-ref-chip-${input.category}`;
  const title = input.label ? ` title="${escapeHtml(`${input.id} ${input.label}`)}"` : ` title="${escapeHtml(input.id)}"`;
  const refIdAttribute = ` data-mm-ref-id="${escapeHtml(input.id)}"`;
  const sourceAnchorAttributes = input.sourceAnchorAttributes ?? "";
  const body = `${markerHtml}${labelHtml}`;
  return input.href
    ? `<a class="${classes}" href="${escapeHtml(input.href)}"${refIdAttribute}${sourceAnchorAttributes}${title}>${body}</a>`
    : `<span class="${classes}"${refIdAttribute}${sourceAnchorAttributes}${title}>${body}</span>`;
}

export function markerBadgeForId(result: MarkVSpecParseResult, id: string | undefined, linkAction = true): string {
  if (!id || !isInternalId(id)) {
    return "";
  }

  const category = markerCategoryForId(id);
  if (!category) {
    return "";
  }

  const marker = findMarker(result, id) || id;
  const badge = `<code class="mm-id mm-marker mm-marker-${category}" data-mm-marker-category="${category}">${escapeHtml(marker)}</code>`;
  if (category === "action" && linkAction && result.actions.some(action => action.id === id)) {
    return `<a class="mm-marker-link" href="#${actionDetailAnchor(id)}">${badge}</a>`;
  }
  return badge;
}

export function referenceChipForId(result: MarkVSpecParseResult, id: string, linkAction = true, linkEntity = false, hideDuplicateId = false): string {
  if (id.startsWith("SCR-")) {
    return renderEntityRefChip({
      id,
      category: "document",
      marker: id,
      label: result.screen.id === id ? result.screen.title ?? result.screen.heading ?? id : id,
      href: linkEntity && result.screen.id === id ? `#${screenAnchor()}` : undefined,
      sourceAnchorAttributes: sourceAnchorAttributesForId(result, id)
    });
  }

  if (id.startsWith("A-")) {
    const action = result.actions.find((candidate) => candidate.id === id);
    if (!action) return renderDetailRefId(id);
    return renderEntityRefChip({
      id,
      category: "action",
      marker: findMarker(result, id) || id,
      label: action.name || id,
      href: linkAction ? `#${actionDetailAnchor(id)}` : undefined,
      sourceAnchorAttributes: sourceAnchorAttributesForId(result, id)
    });
  }

  if (id.startsWith("L-")) {
    const layout = preferredLayoutById(result, id);
    return renderEntityRefChip({
      id,
      category: "layout",
      marker: findMarker(result, id) || id,
      label: layout?.name || id,
      href: linkEntity ? `#${stateViewsAnchor()}` : undefined,
      sourceAnchorAttributes: sourceAnchorAttributesForId(result, id)
    });
  }

  if (id.startsWith("E-")) {
    return renderEntityRefChip({
      id,
      category: "element",
      hideDuplicateId,
      marker: findMarker(result, id) || id,
      label: id,
      href: linkEntity ? `#${stateViewsAnchor()}` : undefined,
      sourceAnchorAttributes: sourceAnchorAttributesForId(result, id)
    });
  }

  if (id.startsWith("F-")) {
    const formGroup = result.formGroups.find((candidate) => candidate.id === id);
    return renderEntityRefChip({
      id,
      category: "form-group",
      marker: findMarker(result, id) || id,
      label: formGroup?.name || id,
      href: `#${formGroupsAnchor()}`,
      sourceAnchorAttributes: sourceAnchorAttributesForId(result, id)
    });
  }

  if (id.startsWith("V-") || id.startsWith("R-")) {
    const validation = result.validations.find((candidate) => candidate.id === id);
    const rule = result.rules.find((candidate) => candidate.id === id);
    return renderEntityRefChip({
      id,
      category: "message",
      marker: markerForEntity(validation) || markerForEntity(rule) || id,
      label: validation?.name || rule?.name || id,
      href: linkEntity && validation ? `#${validationRulesAnchor()}` : linkEntity && rule ? `#${businessRulesAnchor()}` : undefined,
      displaySource: id
    });
  }

  if (id.startsWith("ERR-")) {
    const errorCode = result.errorCodes.find((candidate) => candidate.id === id);
    return renderEntityRefChip({
      id,
      category: "error-code",
      marker: markerForEntity(errorCode) || id,
      label: errorCode?.name || id,
      href: linkEntity && errorCode ? `#${errorCodesAnchor()}` : undefined
    });
  }

  return "";
}

export function actionDetailAnchor(actionId: string): string {
  return `action-detail-${encodeURIComponent(actionId)}`;
}

export function markerCategoryForId(id: string): "layout" | "element" | "action" | "form-group" | undefined {
  if (id.startsWith("L-")) {
    return "layout";
  }

  if (id.startsWith("E-")) {
    return "element";
  }

  if (id.startsWith("A-")) {
    return "action";
  }

  if (id.startsWith("F-")) {
    return "form-group";
  }

  return undefined;
}

export function isInternalId(value: string): boolean {
  return /^(?:ERR|L|E|F|A|R|V)-[\p{L}\p{N}-]+$/u.test(value);
}

function preferredLayoutById(
  result: MarkVSpecParseResult,
  layoutId: string,
  viewport?: string
): MarkVSpecParseResult["layoutGroups"][number] | undefined {
  return preferredLayoutGroupForViewport(result, layoutId, viewport)
    ?? preferredSlotContentLayoutGroupForViewport(result, layoutId, viewport);
}

function preferredSlotContentLayoutGroupForViewport(
  result: MarkVSpecParseResult,
  layoutId: string,
  viewport?: string
): MarkVSpecParseResult["layoutGroups"][number] | undefined {
  const candidates = result.slotContents
    .flatMap((slot) => slot.layoutGroups)
    .filter((group) => group.id === layoutId);
  if (viewport) {
    return candidates.find((group) => group.viewport === viewport)
      ?? candidates.find((group) => !group.viewport)
      ?? candidates[0];
  }
  return candidates.find((group) => !group.viewport) ?? candidates[0];
}

function markerForEntity(entity: MarkVSpecMarkerEntity | undefined): string | undefined {
  return entity ? entityMarkerReadModel(entity).marker : undefined;
}
