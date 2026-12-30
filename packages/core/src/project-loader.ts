import { reportError, reportWarning } from "./report.js";
import { appendScenarioDiagnostics, markScenarioDocumentPath, registerScenarioTemplate, scenarioCompositionDiagnostics, sharedViewContractDiagnostics, usesIndependentTemplatePreview } from "./scenario-composition.js";
import { displayMatchPlacementDiagnostics } from "./display-match.js";
import { isSendingPlacementDiagnostic, sendingDiagnostics } from "./sending.js";
import { transferDiagnostics } from "./handoffs.js";
import { PARTIAL_REFERENCE_MAX_DEPTH } from "./partial-reference-limit.js";
import { partialStateDiagnostics } from "./partial-state-diagnostics.js";
import { parseMarkVSpec } from "./parser.js";
import { processStepDetail as processStepDetailFromReadModel } from "./action-process-read-model.js";
import { elementIdPattern, layoutIdPattern } from "./ids.js";
import { projectRouteLookup } from "./project-graph.js";
import { missingProjectPathDiagnostic, parseMarkVSpecProject } from "./project-parser.js";
import { isRowFromPlacementDiagnostic, rowFromPlacementDiagnostics } from "./row-from.js";
import type {
  MarkVSpecAction,
  MarkVSpecActionOutcome,
  MarkVSpecDiagnostic,
  MarkVSpecLayoutGroup,
  MarkVSpecParseResult,
  MarkVSpecProcessStep,
  MarkVSpecProjectDocumentGraph,
  MarkVSpecProjectDocumentGraphEdge,
  MarkVSpecProjectDocumentGraphNode,
  MarkVSpecLoadedProjectScreen,
  MarkVSpecProjectLoadResult,
  MarkVSpecProjectParseResult,
  MarkVSpecProjectScreen,
  MarkVSpecRouteParam,
  MarkVSpecTransition,
  SourceLocation
} from "./types.js";

export interface MarkVSpecProjectLoaderOptions {
  projectPath?: string;
  workspaceRoot?: string;
  realpath?(path: string): string | undefined;
  readFile(path: string): string | undefined;
}

export { PARTIAL_REFERENCE_MAX_DEPTH } from "./partial-reference-limit.js";
const slotDefaultIdRegex = new RegExp(String.raw`^(?:${elementIdPattern}|${layoutIdPattern})$`, "u");

export function loadMarkVSpecProject(
  projectSource: string | MarkVSpecProjectParseResult,
  options: MarkVSpecProjectLoaderOptions
): MarkVSpecProjectLoadResult {
  return loadProject(projectSource, options, true);
}

// The reader traverses declarations itself, with the originating YAML lines.
// Do not also attach the legacy dependency errors to line 1 of the index.
export function loadReaderProject(project: MarkVSpecProjectParseResult, options: MarkVSpecProjectLoaderOptions) {
  return loadProject(project, options, false);
}

function loadProject(
  projectSource: string | MarkVSpecProjectParseResult, options: MarkVSpecProjectLoaderOptions, validatePartials: boolean
): MarkVSpecProjectLoadResult {
  const project = typeof projectSource === "string" ? parseMarkVSpecProject(projectSource) : projectSource;
  const diagnostics: MarkVSpecDiagnostic[] = [...project.diagnostics];
  const documentGraph = createProjectDocumentGraph(options.projectPath);
  const templateDefinitions = new Map<string, MarkVSpecParseResult>();
  const loadedTemplates = loadProjectEntries(project.templates, "template", options, diagnostics, documentGraph, templateDefinitions, validatePartials);
  const loadedScreens: MarkVSpecLoadedProjectScreen[] = [];
  const templateById = new Map(loadedTemplates.map((template) => [template.index.id, template]));

  for (const indexedScreen of project.screens) {
    const resolvedPath = indexedScreen.path ? resolveProjectPath(options.projectPath, indexedScreen.path) : undefined;
    const loaded: MarkVSpecLoadedProjectScreen = {
      index: indexedScreen,
      resolvedPath
    };
    loadedScreens.push(loaded);

    if (!resolvedPath) {
      // The parser has already emitted this diagnostic for the whole project.
      loaded.loadDiagnostic = missingProjectPathDiagnostic(indexedScreen, "screen");
      continue;
    }
    addProjectDocumentNode(documentGraph, {
      path: resolvedPath,
      kind: "screen",
      documentId: indexedScreen.id
    });
    if (options.projectPath) {
      addProjectDocumentEdge(documentGraph, {
        fromPath: normalizePath(options.projectPath),
        toPath: resolvedPath,
        kind: "project-screen",
        documentId: indexedScreen.id
      });
    }

    if (!isProjectReferenceAllowed(resolvedPath, options.workspaceRoot, options.realpath)) {
      loaded.loadDiagnostic = {
        severity: "error",
        message: `Project screen ${indexedScreen.id ?? "entry"} is outside the workspace: ${indexedScreen.path}.`,
        line: firstScreenPropertyLine(indexedScreen, "path")
      };
      diagnostics.push(loaded.loadDiagnostic);
      continue;
    }

    const screenSource = options.readFile(resolvedPath);
    if (screenSource === undefined) {
      loaded.loadDiagnostic = {
        severity: "error",
        message: `Project screen ${indexedScreen.id ?? "entry"} file not found: ${indexedScreen.path}.`,
        line: firstScreenPropertyLine(indexedScreen, "path")
      };
      diagnostics.push(loaded.loadDiagnostic);
      continue;
    }

    const result = parseMarkVSpec(screenSource, { deferSharedViews: Boolean(indexedScreen.template) });
    markScenarioDocumentPath(result, resolvedPath);
    loaded.sourceResult = result;
    loaded.result = result;
    diagnostics.push(...result.diagnostics.map(d => ({ ...d, sourcePath: resolvedPath })));
    const partials = new Map<string, MarkVSpecParseResult>();
    if (validatePartials) validateAndAddPartialReferences(documentGraph, result, resolvedPath, options, diagnostics, partials);

    if (indexedScreen.id && result.screen.id && indexedScreen.id !== result.screen.id) {
      reportError(
        diagnostics,
        `Project screen ${indexedScreen.id} points to file with screen ID ${result.screen.id}.`,
        firstScreenPropertyLine(indexedScreen, "id")
      );
    }

    const templateId = result.screen.template ?? indexedScreen.template;
    const templateSrc = result.screen.templateSrc;
    if (templateId || templateSrc) {
      const templateResult = templateSrc
        ? loadTemplateResultFromPath(templateSrc, resolvedPath, options, diagnostics, templateDefinitions, templateId)
        : templateId
          ? loadTemplateResultFromId(templateId, templateById)
          : undefined;
      const templatePath = templateSrc
        ? resolveProjectPath(resolvedPath, templateSrc)
        : templateId
          ? templateById.get(templateId)?.resolvedPath
          : undefined;
      if (templatePath) {
        addProjectDocumentNode(documentGraph, {
          path: templatePath,
          kind: "template",
          documentId: templateId
        });
        addProjectDocumentEdge(documentGraph, {
          fromPath: resolvedPath,
          toPath: templatePath,
          kind: "screen-template",
          documentId: templateId
        });
      }
      if (validatePartials && templatePath && templateResult) {
        validateAndAddPartialReferences(documentGraph, templateResult, templatePath, options, diagnostics, partials);
      }
      if (!templateResult) {
        if (templateId && !templateSrc) {
          reportError(
            diagnostics,
            `Project screen ${indexedScreen.id ?? result.screen.id ?? "entry"} references missing template ${templateId}.`,
            result.screen.frontMatter["template"] ? 1 : firstScreenPropertyLine(indexedScreen, "template")
          );
        }
      } else {
        const composed = composeMarkVSpecTemplate(templateResult, result, templatePath, resolvedPath);
        const inheritedDiagnostics = new Set([...templateResult.diagnostics, ...result.diagnostics]);
        loaded.result = composed;
        diagnostics.push(...composed.diagnostics.filter((diagnostic) => !inheritedDiagnostics.has(diagnostic)));
      }
    }
    if (validatePartials) {
      const screenDiagnostics = scenarioCompositionDiagnostics(loaded.result, partials);
      appendScenarioDiagnostics(loaded.result.diagnostics, screenDiagnostics, resolvedPath);
      appendScenarioDiagnostics(diagnostics, screenDiagnostics, resolvedPath);
    }
  }

  validateProjectNavigations(loadedScreens, diagnostics);
  const documents = loadedScreens.flatMap(s => s.sourceResult ? [s.sourceResult] : []);
  for (const screen of loadedScreens) {
    if (screen.sourceResult) diagnostics.push(...transferDiagnostics(screen.sourceResult, documents)
      .map(d => ({ ...d, sourcePath: screen.resolvedPath })));
  }

  return {
    project,
    templates: loadedTemplates,
    screens: loadedScreens,
    diagnostics,
    documentGraph
  };
}

