#!/usr/bin/env node
import { parseMarkVSpec, evaluateScreen } from "@markvspec/core";
import {
  defaultExportHtmlBaseName, handoffMessages, prepareHandoff, publishHandoffs, requireHandoffFiles,
  exportMarkVSpecDocumentList,
  exportMarkVSpecProjectSummary,
  exportMarkVSpecHtmlFiles,
  exportMarkVSpecPdfFiles,
  validateMarkVSpecFiles
} from "@markvspec/exporter";
import { diagnoseAiDesignInputDocument, evaluateMarkVSpecDiagnostics, renderDiagnosticMessageForLocale } from "@markvspec/core";
import { readFileSync, realpathSync } from "node:fs";
import { join } from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";

interface ParsedArgs {
  command?: string;
  subcommand?: string;
  patterns: string[];
  related: string[];
  outDir?: string;
  failOnWarnings: boolean;
  messagesPath?: string;
  version: boolean;
  format?: "classic" | "handoff";
}

export async function main(argv = process.argv.slice(2)): Promise<number> {
  try {
    const args = parseArgs(argv);
    if (args.version) {
      console.log(readPackageVersion());
      return 0;
    }

    if (args.format === "handoff" && (args.subcommand === "html" || args.subcommand === "pdf")) {
      return await runHandoff(args, args.subcommand);
    }

    if (args.command === "evaluate") {
      const [file, snapshot] = args.patterns;
      if (!file || args.patterns.length > 2) throw new Error("evaluate <screen> [snapshot.json]");
      const spec = parseMarkVSpec(readFileSync(file, "utf8"));
      const report = evaluateScreen(spec, snapshot ? JSON.parse(readFileSync(snapshot, "utf8")) : {});
      console.log(JSON.stringify(report, null, 2));
      return report.status === "invalid" ? 1 : 0;
    }

    if (args.command === "validate") {
      return runValidate(args);
    }

    if (args.command === "export" && args.subcommand === "html") {
      return runExportHtml(args);
    }

    if (args.command === "export" && args.subcommand === "project-summary") {
      if (args.patterns.length !== 1) {
        throw new Error("export project-summary accepts one directory, quoted glob, or project index.");
      }
      const result = exportMarkVSpecProjectSummary(args.patterns[0], requireOutDir(args));
      printDiagnostics([result]);
      console.log(`${result.sourcePath} -> ${result.outputPath}`);
      return evaluateMarkVSpecDiagnostics(result.diagnostics, { failOnWarnings: args.failOnWarnings }).exitCode;
    }

    if (args.command === "export" && args.subcommand === "document-list") {
      return runExportDocumentList(args);
    }

    if (args.command === "export" && args.subcommand === "pdf") {
      return await runExportPdf(args);
    }

    if (args.command === "diagnose" && args.subcommand === "input") {
      return runDiagnoseInput(args);
    }

    printUsage();
    return 1;
  } catch (error) {
    console.error(error instanceof Error ? error.message : String(error));
    return 1;
  }
}

function runDiagnoseInput(args: ParsedArgs): number {
  if (args.patterns.length === 0) {
    throw new Error("Missing input document path.");
  }
  const reports = args.patterns.map((sourcePath) => diagnoseAiDesignInputDocument(readFileSync(sourcePath, "utf8"), { sourcePath }));
  console.log(JSON.stringify(reports.length === 1 ? reports[0] : { reports }, null, 2));
  return reports.some((report) => report.readinessLevel === "high-risk") ? 1 : 0;
}

function runValidate(args: ParsedArgs): number {
  const result = validateMarkVSpecFiles(args.patterns, { failOnWarnings: args.failOnWarnings });
  printDiagnostics(result.files);
  console.log(`Validated ${result.files.length} file(s): ${result.errorCount} error(s), ${result.warningCount} warning(s).`);
  return result.exitCode;
}

async function runHandoff(args: ParsedArgs, format: "html" | "pdf") {
  const out = requireOutDir(args);
  if (!args.patterns.length) throw new Error("Specify a file or glob / 入力ファイルまたはパターンを指定してください。");
  if (args.messagesPath !== undefined) throw new Error("--messages requires classic / --messages は classic 専用です。");
  const sources = args.related.length ? args.patterns : requireHandoffFiles(args.patterns);
  const files = sources.map(source =>
    prepareHandoff(source, join(out, defaultExportHtmlBaseName(source) + ".handoff." + format), process.cwd(), undefined, args.related));
  const locale = /^ja/iu.test(process.env.LC_ALL || process.env.LANG || "") ? "ja" : "en";
  for (const file of files) {
    for (const message of handoffMessages(file, locale)) console.log(args.related.length ? message : file.sourcePath + " → " + message);
  }
  if (files.some(f => !f.result.ok || args.failOnWarnings && f.result.diagnostics.some(d => d.severity === "warning"))) return 1;
  await publishHandoffs(files, format);
  for (const file of files) console.log(args.related.length ? "Exported / 出力完了" : file.sourcePath + " -> " + file.outputPath);
  return 0;
}

function runExportHtml(args: ParsedArgs): number {
  const outDir = requireOutDir(args);
  const results = exportMarkVSpecHtmlFiles(args.patterns, outDir, { messagesPath: args.messagesPath });
  printDiagnostics(results);
  for (const result of results) {
    console.log(`${result.sourcePath} -> ${result.outputPath}`);
    if (result.messageSourcePath) {
      console.log(`messages: ${result.messageSourcePath}`);
    }
  }
  console.log(`Exported ${results.length} HTML file(s).`);
  return evaluateMarkVSpecDiagnostics(results.flatMap((result) => result.diagnostics)).exitCode;
}

