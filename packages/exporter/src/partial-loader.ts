import { existsSync, readdirSync } from "node:fs";
import {
  allResolvedLayoutGroups,
  defaultDisplayState,
  isProjectReferenceAllowed,
  resolveProjectPath,
  type MarkVSpecParseResult
} from "@markvspec/core";

export interface DocumentReferenceInfo {
  path?: string;
  displayPath?: string;
  title?: string;
  status?: string;
}

interface PartialPreviewLoadOptions {
  sourcePath: string;
  result: MarkVSpecParseResult;
  referenceInfo: Map<string, DocumentReferenceInfo> | undefined;
  workspaceRoot: string | undefined;
  parseFile: (path: string) => MarkVSpecParseResult | undefined;
  resolveRealPath: (path: string) => string | undefined;
}

export const PARTIAL_PREVIEW_MAX_DEPTH = 10;

export function enrichPartialReferenceInfo(
  references: Map<string, DocumentReferenceInfo>,
  partials: Map<string, MarkVSpecParseResult>
): void {
  for (const [partialId, partial] of partials) {
    updateDocumentReferenceInfo(references, partialId, {
      title: partial.screen.title,
      status: "loaded"
    });
  }
}

export function loadPartialPreviewsForScreen(
  options: PartialPreviewLoadOptions
): { partials: Map<string, MarkVSpecParseResult>; paths: Map<string, string> } {
  const partials = new Map<string, MarkVSpecParseResult>();
  const paths = new Map<string, string>();
  loadPartialPreviewDependencies(
    options.sourcePath,
    options.result,
    options.result,
    options.referenceInfo,
    partials,
    paths,
    options.workspaceRoot,
    options.parseFile,
    options.resolveRealPath,
    [],
    0
  );
  validatePartialPreviewStates(options.result, partials);
  for (const [partialId, partial] of partials) {
    validatePartialPreviewStates(partial, partials, options.result, partialId);
  }
  return { partials, paths };
}

export function updateDocumentReferenceInfo(
  references: Map<string, DocumentReferenceInfo> | undefined,
  referenceId: string,
  patch: Partial<DocumentReferenceInfo>
): void {
  if (!references) {
    return;
  }
  const current = references.get(referenceId) ?? {};
  references.set(referenceId, { ...current, ...patch });
}

function loadPartialPreviewDependencies(
  sourcePath: string,
  result: MarkVSpecParseResult,
  diagnosticsTarget: MarkVSpecParseResult,
  referenceInfo: Map<string, DocumentReferenceInfo> | undefined,
  partials: Map<string, MarkVSpecParseResult>,
  paths: Map<string, string>,
  workspaceRoot: string | undefined,
  parseFile: (path: string) => MarkVSpecParseResult | undefined,
  resolveRealPath: (path: string) => string | undefined,
  stack: string[],
  depth: number
): void {
  const partialIds = partialIdsReferencedBy(result);
  for (const partialId of partialIds) {
    if (stack.includes(partialId)) {
      diagnosticsTarget.diagnostics.push({
        severity: "error",
        message: `Circular partial reference detected: ${[...stack, partialId].join(" -> ")}.`,
        line: 1
      });
      continue;
    }
    if (depth >= PARTIAL_PREVIEW_MAX_DEPTH) {
      diagnosticsTarget.diagnostics.push({
        severity: "error",
        message: `Partial nesting exceeds maximum depth ${PARTIAL_PREVIEW_MAX_DEPTH} at ${partialId}.`,
        line: 1
      });
      continue;
    }
    if (partials.has(partialId)) {
      continue;
    }
    const partial = loadPartialPreviewById(sourcePath, result, diagnosticsTarget, partialId, referenceInfo, workspaceRoot, parseFile, resolveRealPath);
    if (partial) {
      partials.set(partialId, partial.result);
      paths.set(partialId, partial.path);
      loadPartialPreviewDependencies(partial.path, partial.result, diagnosticsTarget, referenceInfo, partials, paths, workspaceRoot, parseFile, resolveRealPath, [...stack, partialId], depth + 1);
    }
  }
}

function partialIdsReferencedBy(result: MarkVSpecParseResult): Set<string> {
  const ids = new Set<string>();
  for (const group of allResolvedLayoutGroups(result)) {
    const partialId = group.partial?.id;
    if (partialId && isPartialId(partialId)) {
      ids.add(partialId);
    }
  }
  for (const action of result.actions) {
    for (const step of action.processSteps) {
      for (const detail of step.details) {
        if (detail.key === "partial" && isPartialId(detail.value)) {
          ids.add(detail.value);
        }
      }
      for (const outcome of step.outcomes) {
        if (outcome.content && isPartialId(outcome.content)) {
          ids.add(outcome.content);
        }
        if (outcome.display?.partial && isPartialId(outcome.display.partial)) {
          ids.add(outcome.display.partial);
        }
        for (const detail of outcome.display?.contentSource ?? []) {
          if (detail.key === "partial" && isPartialId(detail.value)) {
            ids.add(detail.value);
          }
        }
      }
    }
    for (const outcome of action.outcomes) {
      if (outcome.content && isPartialId(outcome.content)) {
        ids.add(outcome.content);
      }
      if (outcome.display?.partial && isPartialId(outcome.display.partial)) {
        ids.add(outcome.display.partial);
      }
      for (const detail of outcome.display?.contentSource ?? []) {
        if (detail.key === "partial" && isPartialId(detail.value)) {
          ids.add(detail.value);
        }
      }
    }
  }
  return ids;
}