export function affectedProjectScreenPathsForDocumentChange(
  graph: MarkVSpecProjectDocumentGraph,
  changedPath: string
): string[] {
  const normalizedChangedPath = normalizePath(changedPath);
  const nodeByPath = new Map(graph.nodes.map((node) => [node.path, node]));
  const screenPaths = new Set(graph.nodes.filter((node) => node.kind === "screen").map((node) => node.path));
  if (graph.projectPath && normalizedChangedPath === graph.projectPath) {
    return [...screenPaths].sort();
  }

  const affected = new Set<string>();
  const queue = [normalizedChangedPath];
  const visited = new Set<string>();
  while (queue.length > 0) {
    const currentPath = queue.shift()!;
    if (visited.has(currentPath)) {
      continue;
    }
    visited.add(currentPath);

    if (screenPaths.has(currentPath)) {
      affected.add(currentPath);
    }
    if (graph.projectPath && currentPath === graph.projectPath) {
      for (const screenPath of screenPaths) {
        affected.add(screenPath);
      }
    }

    for (const edge of graph.edges) {
      if (edge.toPath === currentPath) {
        queue.push(edge.fromPath);
      }
    }
  }

  if (!nodeByPath.has(normalizedChangedPath) && screenPaths.has(normalizedChangedPath)) {
    affected.add(normalizedChangedPath);
  }
  return [...affected].sort();
}

function createProjectDocumentGraph(projectPath: string | undefined): MarkVSpecProjectDocumentGraph {
  const normalizedProjectPath = projectPath ? normalizePath(projectPath) : undefined;
  const graph: MarkVSpecProjectDocumentGraph = {
    projectPath: normalizedProjectPath,
    nodes: [],
    edges: []
  };
  if (normalizedProjectPath) {
    addProjectDocumentNode(graph, {
      path: normalizedProjectPath,
      kind: "project"
    });
  }
  return graph;
}

function addProjectDocumentNode(graph: MarkVSpecProjectDocumentGraph, node: MarkVSpecProjectDocumentGraphNode): void {
  const normalizedNode = { ...node, path: normalizePath(node.path) };
  const existing = graph.nodes.find((candidate) => candidate.path === normalizedNode.path);
  if (existing) {
    existing.kind = existing.kind === "project" ? existing.kind : normalizedNode.kind;
    existing.documentId = existing.documentId ?? normalizedNode.documentId;
    return;
  }
  graph.nodes.push(normalizedNode);
}

function addProjectDocumentEdge(graph: MarkVSpecProjectDocumentGraph, edge: MarkVSpecProjectDocumentGraphEdge): void {
  if (!edge.fromPath || !edge.toPath) {
    return;
  }
  const normalizedEdge = {
    ...edge,
    fromPath: normalizePath(edge.fromPath),
    toPath: normalizePath(edge.toPath)
  };
  if (normalizedEdge.fromPath === normalizedEdge.toPath) {
    return;
  }
  if (graph.edges.some((candidate) =>
    candidate.fromPath === normalizedEdge.fromPath &&
    candidate.toPath === normalizedEdge.toPath &&
    candidate.kind === normalizedEdge.kind
  )) {
    return;
  }
  graph.edges.push(normalizedEdge);
}

