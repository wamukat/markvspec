import { PARTIAL_PREVIEW_MAX_DEPTH } from "@markvspec/document-renderer";
export { PARTIAL_PREVIEW_MAX_DEPTH, partialStateForTarget } from "@markvspec/document-renderer";
import { existsSync, readdirSync } from "node:fs";
import {
  allResolvedLayoutGroups,
  appendScenarioDiagnostics,
  markScenarioDocumentPath,
  scenarioCompositionDiagnostics,
  scenarioDefinitionDocuments,
  scenarioDocumentPath,
  partialStateDiagnostics,
  isProjectReferenceAllowed,
  resolveProjectPath,
  type MarkVSpecParseResult
} from "@markvspec/core";

import { isPartialId, type DocumentReferenceInfo } from "@markvspec/document-renderer/design/references";
export { isPartialId, type DocumentReferenceInfo } from "@markvspec/document-renderer/design/references";

interface PartialPreviewLoadOptions {
  sourcePath: string;
  result: MarkVSpecParseResult;
  referenceInfo: Map<string, DocumentReferenceInfo> | undefined;
  workspaceRoot: string | undefined;
  parseFile: (path: string) => MarkVSpecParseResult | undefined;
  resolveRealPath: (path: string) => string | undefined;
}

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
  markScenarioDocumentPath(options.result, options.sourcePath);
  const definitions = scenarioDefinitionDocuments(options.result);
  for (const definition of definitions) {
    loadPartialPreviewDependencies(
      scenarioDocumentPath(definition) ?? options.sourcePath,
      definition,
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
    const fieldDiagnostics = partialStateDiagnostics(definition, partials);
    appendScenarioDiagnostics(options.result.diagnostics, fieldDiagnostics, options.sourcePath);
  }
  for (const [partialId, partial] of partials) {
    for (const diagnostic of partial.diagnostics) {
      if (diagnostic.code === "screenData.invalid" || diagnostic.code === "ruleResult.invalid" || diagnostic.severity === "error") {
        appendScenarioDiagnostics(options.result.diagnostics, [{ ...diagnostic, sourcePath: paths.get(partialId) }], options.sourcePath);
      }
    }
    options.result.diagnostics.push(...partialStateDiagnostics(partial, partials, partialId));
    appendScenarioDiagnostics(options.result.diagnostics, scenarioCompositionDiagnostics(partial, partials), options.sourcePath);
  }
  appendScenarioDiagnostics(options.result.diagnostics, scenarioCompositionDiagnostics(options.result, partials), options.sourcePath);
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
      markScenarioDocumentPath(partial.result, partial.path);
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