function runExportDocumentList(args: ParsedArgs): number {
  const outDir = requireOutDir(args);
  if (args.patterns.length === 0) {
    throw new Error("Missing project index path.");
  }
  if (args.patterns.length > 1) {
    throw new Error("export document-list accepts exactly one project index path.");
  }
  const result = exportMarkVSpecDocumentList(args.patterns[0]!, outDir);
  printDiagnostics([result]);
  console.log(`${result.sourcePath} -> ${result.outputPath}`);
  console.log("Exported 1 document list file.");
  return evaluateMarkVSpecDiagnostics(result.diagnostics).exitCode;
}

async function runExportPdf(args: ParsedArgs): Promise<number> {
  const outDir = requireOutDir(args);
  const results = await exportMarkVSpecPdfFiles(args.patterns, outDir, { messagesPath: args.messagesPath });
  printDiagnostics(results);
  for (const result of results) {
    console.log(`${result.sourcePath} -> ${result.outputPath}`);
    if (result.messageSourcePath) {
      console.log(`messages: ${result.messageSourcePath}`);
    }
  }
  console.log(`Exported ${results.length} PDF file(s).`);
  return evaluateMarkVSpecDiagnostics(results.flatMap((result) => result.diagnostics)).exitCode;
}

function parseArgs(argv: string[]): ParsedArgs {
  const [command, maybeSubcommand, ...rest] = argv;
  const args: ParsedArgs = {
    command,
    subcommand: command === "export" || command === "diagnose" ? maybeSubcommand : undefined,
    patterns: [],
    related: [],
    failOnWarnings: false,
    version: false
  };
  const values = command === "export" || command === "diagnose" ? rest : [maybeSubcommand, ...rest].filter((value): value is string => Boolean(value));

  if (command === "--version" || command === "-v") {
    args.version = true;
    return args;
  }

  for (let index = 0; index < values.length; index += 1) {
    const value = values[index];
    if (value === "--format" || value.startsWith("--format=")) {
      const format = value === "--format" ? values[++index] : value.slice("--format=".length);
      if (command !== "export" || !["html", "pdf"].includes(maybeSubcommand) || args.format ||
          (format !== "classic" && format !== "handoff")) {
        throw new Error("export html/pdf: --format classic|handoff (once / 1回だけ指定)");
      }
      args.format = format;
    } else if (value === "--related" || value.startsWith("--related=")) {
      const path = value === "--related" ? values[++index] : value.slice("--related=".length);
      if (!path || path.startsWith("-")) throw new Error("Missing --related <screen> / 関連画面を指定してください。");
      args.related.push(path);
    } else if (value === "--out" || value === "-o") {
      if (values[index + 1]?.startsWith("--")) throw new Error("Missing required --out <dir>.");
      args.outDir = values[index + 1];
      index += 1;
    } else if (value === "--messages") {
      if (!values[index + 1] || values[index + 1].startsWith("--")) throw new Error("Missing --messages <path>.");
      args.messagesPath = values[index + 1];
      index += 1;
    } else if (value === "--fail-on-warnings") {
      args.failOnWarnings = true;
    } else if (value === "--version" || value === "-v") {
      args.version = true;
    } else {
      args.patterns.push(value);
    }
  }

  if (args.related.length && (args.format !== "handoff" || args.patterns.length !== 1))
    throw new Error("--related requires --format handoff and one screen / 起点画面を1件指定してください。");
  return args;
}

function requireOutDir(args: ParsedArgs): string {
  if (!args.outDir) {
    throw new Error("Missing required --out <dir>.");
  }
  return args.outDir;
}

function printDiagnostics(files: ReturnType<typeof validateMarkVSpecFiles>["files"]): void {
  for (const file of files) {
    for (const diagnostic of file.diagnostics) {
      const path = diagnostic.sourcePath ?? file.sourcePath;
      const location = diagnostic.line ? `${path}:${diagnostic.line}` : path;
      console.log(`${location} ${diagnostic.severity}: ${renderDiagnosticMessageForLocale(diagnostic, file.locale)}`);
    }
  }
}

function printUsage(): void {
  console.error(`Usage:
  markvspec --version
  markvspec evaluate <screen> [snapshot.json]
  markvspec validate <file-or-glob> [--fail-on-warnings]
  markvspec diagnose input <markdown-file>
  markvspec export document-list <project-file> --out <dir>
  markvspec export project-summary <directory-or-glob-or-project> --out <dir> [--fail-on-warnings]
  markvspec export html <file-or-glob> --out <dir> [--format classic|handoff] [--messages <path>]
  markvspec export pdf <file-or-glob> --out <dir> [--format classic|handoff] [--messages <path>]
  --format handoff --related <screen> ... (repeatable for one screen / 起点1件に複数指定可)
  classic (default / 既定) · handoff (screen specification / 画面設計書)
  --messages: classic only / classic 専用`);
}

function readPackageVersion(): string {
  const packageJson = JSON.parse(readFileSync(new URL("../package.json", import.meta.url), "utf8")) as { version?: unknown };
  if (typeof packageJson.version !== "string" || !packageJson.version) {
    throw new Error("Unable to read @markvspec/cli package version.");
  }
  return packageJson.version;
}

function isCliEntryPoint(): boolean {
  if (!process.argv[1]) {
    return false;
  }

  try {
    return realpathSync(fileURLToPath(import.meta.url)) === realpathSync(process.argv[1]);
  } catch {
    return import.meta.url === pathToFileURL(process.argv[1]).href;
  }
}

if (isCliEntryPoint()) {
  process.exitCode = await main();
}