function addPartialReferenceEdges(
  graph: MarkVSpecProjectDocumentGraph,
  result: MarkVSpecParseResult,
  sourcePath: string
): void {
  for (const partialId of partialIdsReferencedBy(result)) {
    const referencePath = result.screen.references.partials[partialId];
    if (!referencePath) {
      continue;
    }
    const resolvedPath = resolveProjectPath(sourcePath, referencePath);
    addProjectDocumentNode(graph, {
      path: resolvedPath,
      kind: "partial",
      documentId: partialId
    });
    addProjectDocumentEdge(graph, {
      fromPath: sourcePath,
      toPath: resolvedPath,
      kind: "document-partial",
      documentId: partialId
    });
  }
}

// A template can appear in the index and in many screen-local src declarations.
// Share only the parsed definition. Each reference and composition is validated separately.
function parseTemplateDefinition(
  path: string,
  source: string,
  definitions: Map<string, MarkVSpecParseResult>,
  diagnostics: MarkVSpecDiagnostic[]
): MarkVSpecParseResult {
  const cached = definitions.get(path);
  if (cached) return cached;

  const template = parseMarkVSpec(source);
  markScenarioDocumentPath(template, path);
  template.diagnostics = template.diagnostics.map((d) => ({ ...d, sourcePath: path }));
  definitions.set(path, template);
  diagnostics.push(...template.diagnostics);
  return template;
}

function loadTemplateResultFromPath(
  templatePath: string,
  screenPath: string,
  options: MarkVSpecProjectLoaderOptions,
  diagnostics: MarkVSpecDiagnostic[],
  templateDefinitions: Map<string, MarkVSpecParseResult>,
  expectedTemplateId?: string
): MarkVSpecParseResult | undefined {
  const resolvedTemplatePath = resolveProjectPath(screenPath, templatePath);
  if (!isProjectReferenceAllowed(resolvedTemplatePath, options.workspaceRoot, options.realpath)) {
    reportError(diagnostics, `Template file is outside the workspace: ${templatePath}.`, 1);
    return undefined;
  }

  const templateSource = options.readFile(resolvedTemplatePath);
  if (templateSource === undefined) {
    reportError(diagnostics, `Template file not found: ${templatePath}.`, 1);
    return undefined;
  }

  const template = parseTemplateDefinition(resolvedTemplatePath, templateSource, templateDefinitions, diagnostics);
  if (expectedTemplateId && template.screen.id !== expectedTemplateId) {
    reportError(
      diagnostics,
      `Template reference ${expectedTemplateId} points to file with template ID ${template.screen.id ?? "missing"}.`,
      1
    );
    return undefined;
  }
  if (template.screen.type !== "template") {
    reportError(diagnostics, `Template path ${templatePath} points to a non-template document.`, 1);
    return undefined;
  }

  return template;
}

function loadTemplateResultFromId(
  templateId: string,
  templateById: Map<string | undefined, MarkVSpecLoadedProjectScreen>
): MarkVSpecParseResult | undefined {
  const result = templateById.get(templateId)?.result;
  return result?.screen.type === "template" && result.screen.id === templateId ? result : undefined;
}

function validateAndAddPartialReferences(
  graph: MarkVSpecProjectDocumentGraph,
  result: MarkVSpecParseResult,
  sourcePath: string,
  options: MarkVSpecProjectLoaderOptions,
  diagnostics: MarkVSpecDiagnostic[],
  previewDefinitions: Map<string, MarkVSpecParseResult>,
  stack: string[] = []
): void {
  addPartialReferenceEdges(graph, result, sourcePath);
  const partials = new Map<string, MarkVSpecParseResult>();
  for (const partialId of partialIdsReferencedBy(result)) {
    const referencePath = result.screen.references.partials[partialId];
    if (!referencePath) continue;

    const resolvedPath = resolveProjectPath(sourcePath, referencePath);
    const report = (message: string) => appendScenarioDiagnostics(diagnostics, [{
      severity: "error", message, line: 1, sourcePath
    }]);
    if (!isProjectReferenceAllowed(resolvedPath, options.workspaceRoot, options.realpath)) {
      report(`Partial reference ${partialId} is outside the workspace: ${referencePath}.`);
      continue;
    }

    const source = options.readFile(resolvedPath);
    if (source === undefined) {
      report(`Partial reference ${partialId} file not found: ${referencePath}.`);
      continue;
    }

    const partial = parseMarkVSpec(source);
    markScenarioDocumentPath(partial, resolvedPath);
    appendScenarioDiagnostics(diagnostics, partial.diagnostics.map(d => ({ ...d, sourcePath: resolvedPath })));
    if (partial.screen.id !== partialId) {
      report(`Partial reference ${partialId} points to file with partial ID ${partial.screen.id ?? "missing"}.`);
      continue;
    }

    if (partial.screen.type !== "partial") {
      report(`Partial reference ${partialId} points to a non-partial document.`);
      continue;
    }

    partials.set(partialId, partial);
    if (!previewDefinitions.has(partialId)) previewDefinitions.set(partialId, partial);
    if (stack.includes(partialId)) {
      report(`Circular partial reference detected: ${[...stack, partialId].join(" -> ")}.`);
      continue;
    }
    if (stack.length >= PARTIAL_REFERENCE_MAX_DEPTH) {
      report(`Partial nesting exceeds maximum depth ${PARTIAL_REFERENCE_MAX_DEPTH} at ${partialId}.`);
      continue;
    }
    validateAndAddPartialReferences(graph, partial, resolvedPath, options, diagnostics, previewDefinitions, [...stack, partialId]);
  }

  const context = result.screen.type === "partial" ? result.screen.id : undefined;
  appendScenarioDiagnostics(diagnostics, partialStateDiagnostics(result, partials, context).map(d => ({ ...d, sourcePath })));
  if (result.screen.type === "partial") {
    // The selected scenario may itself select a nested partial. Prefer this
    // document's direct references when the project has reused a partial ID.
    const reachablePreviews = new Map([...previewDefinitions, ...partials]);
    appendScenarioDiagnostics(diagnostics, scenarioCompositionDiagnostics(result, reachablePreviews), sourcePath);
  }
}

