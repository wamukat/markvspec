import { buildProjectTransitionGraph, projectRouteLookup } from "./project-graph.js";
import { scenarioCaseCandidates } from "./state-screen-scenario-model.js";
import { isNode, LineCounter, parseDocument } from "yaml";
import { parseMarkVSpec, parseReaderDocument } from "./parser.js";
import { parseMarkVSpecProject } from "./project-parser.js";
import { composeMarkVSpecTemplate, loadReaderProject, PARTIAL_REFERENCE_MAX_DEPTH, resolveProjectPath } from "./project-loader.js";
import { markScenarioDocumentPath, scenarioCompositionDiagnostics } from "./scenario-composition.js";
import { partialStateDiagnostics } from "./partial-state-diagnostics.js";
import { allResolvedLayoutGroups } from "./layout-resolution.js";
import { resolveDisplayState } from "./display-state.js";
import { evaluateMarkVSpecDiagnostics } from "./validation-gate.js";
import { readerActions, type ReaderAction, type ReaderActionContext } from "./reader-actions.js";
import { readerSource, type ReaderSourceLine, type ReaderSource } from "./reader-source.js";
import { readerPlacements, type ReaderPlacementView, type ReaderSurface } from "./reader-placements.js";
import { readerDependencies } from "./reader-dependencies.js";
import { readerDiagnostics } from "./reader-validation.js";
import type { MarkVSpecParseResult as Spec, MarkVSpecDiagnostic, MarkVSpecProjectParseResult, SourceLocation } from "./types.js";

/** Names are unique, relative aliases supplied by the loader, never filesystem paths.
 * Only explicit references are resolved. The loader owns realpath and access checks. */
export interface ReaderInput {
  entry: string;
  sources: ReadonlyMap<string, string>;
  project?: boolean;
}

export interface ReaderOrigin {
  file: string;
  occurrence: ReaderSourceLine;
}

export interface ReaderCaseReference {
  scenario: Spec["previewScenarios"][number];
  reference: Spec["previewScenarios"][number]["cases"][number];
  candidates: Spec["actions"][number]["processSteps"][number]["outcomes"];
  status: "resolved" | "missing" | "ambiguous";
}

export interface ReaderDocument {
  file: string;
  source: ReaderSource;
  /** Original uncomposed declarations, including elements used only by effects. */
  definition: Spec;
  composed: Spec;
  template?: string;
  partials: ReadonlyMap<string, string>;
  cases: ReaderCaseReference[];
  actions: ReaderAction[];
  views: ReaderPlacementView[];
  /** Re-evaluate for a specific input/row. Never infer input from an example image. */
  actionsFor(context: ReaderActionContext): ReaderAction[];
}

export interface ReaderUse {
  from: ReaderOrigin;
  to: string;
  kind: "template" | "partial" | "display" | "registration";
  id?: string;
}

export interface ReaderCoverage extends ReaderOrigin {
  /** Supplementary text remains mandatory, even without a normalized property. */
  disposition: "linked" | "supplement" | "blank" | "comment";
  records: readonly object[];
}

export interface ReaderModel {
  entry: string;
  index?: {
    source: ReaderSource;
    project: MarkVSpecProjectParseResult;
    graph: ReturnType<typeof buildProjectTransitionGraph>;
    routeCandidates: ReturnType<typeof projectRouteLookup>;
  };
  documents: ReadonlyMap<string, ReaderDocument>;
  uses: ReaderUse[];
  /** Only the definitions used by this screen and its nested views, keyed for static rendering. */
  partialsFor(file: string): ReadonlyMap<string, Spec>;
  coverage: ReaderCoverage[];
  /** All records located on an occurrence, including nested properties. */
  records(file: string, line: number): readonly object[];
  /** Accepts a definition, a placement's source object, or a property location. */
  origin(record: object): ReaderOrigin | undefined;
}

export type ReaderResult =
  | { ok: true; diagnostics: MarkVSpecDiagnostic[]; model: ReaderModel }
  | { ok: false; diagnostics: MarkVSpecDiagnostic[] };

function validAlias(name: string): boolean {
  return !!name && !/^(?:[a-z]+:|[/\\])/iu.test(name) && !name.split("/").includes("..");
}

/** Keep source identity out of the public parse result and its JSON representation.
 * Composition clones some template records but reuses others. Index both identities. */
