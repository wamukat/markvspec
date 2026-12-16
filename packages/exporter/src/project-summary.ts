import { globSync, mkdirSync, readFileSync, statSync, writeFileSync } from "node:fs";
import { basename, dirname, join, relative, resolve, sep } from "node:path";
import {
  buildProjectTransitionGraph,
  latestHistoryBasicInfo,
  loadMarkVSpecProject,
  parseMarkVSpec,
  type MarkVSpecDiagnostic,
  type MarkVSpecProjectParseResult
} from "@markvspec/core";
import type { MarkVSpecExportFileResult } from "./index.js";

const excluded = new Set([".git", "node_modules", "build", "dist", "out", "output", "coverage", "_site", "export", "exports"]);

function readFile(path: string): string | undefined {
  try {
    return readFileSync(path, "utf8");
  } catch {
    return undefined;
  }
}

function discover(input: string, outDir: string): { root: string; index: MarkVSpecProjectParseResult } {
  const directory = statSync(input, { throwIfNoEntry: false })?.isDirectory();
  const path = resolve(input);
  const wildcard = path.search(/[*?[{]/u);
  const root = directory ? path : dirname(wildcard < 0 ? path : path.slice(0, wildcard + 1));
  const pattern = directory ? "**/*.vspec.md" : relative(root, path).split(sep).join("/");
  const output = relative(root, resolve(outDir));
  const index: MarkVSpecProjectParseResult = {
    project: { frontMatter: {}, title: basename(root) },
    screens: [], templates: [], diagnostics: [], notes: []
  };
  const files = globSync(pattern, { cwd: root, exclude: (name) => excluded.has(name) });
  for (const file of files.sort()) {
    if (!file.endsWith(".vspec.md") || file.split(sep).some((part) => excluded.has(part))) continue;
    if (output && file.startsWith(output + sep)) continue;
    const path = resolve(root, file);
    if (!statSync(path).isFile()) continue;
    const parsed = parseMarkVSpec(readFileSync(path, "utf8"));
    const kind = parsed.screen.frontMatter["type"];
    if (kind === "partial") continue;
    if (kind !== "screen" && kind !== "template") {
      // The screen parser defaults invalid or absent types to screen. Expose the
      // parse failure without inflating the number of discovered screens.
      index.diagnostics.push(...parsed.diagnostics.map((d) => ({ ...d, message: `${file}: ${d.message}` })));
      continue;
    }
    const entries = kind === "screen" ? index.screens : index.templates;
    entries.push({ id: parsed.screen.id, path, location: { line: 1 }, propertyLocations: {} });
  }
  if (index.screens.length === 0) {
    index.diagnostics.push({ severity: "error", message: "No screen documents matched the input." });
  }
  return { root, index };
}

function table(headers: string[], rows: Array<Array<string | undefined>>): string {
  if (!rows.length) return "None.";
  const row = (values: Array<string | undefined>) => "| " + values.map((value) =>
    (value?.trim() || "-").replace(/\\/gu, "\\\\").replace(/\|/gu, "\\|").replace(/[\r\n]+/gu, " ")
      .replace(/</gu, "&lt;").replace(/>/gu, "&gt;")
  ).join(" | ") + " |";
  return [row(headers), row(headers.map(() => "---")), ...rows.map(row)].join("\n");
}

export function exportMarkVSpecProjectSummary(input: string, outDir: string): MarkVSpecExportFileResult {
  const manual = !/[*?[{]/u.test(input) && (input.endsWith(".vspec.project.md") || basename(input) === "vspec.project.md");
  const { root, index } = manual
    ? { root: dirname(resolve(input)), index: readFileSync(input, "utf8") }
    : discover(input, outDir);
  const project = loadMarkVSpecProject(index, { projectPath: manual ? resolve(input) : undefined, readFile });
  const fileName = (path?: string) => path && relative(root, path).split(sep).join("/");
  const diagnostics = [...project.diagnostics];
  const screens = project.screens.filter(({ result, index }) => {
    if (!result) return false;
    if (result.screen.frontMatter["type"] === "screen") return true;
    diagnostics.push({ severity: "error", message: `Expected a screen document at ${index.path}.` });
    return false;
  });
  const bySource = new Map<MarkVSpecDiagnostic, string | undefined>();
  for (const { sourceResult, resolvedPath } of project.screens) {
    for (const d of sourceResult?.diagnostics ?? []) bySource.set(d, fileName(resolvedPath));
  }
  for (const { result, resolvedPath } of project.templates) {
    for (const d of result?.diagnostics ?? []) bySource.set(d, fileName(resolvedPath));
  }
  for (const key of ["id", "route"] as const) {
    const files = new Map<string, string[]>();
    for (const { result, resolvedPath } of screens) {
      const value = result?.screen[key];
      if (!value || !resolvedPath) continue;
      const group = files.get(value) ?? [];
      group.push(fileName(resolvedPath)!);
      files.set(value, group);
    }
    for (const [value, paths] of files) {
      if (paths.length < 2) continue;
      diagnostics.push({
        severity: key === "id" ? "error" : "warning",
        message: `Duplicate ${key === "id" ? "screen ID" : "route"} ${value}: ${paths.join(", ")}.`
      });
    }
  }

  const graph = buildProjectTransitionGraph({ ...project, screens });
  const markdown = [
    "# Project Summary",
    `## Screens (${screens.length})`,
    table(["Screen ID", "Title", "Route", "Status", "File", "Summary", "Date", "Author", "Version", "Actions", "Screen diagnostics"],
      screens.map(({ result, sourceResult, resolvedPath }) => {
        const source = sourceResult ?? result!;
        const { screen } = source;
        const history = latestHistoryBasicInfo(source.historyEntries);
        const count = (severity: string) => source.diagnostics.filter((d) => d.severity === severity).length;
        return [screen.id, screen.title, screen.route, screen.frontMatter["status"], fileName(resolvedPath),
          screen.frontMatter["summary"] ?? screen.description, history?.date, history?.author, history?.version,
          source.actions.map((a) => `${a.id} ${a.name}`).join(", "),
          `${count("error")} errors / ${count("warning")} warnings / ${count("info")} info`];
      })),
    "## Transitions",
    table(["Source", "Action", "State", "Case", "Type", "Target", "Navigate"],
      graph.edges.map((edge) => [edge.sourceScreenId, edge.actionId, edge.fromState, edge.result, edge.targetType,
        edge.target, edge.originalTarget ?? edge.target])),
    "## Supporting documents",
    table(["Kind", "ID", "File"], project.documentGraph.nodes
      .filter((node) => node.kind === "template" || node.kind === "partial")
      .map((node) => [node.kind, node.documentId, fileName(node.path)])),
    "## Diagnostics",
    table(["File", "Line", "Severity", "Message"], diagnostics.map((d) =>
      [bySource.get(d), d.line?.toString(), d.severity, d.message]))
  ].join("\n\n");
  const outputPath = join(outDir, "project-summary.md");
  mkdirSync(outDir, { recursive: true });
  writeFileSync(outputPath, markdown + "\n", "utf8");
  return { sourcePath: input, outputPath, diagnostics, locale: project.project.project.frontMatter["locale"] };
}