function partialIdsReferencedBy(result: MarkVSpecParseResult): Set<string> {
  const ids = new Set<string>();
  for (const group of allLayoutGroups(result)) {
    collectPartialId(ids, group.partial?.id);
  }
  for (const action of result.actions) {
    for (const step of action.processSteps) {
      collectPartialId(ids, processStepDetail(step, "partial"));
      collectPartialId(ids, step.content);
      for (const outcome of step.outcomes) {
        collectPartialId(ids, outcome.content);
      }
    }
    for (const outcome of action.outcomes) {
      collectPartialId(ids, outcome.content);
    }
  }
  return ids;
}

function allLayoutGroups(result: MarkVSpecParseResult): MarkVSpecLayoutGroup[] {
  return [
    ...result.layoutGroups,
    ...result.slotContents.flatMap((slot) => slot.layoutGroups)
  ];
}

function collectPartialId(ids: Set<string>, value: string | undefined): void {
  if (value && /^PRT-[\p{L}\p{N}-]+$/u.test(value)) {
    ids.add(value);
  }
}

function processStepDetail(step: MarkVSpecProcessStep, key: string): string | undefined {
  return processStepDetailFromReadModel(step, key)?.value;
}

function loadProjectEntries(
  entries: MarkVSpecProjectScreen[],
  kind: "screen" | "template",
  options: MarkVSpecProjectLoaderOptions,
  diagnostics: MarkVSpecDiagnostic[],
  documentGraph: MarkVSpecProjectDocumentGraph,
  templateDefinitions: Map<string, MarkVSpecParseResult>,
  validatePartials: boolean
): MarkVSpecLoadedProjectScreen[] {
  const loadedEntries: MarkVSpecLoadedProjectScreen[] = [];
  for (const entry of entries) {
    const resolvedPath = entry.path ? resolveProjectPath(options.projectPath, entry.path) : undefined;
    const loaded: MarkVSpecLoadedProjectScreen = {
      index: entry,
      resolvedPath
    };
    loadedEntries.push(loaded);

    if (!resolvedPath) {
      continue;
    }
    addProjectDocumentNode(documentGraph, {
      path: resolvedPath,
      kind,
      documentId: entry.id
    });
    if (options.projectPath) {
      addProjectDocumentEdge(documentGraph, {
        fromPath: normalizePath(options.projectPath),
        toPath: resolvedPath,
        kind: kind === "template" ? "project-template" : "project-screen",
        documentId: entry.id
      });
    }

    if (!isProjectReferenceAllowed(resolvedPath, options.workspaceRoot, options.realpath)) {
      reportError(
        diagnostics,
        `Project ${kind} ${entry.id ?? "entry"} is outside the workspace: ${entry.path}.`,
        firstScreenPropertyLine(entry, "path")
      );
      continue;
    }

    const source = options.readFile(resolvedPath);
    if (source === undefined) {
      reportError(
        diagnostics,
        `Project ${kind} ${entry.id ?? "entry"} file not found: ${entry.path}.`,
        firstScreenPropertyLine(entry, "path")
      );
      continue;
    }

    const result = kind === "template"
      ? parseTemplateDefinition(resolvedPath, source, templateDefinitions, diagnostics)
      : parseMarkVSpec(source);
    loaded.result = result;
    if (kind !== "template") diagnostics.push(...result.diagnostics.map(d => ({ ...d, sourcePath: resolvedPath })));
    if (validatePartials) {
      const partials = new Map<string, MarkVSpecParseResult>();
      validateAndAddPartialReferences(documentGraph, result, resolvedPath, options, diagnostics, partials);
      const scenarioDiagnostics = scenarioCompositionDiagnostics(result, partials);
      appendScenarioDiagnostics(result.diagnostics, scenarioDiagnostics, resolvedPath);
      appendScenarioDiagnostics(diagnostics, scenarioDiagnostics, resolvedPath);
    } else addPartialReferenceEdges(documentGraph, result, resolvedPath);

    if (entry.id && result.screen.id && entry.id !== result.screen.id) {
      reportError(
        diagnostics,
        `Project ${kind} ${entry.id} points to file with ${result.screen.type ?? "screen"} ID ${result.screen.id}.`,
        firstScreenPropertyLine(entry, "id")
      );
    }

    if (kind === "template" && result.screen.type !== "template") {
      reportError(
        diagnostics,
        `Project template ${entry.id ?? "entry"} points to a non-template document.`,
        firstScreenPropertyLine(entry, "id")
      );
    }
  }

  return loadedEntries;
}