function provenance() {
  const origins = new WeakMap<object, ReaderOrigin>();
  const records = new Map<ReaderSourceLine, object[]>();
  function add(file: string, source: ReaderSource, record: object) {
    const visited = new WeakSet<object>();
    function visit(obj: object) {
      if (visited.has(obj) || origins.has(obj)) return;
      visited.add(obj);
      const located = obj as { location?: SourceLocation; line?: number };
      const line = located.location?.line ?? located.line;
      if (typeof line === "number" && source.lines[line - 1]) {
        const occurrence = source.lines[line - 1];
        origins.set(obj, { file, occurrence });
        const refs = records.get(occurrence) ?? [];
        refs.push(obj);
        records.set(occurrence, refs);
      }
      for (const child of Object.values(obj)) if (child && typeof child === "object") visit(child);
    }
    visit(record);
  }
  function origin(record: object) {
    const location = (record as { location?: SourceLocation }).location;
    return origins.get(record) ?? (location && origins.get(location));
  }
  return { add, origin, records };
}

// Preview may order two variants targeting the same state in reverse, because
// variants carry that same state ID. Here only the standard view is that node.
function orderViews(spec: Spec, views: ReaderPlacementView[]): ReaderPlacementView[] {
  const result: ReaderPlacementView[] = [];
  for (const width of new Set(views.map(v => v.view.viewport))) {
    const group = views.filter(v => v.view.viewport === width);
    const variants = new Map(group.filter(v => v.view.scenario).map(v => [v.view.title, v]));
    const before = new Map<string, ReaderPlacementView[]>();
    const after = new Map<string, ReaderPlacementView[]>();
    for (const scenario of spec.previewScenarios) {
      const variant = variants.get(scenario.name);
      if (!variant || !scenario.state) continue;
      const edges = scenario.before ? before : after;
      const key = scenario.before ?? scenario.state;
      const targets = edges.get(key) ?? [];
      targets.push(variant);
      edges.set(key, targets);
    }
    const seen = new Set<ReaderPlacementView>();
    function emit(item: ReaderPlacementView) {
      if (seen.has(item)) return;
      seen.add(item);
      const key = item.view.scenario ? item.view.title : item.view.stateName;
      if (key) for (const child of before.get(key) ?? []) emit(child);
      result.push(item);
      if (key && !item.view.scenario) for (const child of after.get(key) ?? []) emit(child);
    }
    for (const item of group) if (!item.view.scenario) emit(item);
  }
  return result;
}

