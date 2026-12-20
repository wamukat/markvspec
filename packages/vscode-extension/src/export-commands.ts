import { useHandoff, exportHandoffDocument } from "./handoff-export.js";
import * as vscode from "vscode";
import { basename, dirname, join } from "node:path";
import type { PdfBrowserCommand } from "@markvspec/exporter";
import { defaultExportHtmlBaseName } from "./preview-shell.js";

export interface RegisterMarkVSpecExportCommandsOptions {
  context: vscode.ExtensionContext;
  isMarkVSpecDocument(document: vscode.TextDocument): boolean;
  renderHtml(document: vscode.TextDocument, mermaidScript: string | undefined): string;
  renderPdfSourceHtml(document: vscode.TextDocument, mermaidScript: string | undefined): string;
  readMermaidScript(): string | undefined;
  logDuration(operation: string, started: number): void;
  resolvePdfBrowserCommands?: (platform: NodeJS.Platform) => PdfBrowserCommand[];
  exportPdfFromHtmlWithFallback?: (htmlPath: string, outputPath: string, browsers: PdfBrowserCommand[]) => Promise<void>;
}

export interface MarkVSpecExportCommands {
  exportHtml: vscode.Disposable;
  exportPdf: vscode.Disposable;
  related: vscode.Disposable[];
}

export function registerMarkVSpecExportCommands(options: RegisterMarkVSpecExportCommandsOptions): MarkVSpecExportCommands {
  // VS Code identifies the bare index as Markdown. Accept it only for
  // handoff exports, without changing language mode or classic behavior.
  function supports(document: vscode.TextDocument, handoff: boolean) {
    return options.isMarkVSpecDocument(document) ||
      (handoff && document.uri.scheme === "file" && basename(document.uri.fsPath) === "vspec.project.md");
  }

  const exportHtml = vscode.commands.registerCommand("markvspec.exportHtml", async (resource?: vscode.Uri) => {
    const started = Date.now();
    const document = await exportDocumentForResource(resource);
    const handoff = !!document && useHandoff(document);
    if (!document || !supports(document, handoff)) {
      void vscode.window.showWarningMessage("Open a MarkVSpec document before exporting HTML.");
      return;
    }

    if (handoff) return exportHandoffDocument(document, "html");
    const defaultUri = vscode.Uri.file(join(dirname(document.uri.fsPath), `${defaultExportHtmlBaseName(document.uri.fsPath)}.html`));
    const targetUri = await vscode.window.showSaveDialog({
      defaultUri,
      filters: {
        HTML: ["html", "htm"]
      },
      saveLabel: "Export"
    });
    if (!targetUri) {
      return;
    }

    const html = options.renderHtml(document, options.readMermaidScript());
    await vscode.workspace.fs.writeFile(targetUri, Buffer.from(html, "utf8"));
    options.logDuration("exportHtml", started);
    void vscode.window.showInformationMessage(`Exported MarkVSpec HTML to ${targetUri.fsPath}.`);
  });

  const exportPdf = vscode.commands.registerCommand("markvspec.exportPdf", async (resource?: vscode.Uri) => {
    const started = Date.now();
    const document = await exportDocumentForResource(resource);
    const handoff = !!document && useHandoff(document);
    if (!document || !supports(document, handoff)) {
      void vscode.window.showWarningMessage("Open a MarkVSpec document before exporting PDF.");
      return;
    }

    if (handoff) return exportHandoffDocument(document, "pdf");
    if (document.isDirty) {
      const proceed = await vscode.window.showInformationMessage(
        "Export the current editor text, including unsaved changes?", { modal: true }, "Export"
      );
      if (proceed !== "Export") return;
    }
    const defaultUri = vscode.Uri.file(join(dirname(document.uri.fsPath), `${defaultExportHtmlBaseName(document.uri.fsPath)}.pdf`));
    const targetUri = await vscode.window.showSaveDialog({
      defaultUri,
      filters: {
        PDF: ["pdf"]
      },
      saveLabel: "Export"
    });
    if (!targetUri) {
      return;
    }

    const pdfExport = await resolvePdfExportDependencies(options);
    const browsers = pdfExport.resolvePdfBrowserCommands(process.platform);
    if (browsers.length === 0) {
      void vscode.window.showWarningMessage("MarkVSpec PDF export requires Google Chrome, Microsoft Edge, Brave, or Chromium. Use Export Static HTML and print from a browser.");
      return;
    }

    try {
      const html = options.renderPdfSourceHtml(document, options.readMermaidScript());
      const htmlUri = vscode.Uri.joinPath(
        options.context.globalStorageUri,
        `${defaultExportHtmlBaseName(document.uri.fsPath)}.pdf-source.html`
      );
      await vscode.workspace.fs.createDirectory(options.context.globalStorageUri);
      await vscode.workspace.fs.writeFile(htmlUri, Buffer.from(html, "utf8"));
      await pdfExport.exportPdfFromHtmlWithFallback(htmlUri.fsPath, targetUri.fsPath, browsers);
    } catch (error) {
      const message = error instanceof Error ? error.message : String(error);
      void vscode.window.showWarningMessage(`MarkVSpec could not export PDF. ${message}. Use Export Static HTML and print from a browser.`);
      return;
    }

    options.logDuration("exportPdf", started);
    void vscode.window.showInformationMessage(`Exported MarkVSpec PDF to ${targetUri.fsPath}.`);
  });

  const related = (["html", "pdf"] as const).map(format => vscode.commands.registerCommand(
    format === "html" ? "markvspec.exportRelatedHtml" : "markvspec.exportRelatedPdf", async (resource?: vscode.Uri) => {
      const document = await exportDocumentForResource(resource);
      const ja = /^ja/iu.test(vscode.env.language);
      if (!document || document.uri.scheme !== "file" || !options.isMarkVSpecDocument(document)) {
        void vscode.window.showWarningMessage(ja ? "起点の画面ファイルを開いてください。" : "Open a local screen file first.");
        return;
      }
      const selected = await vscode.window.showOpenDialog({
        title: ja ? "関連画面を選択（複数可）" : "Select related screens",
        defaultUri: vscode.Uri.file(dirname(document.uri.fsPath)),
        canSelectMany: true, canSelectFolders: false, canSelectFiles: true, filters: {MarkVSpec:["md"]}
      });
      if (!selected?.length) return;
      if (selected.some(uri => uri.scheme !== "file")) {
        void vscode.window.showWarningMessage(ja ? "ローカルファイルを選択してください。" : "Choose local files.");
        return;
      }
      return exportHandoffDocument(document, format, selected.map(uri => uri.fsPath));
    }));
  return { exportHtml, exportPdf, related };
}