export function composeMarkVSpecTemplate(
  template: MarkVSpecParseResult, screen: MarkVSpecParseResult, templateSourcePath?: string, screenSourcePath?: string
): MarkVSpecParseResult {
  const diagnostics = [...template.diagnostics, ...screen.diagnostics].filter(diagnostic =>
    !isRowFromPlacementDiagnostic(diagnostic) && !isSendingPlacementDiagnostic(diagnostic)
      && diagnostic.code !== "display.matchByPlacement"
  );
  const independentPreview = usesIndependentTemplatePreview(screen, template);
  addCrossDocumentDuplicateDiagnostics(template.elements, screen.elements, "element", diagnostics);
  addCrossDocumentDuplicateDiagnostics(template.formGroups, screen.formGroups, "form group", diagnostics);
  if (!independentPreview) {
    addCrossDocumentDuplicateDiagnostics(template.actions, screen.actions, "action", diagnostics);
  }
  addCrossDocumentDuplicateDiagnostics(template.validations, screen.validations, "validation", diagnostics);
  addCrossDocumentDuplicateDiagnostics(template.rules, screen.rules, "rule", diagnostics);
  addCrossDocumentDuplicateDiagnostics(template.errorCodes, screen.errorCodes, "error code", diagnostics);
  validateTemplateSlotContract(template, screen, diagnostics, templateSourcePath);
  const states = screen.states.length > 0 ? screen.states : template.states;

  const composed: MarkVSpecParseResult = {
    screen: {
      ...screen.screen,
      frontMatter: {
        ...screen.screen.frontMatter,
        template: screen.screen.template ?? template.screen.id ?? ""
      }
    },
    states,
    layoutGroups: cloneLayoutGroups(template.layoutGroups, { documentRole: "template", stripMarkers: true }),
    slotDefinitions: cloneSlotDefinitions(template.slotDefinitions),
    slotContents: cloneSlotContents(screen.slotContents),
    elements: [...cloneTemplateElements(template.elements), ...screen.elements],
    formGroups: [...cloneTemplateFormGroups(template.formGroups), ...screen.formGroups],
    events: [...template.events, ...screen.events],
    actions: [...cloneTemplateActions(template.actions), ...screen.actions],
    validations: [...template.validations.map((validation) => ({ ...validation, documentRole: "template" as const })), ...screen.validations],
    rules: [...template.rules.map((rule) => ({ ...rule, documentRole: "template" as const })), ...screen.rules],
    errorCodes: [...template.errorCodes, ...screen.errorCodes],
    historyFields: [...template.historyFields, ...screen.historyFields],
    historyEntries: [...template.historyEntries, ...screen.historyEntries],
    transfers: screen.transfers,
    entryPoints: screen.entryPoints,
    initialLinks: screen.initialLinks,
    screenData: [...template.screenData ?? [], ...screen.screenData ?? []],
    ruleReferences: [...template.ruleReferences ?? [], ...screen.ruleReferences ?? []],
    dataReferences: [...template.dataReferences ?? [], ...screen.dataReferences ?? []],
    viewContexts: [...template.viewContexts, ...screen.viewContexts],
    viewContextSamples: independentPreview ? screen.viewContextSamples : [...template.viewContextSamples, ...screen.viewContextSamples],
    previewScenarios: independentPreview ? screen.previewScenarios : [...template.previewScenarios, ...screen.previewScenarios],
    sectionProse: composeSectionProse(template, screen),
    notes: [...template.notes, ...screen.notes],
    diagnostics
  };
  for (const [definition, path] of [[template, templateSourcePath], [screen, screenSourcePath]] as const) {
    diagnostics.push(
      ...sendingDiagnostics(definition, composed, path).filter(isSendingPlacementDiagnostic),
      ...displayMatchPlacementDiagnostics(definition, composed, path)
    );
  }
  registerScenarioTemplate(composed, screen, template, screenSourcePath, templateSourcePath);
  appendScenarioDiagnostics(diagnostics, sharedViewContractDiagnostics(screen, template), screenSourcePath);
  appendScenarioDiagnostics(diagnostics, scenarioCompositionDiagnostics(composed), screenSourcePath);
  appendScenarioDiagnostics(diagnostics, rowFromPlacementDiagnostics(composed, { screenSourcePath, templateSourcePath }));
  return composed;
}

function validateTemplateSlotContract(
  template: MarkVSpecParseResult,
  screen: MarkVSpecParseResult,
  diagnostics: MarkVSpecDiagnostic[],
  templateSourcePath?: string
): void {
  const templateId = template.screen.id ?? "template";
  const screenId = screen.screen.id ?? "screen";
  const slotDefinitionsByName = new Map(template.slotDefinitions.map((slot) => [slot.name, slot]));
  const templateViewports = new Set(template.layoutGroups.map((layout) => layout.viewport).filter((viewport) => viewport));
  const templateElementIds = new Set(template.elements.map((element) => element.id));
  const templateLayoutIds = new Set(template.layoutGroups.map((layout) => layout.id));
  const screenElementIds = new Set(screen.elements.map((element) => element.id));
  const screenLayoutIds = new Set([
    ...screen.layoutGroups.map((layout) => layout.id),
    ...screen.slotContents.flatMap((slot) => slot.layoutGroups.map((layout) => layout.id))
  ]);
  const screenSlotsByName = new Map<string, MarkVSpecParseResult["slotContents"]>();
  const renderedSlotViewportsByName = new Map<string, Set<string>>();

  for (const slotContent of screen.slotContents) {
    const slotContents = screenSlotsByName.get(slotContent.name) ?? [];
    slotContents.push(slotContent);
    screenSlotsByName.set(slotContent.name, slotContents);
    if (!slotDefinitionsByName.has(slotContent.name)) {
      reportError(
        diagnostics,
        `Screen ${screenId} defines slot ${slotContent.name}${slotContent.viewport ? ` for viewport ${slotContent.viewport}` : ""}, but template ${templateId} does not declare it in ## Slots. Add ### ${slotContent.name} under the template ## Slots, or rename/remove the screen slot section.`,
        slotContent.location.line
      );
    }
    if (slotContent.viewport && templateViewports.size > 0 && !templateViewports.has(slotContent.viewport)) {
      reportError(
        diagnostics,
        `Screen ${screenId} defines slot ${slotContent.name} for viewport ${slotContent.viewport}, but template ${templateId} has no Layout:${slotContent.viewport}. Add ## Layout:${slotContent.viewport} to the template, or rename/remove the screen slot viewport.`,
        slotContent.location.line
      );
    }
  }

  // All subsequent diagnostics refer to slot uses or defaults in the template.
  const firstTemplateDiagnostic = diagnostics.length;
  for (const layout of template.layoutGroups) {
    for (const item of layout.items) {
      if (item.type !== "slot") {
        continue;
      }
      const viewports = renderedSlotViewportsByName.get(item.name) ?? new Set<string>();
      viewports.add(layout.viewport || "");
      renderedSlotViewportsByName.set(item.name, viewports);
      if (slotDefinitionsByName.has(item.name)) {
        continue;
      }
      reportError(
        diagnostics,
        `Template ${templateId} layout ${layout.id} renders slot ${item.name}, but ## Slots does not declare it for screen ${screenId}. Add a slot contract or remove the slot item.`,
        item.location.line
      );
    }
  }

  for (const slotDefinition of template.slotDefinitions) {
    const defaultId = typeof slotDefinition.properties["default"] === "string"
      ? slotDefinition.properties["default"].trim()
      : "";
    const defaultValid = defaultId ? validateTemplateSlotDefault(templateId, screenId, slotDefinition, defaultId, templateElementIds, templateLayoutIds, screenElementIds, screenLayoutIds, diagnostics) : false;
    if (!isRequiredSlot(slotDefinition) || defaultValid) {
      continue;
    }
    const renderedViewports = [...(renderedSlotViewportsByName.get(slotDefinition.name) ?? new Set<string>())];
    const contents = screenSlotsByName.get(slotDefinition.name) ?? [];
    // A slot without a placement accepts content for any viewport.
    for (const viewport of renderedViewports.length ? renderedViewports : [undefined]) {
      if (viewport === undefined ? contents.length : hasScreenSlotContentForViewport(contents, viewport)) continue;
      reportError(
        diagnostics,
        `Required slot ${slotDefinition.name}${viewport ? ` for viewport ${viewport}` : ""} in template ${templateId} has no content in screen ${screenId} and no valid default. Add ## Slot: ${slotDefinition.name}${viewport ? `: ${viewport}` : ""} to the screen or default: <E-*|L-*> to the template slot contract.`,
        slotDefinition.location.line
      );
    }
  }
  if (templateSourcePath) {
    for (const diagnostic of diagnostics.slice(firstTemplateDiagnostic)) diagnostic.sourcePath = templateSourcePath;
  }
}