export function buildReaderModel(input: Omit<ReaderInput, "sources"> & { sources: Pick<ReaderInput["sources"], "get"> }): ReaderResult {
  const diagnostics: MarkVSpecDiagnostic[] = [];
  const documents = new Map<string, ReaderDocument>();
  const uses: ReaderUse[] = [];
  const trace = provenance();
  const active = new Set<string>();
  const checked = new Map<string, Set<string>>();
  const dependencies = new Map<string, ReaderUse[]>();
  const indexedTemplates = new Map<string, ReaderUse>();
  let index: ReaderModel["index"];
  const error = (sourcePath: string, line: number, code: string, message: string) =>
    diagnostics.push({ sourcePath, line, severity: "error", code: "reader." + code, message });
  function collect(file: string, items: MarkVSpecDiagnostic[]) {
    for (const item of items) {
      const sourcePath = item.sourcePath ?? file;
      if (!diagnostics.some(d => d.sourcePath === sourcePath && d.line === item.line && d.message === item.message &&
        d.severity === item.severity && d.code === item.code)) diagnostics.push({ ...item, sourcePath });
    }
  }
  function metadata(file: string, source: ReaderSource) {
    const raw = source.lines.filter(l => l.kind === "frontMatter").slice(1, -1).map(l => l.raw).join("\n");
    const counter = new LineCounter();
    const yaml = parseDocument(raw, { lineCounter: counter });
    for (const issue of yaml.errors) {
      if (issue.code === "DUPLICATE_KEY") {
        error(file, counter.linePos(issue.pos[0]).line + 1, "duplicateKey", "Repeated YAML key would overwrite a definition.");
      }
    }
    return (...path: string[]) => {
      const node = yaml.getIn(path, true);
      if (isNode(node) && node.range) return counter.linePos(node.range[0]).line + 1;
      error(file, 1, "location", "Cannot locate the declaration of " + path.join("."));
      return 1;
    };
  }
  function matches(edge: ReaderUse, child: ReaderDocument) {
    const { screen } = child.definition;
    return screen.type === edge.kind && (!edge.id || screen.id === edge.id);
  }
  function read(file: string, from?: ReaderUse, depth = 0): ReaderDocument | undefined {
    const owner = from?.from.file ?? file;
    const line = from?.from.occurrence.line ?? 1;
    if (active.has(file)) {
      error(owner, line, "dependency", "Circular document reference.");
      return;
    }
    // Templates do not consume a partial level. Check each arrival *before*
    // reusing a definition. A shallower arrival can expose descendants that
    // the first traversal could not read within the nesting limit.
    const templates = active.size - depth;
    if (depth > PARTIAL_REFERENCE_MAX_DEPTH || templates > PARTIAL_REFERENCE_MAX_DEPTH) {
      const kind = depth > PARTIAL_REFERENCE_MAX_DEPTH ? "Partial" : "Template";
      collect(owner, [{ severity: "error", code: "reader.dependency", line,
        message: kind + " nesting exceeds maximum depth " + PARTIAL_REFERENCE_MAX_DEPTH + " at " + (from?.id ?? file) + "." }]);
      return;
    }
    const prior = documents.get(file);
    const budget = depth + "/" + templates;
    const arrivals = checked.get(file) ?? new Set<string>();
    if (prior && arrivals.has(budget)) return prior;
    arrivals.add(budget);
    checked.set(file, arrivals);
    function descend(edge: ReaderUse) {
      const child = read(edge.to, edge, depth + (edge.kind === "partial" ? 1 : 0));
      return child && matches(edge, child) ? child : undefined;
    }
    if (prior) {
      active.add(file);
      for (const edge of dependencies.get(file) ?? []) descend(edge);
      active.delete(file);
      return prior;
    }
    const text = input.sources.get(file);
    if (text === undefined) {
      collect(owner, [{ severity: "error", code: "reader.missing", line, message: "Referenced document was not provided: " + file }]);
      return;
    }
    active.add(file);
    const source = readerSource(text);
    const fieldLine = metadata(file, source);
    const definition = parseReaderDocument(text, { deferSharedViews: indexedTemplates.has(file) });
    markScenarioDocumentPath(definition, file);
    const { screen } = definition;
    trace.add(file, source, definition);
    collect(file, definition.diagnostics);
    if (definition.states.length && !resolveDisplayState(definition)) {
      error(file, definition.states[0].location.line, "displayState", "No displayable state. A pre-initial state cannot own a wireframe.");
    }
    if (definition.actions.some(a => a.processSteps.some(p =>
      new Set(p.outcomes.map(o => o.result)).size !== p.outcomes.length))) {
      // Preserve diagnostics that came from the original, merged projection too.
      collect(file, parseMarkVSpec(text).diagnostics);
    }
    const partials = new Map<string, string>();
    const edges: ReaderUse[] = [];
    dependencies.set(file, edges);
    function follow(use: ReaderUse) {
      edges.push(use);
      if (use.kind === "template") uses.push(use);
      return descend(use);
    }
    function resolve(path: string, id: string | undefined, kind: "template" | "partial", at: number) {
      const target = resolveProjectPath(file, path);
      if (/^(?:[a-z]+:|[/\\])/iu.test(path) || !validAlias(target)) {
        error(file, at, "path", "Reference must be relative and within the supplied source set.");
        return;
      }
      const use = { from: { file, occurrence: source.lines[at - 1] }, to: target, id, kind };
      // Record the declaration independently of this path's budget. A shorter
      // path may resolve it later. Invalid graphs never escape as a model.
      if (kind === "partial" && id) partials.set(id, target);
      return follow(use);
    }
    const indexed = indexedTemplates.get(file);
    let template = screen.templateSrc ? resolve(screen.templateSrc, screen.template, "template",
      fieldLine("template", "src")) : undefined;
    if (!screen.templateSrc && indexed) {
      template = follow(indexed);
    }
    for (const [id, path] of Object.entries(screen.references.partials)) {
      const at = fieldLine("references", "partials", id);
      resolve(path, id, "partial", at);
    }
    function usePartial(id: string, location: SourceLocation, kind: "partial" | "display") {
      const to = partials.get(id);
      if (to) uses.push({ from: { file, occurrence: source.lines[location.line - 1] }, to, kind, id });
      else if (!Object.hasOwn(screen.references.partials, id)) {
        error(file, location.line, "unresolved", "No explicit partial source for " + id + ".");
      }
    }
    for (const layout of allResolvedLayoutGroups(definition)) {
      const ref = layout.partial;
      if (ref?.id) usePartial(ref.id, ref.propertyLocations.id?.[0] ?? ref.location, "partial");
    }
    for (const action of definition.actions) {
      for (const effect of [...action.outcomes, ...action.processSteps.flatMap(p => [p, ...p.outcomes])]) {
        const display = effect.display;
        if (display?.partial) usePartial(display.partial, display.propertyLocations.partial?.[0] ?? display.location, "display");
      }
    }
    const composed = template ? composeMarkVSpecTemplate(template.definition, definition, template.file, file) : definition;
    if (template) {
      collect(file, composed.diagnostics.slice(template.definition.diagnostics.length + definition.diagnostics.length));
      for (const item of [...composed.layoutGroups, ...composed.elements, ...composed.formGroups, ...composed.actions, ...composed.rules]) {
        if (item.documentRole === "template") trace.add(template.file, template.source, item);
      }
      trace.add(template.file, template.source, composed.slotDefinitions);
      trace.add(file, source, composed.slotContents);
    }
    collect(file, readerDiagnostics(definition, source));
    if (template && !diagnostics.some(d => d.severity === "error")) collect(file, readerDiagnostics(composed));
    const cases: ReaderCaseReference[] = [];
    for (const scenario of composed.previewScenarios) {
      const owner = template?.definition.previewScenarios.includes(scenario) ? template.definition : definition;
      for (const reference of scenario.cases) {
        const candidates = scenarioCaseCandidates(owner, reference).map(match => match.outcome);
        const status = candidates.length === 1 ? "resolved" : candidates.length ? "ambiguous" : "missing";
        cases.push({ scenario, reference, candidates, status });
        if (status === "ambiguous") {
          const locations = candidates.map(c => trace.origin(c)).map(o => o && o.file + ":" + o.occurrence.line);
          collect(trace.origin(reference)?.file ?? file, [{
            severity: "warning", line: reference.location.line, code: "reader.ambiguousCase",
            message: `Multiple occurrences of ${reference.raw} (${locations.join(", ")}). No display effect selected.`
          }]);
        }
      }
    }
    const doc: ReaderDocument = {
      file, source, definition, composed, template: template?.file, partials, cases,
      actions: [], views: [], actionsFor: context => readerActions(composed, context)
    };
    active.delete(file);
    documents.set(file, doc);
    return doc;
  }

  const entry = input.entry;
  const text = input.sources.get(entry);
  if (!validAlias(entry) || resolveProjectPath(undefined, entry) !== entry || text === undefined) {
    error("input", 1, "entry", "A canonical source name and its content are required.");
  } else if (input.project ?? /(?:^|[.\/])vspec\.project\.md$/iu.test(entry)) {
    const source = readerSource(text);
    const project = parseMarkVSpecProject(text);
    const indexLine = metadata(entry, source);
    for (const group of ["templates", "screens"] as const) {
      for (const [i, row] of project[group].entries()) {
        if (source.lines[row.location.line - 1]?.kind !== "frontMatter") continue;
        row.location = { line: indexLine(group, String(i)) };
        for (const key of ["path", "id", "template", "title"] as const) {
          if (row[key] !== undefined) row.propertyLocations[key] = [{ line: indexLine(group, String(i), key) }];
        }
      }
    }
    const loaded = loadReaderProject(project, {
      projectPath: entry, readFile: path => validAlias(path) ? input.sources.get(path) : undefined
    });
    index = { source, project, graph: buildProjectTransitionGraph(loaded), routeCandidates: projectRouteLookup(loaded.screens) };
    // Recompose below with definition paths. Project-loader's original slot
    // diagnostics have no path and would otherwise be attributed to the index.
    const inherited = new Set(loaded.screens.flatMap(item => item.result?.diagnostics ?? []));
    collect(entry, loaded.diagnostics.filter(d => !inherited.has(d)));
    trace.add(entry, source, loaded.project);
    for (const item of loaded.screens) {
      // The shared loader verifies template registrations but allows other
      // document types in screens. Handoff promises a screen-only inventory.
      if (item.sourceResult && item.sourceResult.screen.type !== "screen") {
        const at = item.index.propertyLocations.path?.[0] ?? item.index.location;
        error(entry, at.line, "identity",
          `Project screen ${item.index.id ?? "entry"} requires type screen, found ${item.sourceResult.screen.type ?? "unspecified"}.`);
      }
      if (!item.index.template || !item.resolvedPath || item.sourceResult?.screen.templateSrc) continue;
      const match = loaded.templates.find(t => t.index.id === item.index.template);
      if (!match?.resolvedPath || !validAlias(match.resolvedPath)) continue;
      const at = item.index.propertyLocations.template?.[0] ?? item.index.location;
      indexedTemplates.set(item.resolvedPath, {
        from: { file: entry, occurrence: source.lines[at.line - 1] },
        to: match.resolvedPath, kind: "template", id: item.index.template
      });
    }
    for (const item of [...loaded.templates, ...loaded.screens]) {
      if (!item.resolvedPath || !validAlias(item.resolvedPath)) {
        error(entry, item.index.location.line, "path", "Invalid project entry.");
        continue;
      }
      const location = item.index.propertyLocations.path?.[0] ?? item.index.location;
      const from = { file: entry, occurrence: source.lines[location.line - 1] };
      const use: ReaderUse = { from, to: item.resolvedPath, kind: "registration", id: item.index.id };
      uses.push(use);
      read(item.resolvedPath, use);
    }
  } else read(entry);

  // An edge over budget can still point at a definition read through a
  // different alias. Validate all declarations against the completed cache.
  for (const edges of dependencies.values()) {
    for (const edge of edges) {
      const child = documents.get(edge.to);
      if (child && !matches(edge, child)) {
        error(edge.from.file, edge.from.occurrence.line, "identity",
          "Referenced " + edge.kind + " does not match its declaration: " + edge.to);
      }
    }
  }
  // State maps need the complete set of definitions, not the subset seen
  // on the first path to a shared parent.
  for (const doc of documents.values()) {
    const targets = new Map<string, Spec>();
    for (const [id, path] of doc.partials) {
      const target = documents.get(path)?.definition;
      if (target?.screen.type === "partial" && target.screen.id === id) targets.set(id, target);
    }
    collect(doc.file, partialStateDiagnostics(doc.definition, targets));
  }
  const resolved = readerDependencies(entry, documents, dependencies, uses);
  collect(entry, resolved.diagnostics);
  for (const doc of documents.values()) {
    collect(doc.file, scenarioCompositionDiagnostics(doc.composed, resolved.partialsFor(doc.file)));
  }
  if (!evaluateMarkVSpecDiagnostics(diagnostics).passed) return { ok: false, diagnostics };
  for (const doc of documents.values()) {
    doc.actions = doc.actionsFor({});
    const projected = readerPlacements(doc.composed, layout => {
      const file = trace.origin(layout)?.file;
      const id = layout.partial?.id;
      return !!(file && id && documents.get(file)?.partials.has(id));
    }, resolved.partialsFor(doc.file));
    doc.views = orderViews(doc.composed, projected);
    if (doc.views.length !== projected.length) {
      error(doc.file, 1, "order", "Could not place every preview scenario.");
      return { ok: false, diagnostics };
    }
  }
  const coverage: ReaderCoverage[] = [];
  function account(file: string, source: ReaderSource) {
    for (const occurrence of source.lines) {
      const records = trace.records.get(occurrence) ?? [];
      const kind = occurrence.kind;
      const disposition = kind === "comment" || kind === "blank" ? kind : records.length ? "linked" : "supplement";
      coverage.push({ file, occurrence, disposition, records });
    }
  }
  if (index) account(entry, index.source);
  for (const doc of documents.values()) account(doc.file, doc.source);
  return {
    ok: true, diagnostics,
    model: {
      entry, index, documents, uses, partialsFor: resolved.partialsFor, coverage, origin: trace.origin,
      records(file, line) {
        const source = file === entry && index ? index.source : documents.get(file)?.source;
        const occurrence = source?.lines[line - 1];
        return occurrence ? trace.records.get(occurrence) ?? [] : [];
      }
    }
  };
}