async function exportDocumentForResource(resource: vscode.Uri | undefined): Promise<vscode.TextDocument | undefined> {
  return resource
    ? vscode.workspace.openTextDocument(resource)
    : vscode.window.activeTextEditor?.document;
}

async function resolvePdfExportDependencies(options: RegisterMarkVSpecExportCommandsOptions): Promise<{
  resolvePdfBrowserCommands(platform: NodeJS.Platform): PdfBrowserCommand[];
  exportPdfFromHtmlWithFallback(htmlPath: string, outputPath: string, browsers: PdfBrowserCommand[]): Promise<void>;
}> {
  if (options.resolvePdfBrowserCommands && options.exportPdfFromHtmlWithFallback) {
    return {
      resolvePdfBrowserCommands: options.resolvePdfBrowserCommands,
      exportPdfFromHtmlWithFallback: options.exportPdfFromHtmlWithFallback
    };
  }

  const { exportPdfFromHtmlWithFallback, resolvePdfBrowserCommands } = await import("@markvspec/exporter");
  return {
    resolvePdfBrowserCommands: options.resolvePdfBrowserCommands ?? resolvePdfBrowserCommands,
    exportPdfFromHtmlWithFallback: options.exportPdfFromHtmlWithFallback ?? exportPdfFromHtmlWithFallback
  };
}