function validateTemplateSlotDefault(
  templateId: string,
  screenId: string,
  slotDefinition: MarkVSpecParseResult["slotDefinitions"][number],
  defaultId: string,
  templateElementIds: Set<string>,
  templateLayoutIds: Set<string>,
  screenElementIds: Set<string>,
  screenLayoutIds: Set<string>,
  diagnostics: MarkVSpecDiagnostic[]
): boolean {
  const line = firstPropertyLine(slotDefinition, "default") ?? slotDefinition.location.line;
  if (!slotDefaultIdRegex.test(defaultId)) {
    diagnostics.push({
      severity: "error",
      message: `Slot ${slotDefinition.name} in template ${templateId} uses invalid default ${defaultId} for screen ${screenId}. Defaults must reference an E-* element or L-* layout in the template document.`,
      line
    });
    return false;
  }

  if (screenElementIds.has(defaultId) || screenLayoutIds.has(defaultId)) {
    diagnostics.push({
      severity: "error",
      message: `Slot ${slotDefinition.name} in template ${templateId} uses default ${defaultId}, but that ID belongs to screen ${screenId}. Defaults must reference template-owned E-* or L-* content.`,
      line
    });
    return false;
  }

  if (!templateElementIds.has(defaultId) && !templateLayoutIds.has(defaultId)) {
    diagnostics.push({
      severity: "error",
      message: `Slot ${slotDefinition.name} in template ${templateId} references missing default ${defaultId} for screen ${screenId}. Define that E-* element or L-* layout in the template, or remove the default.`,
      line
    });
    return false;
  }

  return true;
}

function isRequiredSlot(slotDefinition: MarkVSpecParseResult["slotDefinitions"][number]): boolean {
  const value = slotDefinition.properties["required"];
  return value === true || (typeof value === "string" && value.toLowerCase() === "true");
}

function hasScreenSlotContentForViewport(
  slotContents: MarkVSpecParseResult["slotContents"],
  viewport: string
): boolean {
  return slotContents.some((slotContent) => !slotContent.viewport || slotContent.viewport === viewport);
}

function composeSectionProse(template: MarkVSpecParseResult, screen: MarkVSpecParseResult): MarkVSpecParseResult["sectionProse"] {
  const templateSectionProse = screen.states.length > 0
    ? template.sectionProse.filter((sectionProse) => !sectionProse.renderKeys.includes("states:list"))
    : template.sectionProse;
  return [...templateSectionProse, ...screen.sectionProse];
}

function addCrossDocumentDuplicateDiagnostics<T extends { id: string; location: { line: number } }>(
  templateItems: T[],
  screenItems: T[],
  kind: string,
  diagnostics: MarkVSpecDiagnostic[]
): void {
  const templateIds = new Set(templateItems.map((item) => item.id));
  for (const item of screenItems) {
    if (!templateIds.has(item.id)) {
      continue;
    }

    reportError(diagnostics, `Screen ${kind} ID ${item.id} duplicates a template ${kind} ID.`, item.location.line);
  }
}

function cloneLayoutGroups(
  groups: MarkVSpecLayoutGroup[],
  options: { documentRole?: "template"; stripMarkers?: boolean } = {}
): MarkVSpecLayoutGroup[] {
  return groups.map((group) => ({
    ...group,
    ...(options.documentRole ? { documentRole: options.documentRole } : {}),
    partial: group.partial
      ? {
          ...group.partial,
          states: { ...group.partial.states },
          propertyLocations: clonePropertyLocations(group.partial.propertyLocations)
        }
      : undefined,
    ...(group.repeat ? {
      repeat: { ...group.repeat, propertyLocations: clonePropertyLocations(group.repeat.propertyLocations) }
    } : {}),
    items: group.items.map((item) => ({ ...item })),
    properties: cloneProperties(group.properties, options.stripMarkers),
    propertyLocations: clonePropertyLocations(group.propertyLocations, options.stripMarkers),
    overview: group.overview?.slice(),
    notes: group.notes?.slice()
  }));
}

function clonePanelItem(item: MarkVSpecParseResult["elements"][number]["tabs"][number]) {
  return {
    ...item,
    activeWhen: item.activeWhen.slice(),
    openWhen: item.openWhen.slice(),
    propertyLocations: clonePropertyLocations(item.propertyLocations)
  };
}

function cloneOutcome(outcome: MarkVSpecActionOutcome) {
  return {
    ...outcome,
    response: outcome.response ? { ...outcome.response } : undefined,
    display: outcome.display ? cloneDisplayEffect(outcome.display) : undefined,
    sideEffects: outcome.sideEffects.slice(),
    errorCodes: outcome.errorCodes.slice(),
    routeParams: outcome.routeParams.map((param) => ({ ...param })),
    propertyLocations: clonePropertyLocations(outcome.propertyLocations)
  };
}