function loadPartialPreviewById(
  screenPath: string,
  result: MarkVSpecParseResult,
  diagnosticsTarget: MarkVSpecParseResult,
  partialId: string,
  referenceInfo: Map<string, DocumentReferenceInfo> | undefined,
  workspaceRoot: string | undefined,
  parseFile: (path: string) => MarkVSpecParseResult | undefined,
  resolveRealPath: (path: string) => string | undefined
): { result: MarkVSpecParseResult; path: string } | undefined {
  const referencedPath = result.screen.references.partials[partialId];
  if (referencedPath) {
    const resolvedPath = resolveProjectPath(screenPath, referencedPath);
    updateDocumentReferenceInfo(referenceInfo, partialId, {
      path: resolvedPath,
      displayPath: referencedPath
    });
    if (!isProjectReferenceAllowed(resolvedPath, workspaceRoot, resolveRealPath)) {
      updateDocumentReferenceInfo(referenceInfo, partialId, { status: "outside workspace" });
      diagnosticsTarget.diagnostics.push({
        severity: "error",
        message: `Partial reference ${partialId} is outside the workspace: ${referencedPath}.`,
        line: 1
      });
      return undefined;
    }

    const partial = parseFile(resolvedPath);
    if (!partial) {
      updateDocumentReferenceInfo(referenceInfo, partialId, { status: "missing" });
      diagnosticsTarget.diagnostics.push({
        severity: "error",
        message: `Partial reference ${partialId} file not found: ${referencedPath}.`,
        line: 1
      });
      return undefined;
    }

    if (partial.screen.id !== partialId) {
      updateDocumentReferenceInfo(referenceInfo, partialId, {
        title: partial.screen.title,
        status: "id mismatch"
      });
      diagnosticsTarget.diagnostics.push({
        severity: "error",
        message: `Partial reference ${partialId} points to file with partial ID ${partial.screen.id ?? "missing"}.`,
        line: 1
      });
      return undefined;
    }
    if (partial.screen.type !== "partial") {
      updateDocumentReferenceInfo(referenceInfo, partialId, {
        title: partial.screen.title,
        status: "wrong type"
      });
      diagnosticsTarget.diagnostics.push({
        severity: "error",
        message: `Partial reference ${partialId} points to a non-partial document.`,
        line: 1
      });
      return undefined;
    }
    return { result: partial, path: resolvedPath };
  }

  const candidates = [
    resolveProjectPath(screenPath, `../partials/${partialId.toLowerCase().replace(/^prt-/u, "")}.vspec.md`),
    ...partialFileCandidates(resolveProjectPath(screenPath, "../partials")),
    ...partialFileCandidates(resolveProjectPath(screenPath, "partials"))
  ];
  const seen = new Set<string>();
  for (const candidate of candidates) {
    if (seen.has(candidate) || !isProjectReferenceAllowed(candidate, workspaceRoot, resolveRealPath) || !existsSync(candidate)) {
      continue;
    }
    seen.add(candidate);
    const partial = parseFile(candidate);
    if (!partial) {
      continue;
    }
    if (partial.screen.id === partialId && partial.screen.type === "partial") {
      return { result: partial, path: candidate };
    }
  }
  return undefined;
}

function partialFileCandidates(directory: string): string[] {
  if (!existsSync(directory)) {
    return [];
  }
  try {
    return readdirSync(directory)
      .filter((name) => name.endsWith(".vspec.md"))
      .map((name) => `${directory.replace(/\/$/u, "")}/${name}`);
  } catch {
    return [];
  }
}

export function isPartialId(value: string): boolean {
  return /^PRT-[\p{L}\p{N}-]+$/u.test(value);
}

function validatePartialPreviewStates(
  result: MarkVSpecParseResult,
  partials: Map<string, MarkVSpecParseResult>,
  diagnosticsTarget: MarkVSpecParseResult = result,
  contextPartialId?: string
): void {
  for (const group of allResolvedLayoutGroups(result)) {
    const reference = group.partial;
    const partial = reference?.id && partials.get(reference.id);
    if (!reference || !partial) {
      continue;
    }
    const stateNames = new Set(partial.states.map((state) => state.name));
    for (const [parent, state] of Object.entries(reference.states)) {
      if (state && !stateNames.has(state)) {
        diagnosticsTarget.diagnostics.push({
          severity: "warning",
          message: `${contextPartialId ? `Partial ${contextPartialId} ` : ""}Layout ${group.id} references missing partial state ${state} in ${reference.id}.`,
          line: reference.propertyLocations[`states ${parent}`]?.[0]?.line ?? reference.location.line
        });
      }
    }
  }
}

export function partialStateForTarget(
  target: { stateByScreenState: ReadonlyMap<string, string>; defaultState?: string },
  partial: MarkVSpecParseResult,
  screenState: string | undefined
): string | undefined {
  const stateNames = new Set(partial.states.map((state) => state.name));
  if (screenState) {
    const mapped = target.stateByScreenState.get(screenState);
    if (mapped && stateNames.has(mapped)) {
      return mapped;
    }
  }
  const mappedDefault = target.defaultState && stateNames.has(target.defaultState)
    ? target.defaultState
    : undefined;
  return mappedDefault
    ?? defaultDisplayState(partial)?.name
    ?? partial.states.find((state) => state.initial)?.name
    ?? partial.states[0]?.name;
}
