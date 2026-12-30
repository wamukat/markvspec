import { createMarkVSpecDiagnostic } from "./diagnostic-messages.js";
import { elementPlacements, placementViewports, type MarkVSpecElementPlacement } from "./repeated-placement.js";
import { isRepeatRowCondition, repeatRowKey } from "./repeat-domain.js";
import type {
  MarkVSpecDiagnostic,
  MarkVSpecParseResult,
  MarkVSpecProcessStep,
  MarkVSpecRouteParam,
  MarkVSpecRowFrom
} from "./types.js";

export interface MarkVSpecRowFromViewport {
  viewport: string;
  status: "resolved" | "unplaced" | "outside-repeat" | "ambiguous";
  placements: MarkVSpecElementPlacement[];
}

export interface MarkVSpecRowFromResolution {
  declaration: MarkVSpecRowFrom;
  viewports: MarkVSpecRowFromViewport[];
}

export function resolveMarkVSpecRowFrom(
  result: MarkVSpecParseResult, step: MarkVSpecProcessStep
): MarkVSpecRowFromResolution | undefined {
  const declaration = step.rowFrom;
  if (!declaration) return undefined;
  return {
    declaration,
    viewports: placementViewports(result).map(viewport => {
      const placements = elementPlacements(result, declaration.elementId, viewport);
      const origins = new Set(placements.map(placement => placement.repeatOccurrence));
      const status = origins.size === 0 ? "unplaced"
        : origins.size > 1 ? "ambiguous"
        : origins.has(undefined) ? "outside-repeat" : "resolved";
      return { viewport, status, placements };
    })
  };
}

export function validateMarkVSpecRowFromReferences(
  result: MarkVSpecParseResult, diagnostics: MarkVSpecDiagnostic[]
): void {
  const scopedReference = (value: string, line: number, guard = false): void => {
    if (guard ? !isRepeatRowCondition(value) : !repeatRowKey(value)) return;
    diagnostics.push(createMarkVSpecDiagnostic("error", "action.rowFrom.scope", { value }, line));
  };
  const checkParams = (params: readonly MarkVSpecRouteParam[]): void => {
    for (const param of params) scopedReference(param.source, param.location.line);
  };
  for (const action of result.actions) {
    checkParams(action.routeParams);
    for (const outcome of action.outcomes) checkParams(outcome.routeParams);
    for (const step of action.processSteps) {
      if (step.rowFrom) {
        if (step.receives.length) {
          diagnostics.push(createMarkVSpecDiagnostic("error", "action.rowFrom.receive", {}, step.rowFrom.location.line));
        }
        continue;
      }
      for (const outcome of step.outcomes) checkParams(outcome.routeParams);
      for (const detail of step.details) {
        if (detail.scope !== "params" && !detail.key.includes(".params.")) continue;
        scopedReference(detail.value, detail.location.line);
        if (detail.sendWhen && detail.sendWhenLocation) {
          scopedReference(detail.sendWhen, detail.sendWhenLocation.line, true);
        }
      }
      for (const key of ["when", "skip when"] as const) {
        const values = key === "when" ? step.when : step.skipWhen;
        values.forEach((value, index) =>
          scopedReference(value, step.propertyLocations[key]?.[index]?.line ?? step.location.line, true));
      }
    }
  }
}

const placementCodes = ["undefinedElement", "wrongAction", "outsideRepeat", "ambiguous"] as const;
type PlacementCode = (typeof placementCodes)[number];

function placementCode(code: PlacementCode): `action.rowFrom.${PlacementCode}` {
  return `action.rowFrom.${code}`;
}

export function isRowFromPlacementDiagnostic(diagnostic: MarkVSpecDiagnostic): boolean {
  return placementCodes.some(code => diagnostic.code === placementCode(code));
}

export function rowFromPlacementDiagnostics(
  result: MarkVSpecParseResult,
  { screenSourcePath, templateSourcePath }: { screenSourcePath?: string; templateSourcePath?: string } = {}
): MarkVSpecDiagnostic[] {
  const diagnostics: MarkVSpecDiagnostic[] = [];
  const elements = new Map(result.elements.map(element => [element.id, element]));
  for (const action of result.actions) {
    const sourcePath = action.documentRole === "template" ? templateSourcePath : screenSourcePath;
    for (const step of action.processSteps) {
      if (!step.rowFrom || step.receives.length > 0) continue;
      const { elementId, location } = step.rowFrom;
      const params = { elementId, actionId: action.id };
      const report = (code: PlacementCode, viewports?: string[]) => diagnostics.push({
        ...createMarkVSpecDiagnostic("error", placementCode(code),
          viewports ? { ...params, viewports: viewports.join(", ") } : params, location.line),
        ...(sourcePath ? { sourcePath } : {})
      });

      const element = elements.get(elementId);
      if (!element) {
        report("undefinedElement");
        continue;
      }
      const triggersAction = element.properties.action === action.id
        || [...element.tabs, ...element.accordionItems, ...element.actionMenuItems].some(item => item.action === action.id);
      if (!triggersAction) {
        report("wrongAction");
        continue;
      }

      const viewports = resolveMarkVSpecRowFrom(result, step)?.viewports ?? [];
      const ambiguous: string[] = [];
      const outside: string[] = [];
      for (const { status, viewport } of viewports) {
        if (status === "ambiguous") ambiguous.push(viewport);
        if (status === "outside-repeat") outside.push(viewport);
      }
      if (ambiguous.length) report("ambiguous", ambiguous);
      if (outside.length || viewports.every(view => view.status === "unplaced")) {
        report("outsideRepeat", outside);
      }
    }
  }
  return diagnostics;
}
