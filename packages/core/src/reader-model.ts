import { parseReaderDocument } from "./parser.js";
import { composeMarkVSpecTemplate, loadMarkVSpecProject, resolveProjectPath } from "./project-loader.js";
import { partialStateDiagnostics } from "./partial-state-diagnostics.js";
import { allResolvedLayoutGroups, resolveLayoutGroupsForViewport } from "./layout-resolution.js";
import { defaultDisplayState } from "./state-views-read-model.js";
import { evaluateMarkVSpecDiagnostics } from "./validation-gate.js";
import { readerActions, type ReaderAction, type ReaderActionContext } from "./reader-actions.js";
import { readerSource, type ReaderSourceLine, type ReaderSource } from "./reader-source.js";
import { readerPlacements, type ReaderPlacementView } from "./reader-placements.js";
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

export interface ReaderDocument {
  file: string;
  source: ReaderSource;
  /** Original uncomposed declarations, including elements used only by effects. */
  definition: Spec;
  composed: Spec;
  template?: string;
  partials: ReadonlyMap<string, string>;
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

export interface ReaderModel {
  entry: string;
  index?: { source: ReaderSource; project: MarkVSpecProjectParseResult };
  documents: ReadonlyMap<string, ReaderDocument>;
  uses: ReaderUse[];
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

export function buildReaderModel(input: ReaderInput): ReaderResult {
  const diagnostics: MarkVSpecDiagnostic[] = [];
  const documents = new Map<string, ReaderDocument>();
  const uses: ReaderUse[] = [];
  const trace = provenance();
  const active = new Set<string>();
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
  function read(file: string, from?: ReaderUse): ReaderDocument | undefined {
    const owner = from?.from.file ?? file;
    const line = from?.from.occurrence.line ?? 1;
    if (active.has(file) || active.size > 10) {
      error(owner, line, "dependency", active.has(file) ? "Circular document reference." : "Document nesting exceeds 10.");
      return;
    }
    const prior = documents.get(file);
    if (prior) return prior;
    const text = input.sources.get(file);
    if (text === undefined) {
      error(owner, line, "missing", "Referenced document was not provided: " + file);
      return;
    }
    active.add(file);
    const source = readerSource(text);
    const definition = parseReaderDocument(text);
    const { screen } = definition;
    trace.add(file, source, definition);
    collect(file, definition.diagnostics);
    const partials = new Map<string, string>();
    function resolve(path: string, id: string | undefined, kind: "template" | "partial", at: number) {
      const target = resolveProjectPath(file, path);
      if (/^(?:[a-z]+:|[/\\])/iu.test(path) || !validAlias(target)) {
        error(file, at, "path", "Reference must be relative and within the supplied source set.");
        return;
      }
      const use = { from: { file, occurrence: source.lines[at - 1] }, to: target, id, kind };
      if (kind === "template") uses.push(use);
      const child = read(target, use);
      if (child && (child.definition.screen.type !== kind || (id && child.definition.screen.id !== id))) {
        error(file, at, "identity", "Referenced " + kind + " does not match its declaration: " + target);
        return;
      }
      return child;
    }
    const indexed = indexedTemplates.get(file);
    let template = screen.templateSrc ? resolve(screen.templateSrc, screen.template, "template",
      source.lines.find(l => l.kind === "frontMatter" && l.raw.trimStart().startsWith("src:"))?.line ?? 1) : undefined;
    if (!screen.templateSrc && indexed) {
      uses.push(indexed);
      template = read(indexed.to, indexed);
    }
    for (const [id, path] of Object.entries(screen.references.partials)) {
      const at = source.lines.find(l => l.kind === "frontMatter" && l.raw.trimStart().startsWith(id + ":"))?.line ?? 1;
      const child = resolve(path, id, "partial", at);
      if (child) partials.set(id, child.file);
    }
    function usePartial(id: string, location: SourceLocation, kind: "partial" | "display") {
      const to = partials.get(id);
      if (to) uses.push({ from: { file, occurrence: source.lines[location.line - 1] }, to, kind, id });
      else error(file, location.line, "unresolved", "No explicit partial source for " + id + ".");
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
    collect(file, partialStateDiagnostics(definition, new Map([...partials].map(([id, path]) =>
      [id, documents.get(path)!.definition]))));
    const composed = template ? composeMarkVSpecTemplate(template.definition, definition) : definition;
    if (template) {
      collect(file, composed.diagnostics.slice(template.definition.diagnostics.length + definition.diagnostics.length));
      for (const item of [...composed.layoutGroups, ...composed.elements, ...composed.formGroups, ...composed.actions]) {
        if (item.documentRole === "template") trace.add(template.file, template.source, item);
      }
      trace.add(template.file, template.source, composed.slotDefinitions);
      trace.add(file, source, composed.slotContents);
    }
    collect(file, readerDiagnostics(definition, source));
    if (template && !diagnostics.some(d => d.severity === "error")) collect(file, readerDiagnostics(composed));
    const doc: ReaderDocument = {
      file, source, definition, composed, template: template?.file, partials,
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
  } else if (input.project ?? /(?:^|\.)vspec\.project\.md$/iu.test(entry)) {
    const loaded = loadMarkVSpecProject(text, {
      projectPath: entry, readFile: path => validAlias(path) ? input.sources.get(path) : undefined
    });
    collect(entry, loaded.diagnostics);
    index = { source: readerSource(text), project: loaded.project };
    trace.add(entry, index.source, loaded.project);
    for (const item of loaded.screens) {
      if (!item.index.template || !item.resolvedPath || item.sourceResult?.screen.templateSrc) continue;
      const match = loaded.templates.find(t => t.index.id === item.index.template);
      if (!match?.resolvedPath || !validAlias(match.resolvedPath)) continue;
      const at = item.index.propertyLocations.template?.[0] ?? item.index.location;
      indexedTemplates.set(item.resolvedPath, {
        from: { file: entry, occurrence: index.source.lines[at.line - 1] },
        to: match.resolvedPath, kind: "template", id: item.index.template
      });
    }
    for (const item of [...loaded.templates, ...loaded.screens]) {
      if (!item.resolvedPath || !validAlias(item.resolvedPath)) {
        error(entry, item.index.location.line, "path", "Invalid project entry.");
        continue;
      }
      const from = { file: entry, occurrence: index.source.lines[item.index.location.line - 1] };
      const use: ReaderUse = { from, to: item.resolvedPath, kind: "registration", id: item.index.id };
      uses.push(use);
      read(item.resolvedPath, use);
    }
  } else read(entry);

  if (!evaluateMarkVSpecDiagnostics(diagnostics).passed) return { ok: false, diagnostics };
  for (const doc of documents.values()) {
    doc.actions = doc.actionsFor({});
    doc.views = readerPlacements(doc.composed);
  }
  return {
    ok: true, diagnostics,
    model: {
      entry, index, documents, uses, origin: trace.origin,
      records(file, line) {
        const source = file === entry && index ? index.source : documents.get(file)?.source;
        const occurrence = source?.lines[line - 1];
        return occurrence ? trace.records.get(occurrence) ?? [] : [];
      }
    }
  };
}

/** State selection at a host is local to this placement. Never mutate the partial's default. */
export function readerPartialViews(model: ReaderModel, doc: ReaderDocument, { view }: ReaderPlacementView) {
  return resolveLayoutGroupsForViewport(doc.composed, {
    viewport: view.viewport, includeTemplateLayouts: true, includePresentationPanels: true
  }).flatMap(layout => {
    const ref = layout.partial;
    if (!ref?.id || !view.renderedIds.layoutIds.has(layout.id)) return [];
    const file = model.origin(layout)?.file;
    const to = file && model.documents.get(file)?.partials.get(ref.id);
    const child = to && model.documents.get(to);
    if (!child) return [];
    const mapped = view.stateName && ref.states[view.stateName];
    const state = child.definition.states.find(s => s.name === mapped) ?? defaultDisplayState(child.definition)
      ?? child.definition.states.find(s => s.initial) ?? child.definition.states.find(s => !s.preInitial);
    const matches = child.views.filter(v => !v.view.scenario && v.view.stateName === state?.name);
    const target = matches.find(v => v.view.viewport === view.viewport) ?? matches[0];
    return [{ layout, ref, file: child.file, mapped, state, target }];
  });
}