function cloneTemplateElements(elements: MarkVSpecParseResult["elements"]): MarkVSpecParseResult["elements"] {
  return elements.map((element) => ({
    ...element,
    documentRole: "template",
    properties: cloneProperties(element.properties, true),
    propertyMetadata: Object.fromEntries(Object.entries(element.propertyMetadata).map(([key, metadata]) => [key, {
      ...metadata,
      locations: { ...metadata.locations }
    }])),
    propertyLocations: clonePropertyLocations(element.propertyLocations, true),
    routeParams: element.routeParams.map((param) => ({ ...param })),
    ...(element.choiceOptions ? {
      choiceOptions: { ...element.choiceOptions, propertyLocations: clonePropertyLocations(element.choiceOptions.propertyLocations) }
    } : {}),
    selectOptions: element.selectOptions.map((option) => ({
      ...option,
      metadata: option.metadata ? { ...option.metadata, locations: { ...option.metadata.locations } } : undefined
    })),
    tabs: element.tabs.map(clonePanelItem),
    accordionItems: element.accordionItems.map(clonePanelItem),
    actionMenuItems: element.actionMenuItems.map((item) => ({
      ...item,
      disabledWhen: item.disabledWhen.slice(),
      propertyLocations: clonePropertyLocations(item.propertyLocations)
    })),
    tableColumns: element.tableColumns.map((column) => ({ ...column })),
    tableRows: element.tableRows.map((row) => ({
      ...row,
      cells: row.cells.map((cell) => ({ ...cell }))
    })),
    visibleWhen: element.visibleWhen.slice(),
    hiddenWhen: element.hiddenWhen.slice(),
    disabledWhen: element.disabledWhen.slice(),
    openWhen: element.openWhen.slice(),
    validations: element.validations.slice(),
    inputRules: element.inputRules.map((rule) => ({ ...rule })),
    overview: element.overview?.slice(),
    notes: element.notes?.slice()
  }));
}

function cloneTemplateActions(actions: MarkVSpecParseResult["actions"]): MarkVSpecParseResult["actions"] {
  return actions.map((action) => ({
    ...action,
    documentRole: "template",
    properties: cloneProperties(action.properties, true),
    propertyLocations: clonePropertyLocations(action.propertyLocations, true),
    fromStates: action.fromStates.slice(),
    transitions: action.transitions.map((transition) => ({ ...transition })),
    sideEffects: action.sideEffects.slice(),
    outcomes: action.outcomes.map(cloneOutcome),
    processSteps: action.processSteps.map((step) => ({
      ...step,
      ...(step.validationsForFields ? {
        validationsForFields: step.validationsForFields.map((sequence) => ({
          ...sequence,
          location: { ...sequence.location },
          ...(sequence.firstViolationLocation ? { firstViolationLocation: { ...sequence.firstViolationLocation } } : {}),
          firstViolation: sequence.firstViolation.map(reference => ({ ...reference }))
        }))
      } : {}),
      when: step.when.slice(),
      skipWhen: step.skipWhen.slice(),
      details: step.details.map((detail) => ({ ...detail })),
      display: step.display ? cloneDisplayEffect(step.display) : undefined,
      outcomes: step.outcomes.map(cloneOutcome),
      sideEffects: step.sideEffects.slice(),
      propertyLocations: clonePropertyLocations(step.propertyLocations)
    })),
    routeParams: action.routeParams.map((param) => ({ ...param })),
    responses: action.responses.map((response) => ({ ...response })),
    overview: action.overview?.slice(),
    notes: action.notes?.slice()
  }));
}

function cloneTemplateFormGroups(formGroups: MarkVSpecParseResult["formGroups"]): MarkVSpecParseResult["formGroups"] {
  return formGroups.map((formGroup) => ({
    ...formGroup,
    documentRole: "template",
    fields: formGroup.fields.map((field) => ({ ...field })),
    submit: formGroup.submit ? { ...formGroup.submit } : undefined,
    properties: { ...formGroup.properties },
    propertyLocations: clonePropertyLocations(formGroup.propertyLocations),
    bullets: formGroup.bullets.map((bullet) => ({ ...bullet })),
    overview: formGroup.overview?.slice(),
    notes: formGroup.notes?.slice()
  }));
}

function cloneSlotDefinitions(definitions: MarkVSpecParseResult["slotDefinitions"]): MarkVSpecParseResult["slotDefinitions"] {
  return definitions.map((definition) => ({
    ...definition,
    overview: definition.overview?.slice(),
    notes: definition.notes?.slice(),
    properties: { ...definition.properties },
    propertyLocations: clonePropertyLocations(definition.propertyLocations)
  }));
}

function cloneSlotContents(contents: MarkVSpecParseResult["slotContents"]): MarkVSpecParseResult["slotContents"] {
  return contents.map((content) => ({
    ...content,
    layoutGroups: cloneLayoutGroups(content.layoutGroups)
  }));
}

function cloneProperties<T extends Record<string, unknown>>(properties: T, stripMarkers = false): T {
  return Object.fromEntries(Object.entries(properties).filter(([key]) => !stripMarkers || key !== "marker")) as T;
}

function cloneDisplayEffect<T extends NonNullable<MarkVSpecParseResult["actions"][number]["outcomes"][number]["display"]>>(display: T): T {
  return {
    ...display,
    contentSource: display.contentSource.map((detail) => ({ ...detail })),
    propertyLocations: clonePropertyLocations(display.propertyLocations)
  };
}

function clonePropertyLocations<T extends Record<string, unknown[]>>(locations: T, stripMarkers = false): T {
  return Object.fromEntries(
    Object.entries(locations)
      .filter(([key]) => !stripMarkers || key !== "marker")
      .map(([key, value]) => [key, value.slice()])
  ) as T;
}

export function resolveProjectPath(projectPath: string | undefined, indexedPath: string): string {
  if (isAbsolutePath(indexedPath)) {
    return normalizePath(indexedPath);
  }

  if (!projectPath) {
    return normalizePath(indexedPath);
  }

  const projectDirectory = projectPath.includes("/") || projectPath.includes("\\")
    ? projectPath.replace(/[\\/][^\\/]*$/u, "")
    : "";
  return normalizePath(projectDirectory ? `${projectDirectory}/${indexedPath}` : indexedPath);
}