/** State selection at a host is local to this placement. Never mutate the partial's default. */
export function readerPartialViews(model: ReaderModel, { view, hosts }: ReaderSurface) {
  return hosts.flatMap(path => {
    const layout = path.at(-1)!.layout;
    const ref = layout.partial;
    if (!ref?.id) return [];
    const file = model.origin(layout)?.file;
    const to = file && model.documents.get(file)?.partials.get(ref.id);
    const child = to && model.documents.get(to);
    if (!child) return [];
    const ownerState = layout.documentRole === "template" ? view.templatePreview?.state ?? view.stateName : view.stateName;
    const mapped = ownerState && ref.states[ownerState];
    const resolved = view.scenarioComposition?.partialsByPlacement.get(ref);
    const selected = resolved?.result === child.definition ? resolved : undefined;
    const scenario = selected?.scenario;
    const state = resolveDisplayState(child.definition, selected?.stateName ?? mapped);
    const matches = child.views.filter(v => (scenario ? v.view.scenarioComposition?.screen.scenario === scenario : !v.view.scenario) && v.view.stateName === state?.name);
    const target = matches.find(v => v.view.viewport === view.viewport) ?? matches[0];
    return [{
      layout, path, ref, file: child.file, mapped, state, target,
      replacedBy: path.at(-1)?.contentsReplacedBy,
      visibleInPreview: path.at(-1)!.rendersPartial,
      disabledInPreview: path.some(p => p.disabledInPreview)
    }];
  });
}