function validateProjectNavigations(
  screens: MarkVSpecLoadedProjectScreen[],
  diagnostics: MarkVSpecDiagnostic[]
): void {
  const lookup = projectRouteLookup(screens);
  const projectScreenIds = new Set(
    screens
      .map((screen) => screen.index.id)
      .filter((id): id is string => Boolean(id))
  );
  const screenById = new Map(
    screens
      .map((screen) => [screen.index.id ?? screen.result?.screen.id, screen] as const)
      .filter((entry): entry is readonly [string, MarkVSpecLoadedProjectScreen] => Boolean(entry[0]))
  );

  for (const screen of screens) {
    const sourceScreenId = screen.result?.screen.id ?? screen.index.id ?? "unknown screen";
    for (const element of screen.result?.elements ?? []) {
      const href = element.properties["href"];
      if (typeof href !== "string" || !href.startsWith("SCR-")) {
        continue;
      }

      if (!projectScreenIds.has(href)) {
        continue;
      }

      validateRouteParams(
        sourceScreenId,
        `element ${element.id}`,
        href,
        element.routeParams,
        element.routeParams[0]?.location ?? element.location,
        screenById,
        diagnostics
      );
    }

    for (const action of screen.result?.actions ?? []) {
      for (const transition of action.transitions) {
        if (!transition.to.startsWith("SCR-")) {
          const candidates = lookup(transition.to);
          if (candidates.length > 1) {
            reportWarning(
              diagnostics,
              `Project transition from ${sourceScreenId} action ${action.id} has ambiguous route ${transition.to}. Use a screen ID: ${candidates.join(", ")}.`,
              transition.location.line
            );
          }
          continue;
        }

        if (!projectScreenIds.has(transition.to)) {
          reportError(
            diagnostics,
            `Project transition from ${sourceScreenId} action ${action.id} targets missing screen ${transition.to}.`,
            transition.location.line
          );
          continue;
        }

        const outcomeParams = transition.result ? actionOutcomeRouteParamsForTransition(action, transition) : [];
        validateRouteParams(
          sourceScreenId,
          `action ${action.id}`,
          transition.to,
          [...action.routeParams, ...outcomeParams],
          transition.location,
          screenById,
          diagnostics
        );
      }
    }
  }
}

function actionOutcomeRouteParamsForTransition(action: MarkVSpecAction, transition: MarkVSpecTransition): MarkVSpecRouteParam[] {
  const outcomes = [
    ...action.outcomes,
    ...action.processSteps.flatMap((step) => step.outcomes)
  ];
  return outcomes.find((outcome) => isOutcomeForTransition(outcome, transition))?.routeParams ?? [];
}

function isOutcomeForTransition(outcome: MarkVSpecActionOutcome, transition: MarkVSpecTransition): boolean {
  if (outcome.result !== transition.result || outcome.to !== transition.to) {
    return false;
  }

  const stateLines = [
    ...(outcome.propertyLocations.state ?? []),
    ...(outcome.propertyLocations.navigate ?? [])
  ].map((location) => location.line);
  return stateLines.length === 0 || stateLines.includes(transition.location.line);
}

function validateRouteParams(
  sourceScreenId: string,
  sourceLabel: string,
  targetScreenId: string,
  params: MarkVSpecRouteParam[],
  location: SourceLocation,
  screenById: Map<string, MarkVSpecLoadedProjectScreen>,
  diagnostics: MarkVSpecDiagnostic[]
): void {
  const targetRoute = screenById.get(targetScreenId)?.result?.screen.route;
  if (!targetRoute) {
    return;
  }

  const placeholders = extractRoutePlaceholders(targetRoute);
  const paramNames = new Set(params.map((param) => param.name));
  for (const placeholder of placeholders) {
    if (paramNames.has(placeholder)) {
      continue;
    }

    reportError(
      diagnostics,
      `Project navigation from ${sourceScreenId} ${sourceLabel} to ${targetScreenId} is missing route parameter ${placeholder}.`,
      location.line
    );
  }

  for (const param of params) {
    if (placeholders.has(param.name)) {
      continue;
    }

    reportWarning(
      diagnostics,
      `Project navigation from ${sourceScreenId} ${sourceLabel} to ${targetScreenId} defines route parameter ${param.name}, but target route ${targetRoute} has no matching placeholder.`,
      param.location.line
    );
  }
}

function extractRoutePlaceholders(route: string): Set<string> {
  const placeholders = new Set<string>();
  const path = route.split("#", 1)[0] ?? route;
  for (const match of path.matchAll(/:([A-Za-z][A-Za-z0-9_-]*)/gu)) {
    placeholders.add(match[1]);
  }
  return placeholders;
}

function firstScreenPropertyLine(screen: MarkVSpecProjectScreen, key: string): number {
  return screen.propertyLocations[key]?.[0]?.line ?? screen.location.line;
}

function firstPropertyLine(owner: { propertyLocations: Record<string, SourceLocation[]> }, key: string): number | undefined {
  return owner.propertyLocations[key]?.[0]?.line;
}

export function isProjectReferenceAllowed(
  path: string,
  workspaceRoot: string | undefined,
  realpath?: (path: string) => string | undefined
): boolean {
  if (!workspaceRoot) {
    return true;
  }
  const normalizedPath = normalizePath(realpath?.(path) ?? path);
  const normalizedRoot = normalizePath(realpath?.(workspaceRoot) ?? workspaceRoot);
  return normalizedPath === normalizedRoot || normalizedPath.startsWith(`${normalizedRoot}/`);
}

function isAbsolutePath(path: string): boolean {
  return path.startsWith("/") || /^[A-Za-z]:[\\/]/u.test(path);
}

function normalizePath(path: string): string {
  const segments: string[] = [];
  const prefix = path.startsWith("/") ? "/" : "";
  const normalized = path.replace(/\\/gu, "/");

  for (const segment of normalized.split("/")) {
    if (!segment || segment === ".") {
      continue;
    }

    if (segment === ".." && segments.length > 0 && segments[segments.length - 1] !== "..") {
      segments.pop();
      continue;
    }

    segments.push(segment);
  }

  return `${prefix}${segments.join("/")}`;
}
