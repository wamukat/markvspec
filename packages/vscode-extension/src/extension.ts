import {
  previewDesignDocumentRenderer,
  renderDesignDocumentHtml,
  renderProjectDesignDocumentHtml,
  buildDocumentScope,
  renderFormGroupsSpec,
  renderViewportStateScreensSpec,
  projectRendererMessagesForResult,
  rendererMessagesForResult,
  rendererMessagesByResult,
  projectRendererMessagesByResult,
  documentReferencePathsByResult
} from "@markvspec/document-renderer/design/document";
import * as vscode from "vscode";
import {
  existsSync,
  readFileSync,
  realpathSync,
  statSync
} from "node:fs";
import { basename } from "node:path";
import {
  composeMarkVSpecTemplate,
  type MarkVSpecParseResult,
  scenarioDocumentPath,
  computeMarkVSpecRenderInvalidation,
  loadMarkVSpecProject,
  parseMarkVSpec,
  renderDiagnosticMessageForLocale,
  resolveRendererMessages,
  resolveProjectPath,
  isProjectReferenceAllowed
} from "@markvspec/core";
import type { MarkVSpecDiagnosticSeverity, MarkVSpecProjectLoadResult, RendererMessages } from "@markvspec/core";
import { documentDesignCss, wireframePrintScript } from "@markvspec/document-renderer";
import { resolveLocale } from "@markvspec/core";
import { escapeHtml } from "@markvspec/document-renderer/design/design-document-renderer";
import type { FocusScope } from "@markvspec/core";
import { registerPartialPreviews } from "@markvspec/document-renderer/design/partial-preview";
import {
  renderPdfSource,
  enrichPartialReferenceInfo,
  loadPartialPreviewsForScreen,
  updateDocumentReferenceInfo,
  type DocumentReferenceInfo
} from "@markvspec/exporter";
import {
  mermaidScriptWebviewUri,
  previewBodyClasses,
  previewClientMessages,
  readMermaidScriptFromExtension,
  renderPreviewErrorHtml,
  renderPreviewLoadingHtml,
  renderPreviewUpdateControls,
  renderTableOfContentsList
} from "./preview-shell.js";
import { registerMarkVSpecExportCommands } from "./export-commands.js";
import { registerMarkVSpecExtension } from "./extension-registration.js";
import { MarkVSpecDiagnosticsController } from "./diagnostics.js";
import { createMarkVSpecCodeActions } from "./quick-fixes.js";
import { renderPreviewPrintWireframeOverrideStyle } from "@markvspec/document-renderer/design/preview-styles";
import { renderPreviewIcon } from "@markvspec/document-renderer/design/preview-icons";
import { renderPreviewClientScript, renderPreviewMermaidScriptTag, type PreviewHtmlTarget } from "./preview-client-script.js";
import { renderProjectPreviewStyles, renderScreenPreviewStyles } from "@markvspec/document-renderer/design/preview-document-styles";
import { createMarkVSpecDocumentSymbolsProvider } from "./document-symbol-provider.js";
import { PreviewUpdateController, type PreviewPatchResult } from "./preview-update-controller.js";
import { sourceAnchorTargetForLine } from "@markvspec/document-renderer/design/source-anchor";
import { previewSourceJumpTargetFromMessage } from "./preview-source-jump.js";
export { renderDesignDocumentHtml, renderProjectDesignDocumentHtml, buildDocumentScope };
export {
  defaultExportHtmlBaseName,
  renderPreviewErrorHtml,
  renderPreviewLoadingHtml
} from "./preview-shell.js";
export { createMarkVSpecCodeActions } from "./quick-fixes.js";
export { createMarkVSpecDocumentSymbols } from "./document-symbol-provider.js";
export {
  isCurrentPreviewGenerationState,
  normalizePreviewPatchResultState,
  scheduleCoalescedPreviewUpdate
} from "./preview-update-controller.js";

type MarkerCategory = "layout" | "element" | "action";
interface ScreenDocumentResult {
  result: ReturnType<typeof parseMarkVSpec>;
  documentResult?: ReturnType<typeof parseMarkVSpec>;
  focus?: FocusScope;
  messages?: RendererMessages;
}

interface PreviewDiagnosticItem {
  severity: MarkVSpecDiagnosticSeverity;
  message: string;
  line?: number;
  sourceAnchor?: string;
  sourceKind?: string;
  sourceId?: string;
}

interface ScreenPreviewHtmlOptions {
  target: PreviewHtmlTarget;
  visibleMarkers: { layout: boolean; element: boolean; action: boolean };
  sourceLabel?: string;
  autoUpdate: boolean;
  interactiveControls: boolean;
  showRepeatedContent: boolean;
  staleDiagnosticsResult?: ReturnType<typeof parseMarkVSpec>;
  nonce?: string;
  cspSource?: string;
  mermaidScriptUri?: string;
  mermaidScript?: string;
}

interface ProjectPreviewHtmlOptions {
  target: PreviewHtmlTarget;
  sourceLabel?: string;
  autoUpdate: boolean;
  interactiveControls: boolean;
  nonce?: string;
  cspSource?: string;
  mermaidScriptUri?: string;
  mermaidScript?: string;
}

const screenDocumentResultCache = new Map<string, ScreenDocumentResult>();
const projectDocumentResultCache = new Map<string, MarkVSpecProjectLoadResult>();
const projectFileContentCache = new Map<string, { fingerprint: string; source: string }>();
const parsedProjectFileCache = new Map<string, { fingerprint: string; result: ReturnType<typeof parseMarkVSpec> }>();
const previewSourceByUri = new Map<string, string>();
const lastGoodPreviewByUri = new Map<string, ScreenDocumentResult>();
export const PREVIEW_UPDATE_DEBOUNCE_MS = 150;
export const PREVIEW_AUTO_UPDATE_DEFAULT = true;
export const PREVIEW_WEBVIEW_UPDATE_TIMEOUT_MS = 3000;
const DIAGNOSTIC_UPDATE_DEBOUNCE_MS = 250;

let previewPanel: vscode.WebviewPanel | undefined;
let previewDocumentUri: vscode.Uri | undefined;
let extensionRootUri: vscode.Uri | undefined;
let markerVisibility = {
  layout: true,
  element: true,
  action: true
};
let previewShowRepeatedContent = false;
let previewAutoUpdate = PREVIEW_AUTO_UPDATE_DEFAULT;
let diagnosticsController: MarkVSpecDiagnosticsController | undefined;
let outputChannel: vscode.OutputChannel | undefined;
const previewUpdateController = new PreviewUpdateController({
  clearTimeout,
  debounceMs: PREVIEW_UPDATE_DEBOUNCE_MS,
  setTimeout,
  timeoutMs: PREVIEW_WEBVIEW_UPDATE_TIMEOUT_MS
});

export function activate(context: vscode.ExtensionContext): void {
  const activationStart = Date.now();
  extensionRootUri = context.extensionUri;
  outputChannel = vscode.window.createOutputChannel("MarkVSpec");
  diagnosticsController = new MarkVSpecDiagnosticsController({
    collection: vscode.languages.createDiagnosticCollection("markvspec"),
    debounceMs: DIAGNOSTIC_UPDATE_DEBOUNCE_MS,
    isMarkVSpecDocument,
    loadResult: (document) => isMarkVSpecProjectDocument(document)
      ? loadProjectFromDocument(document)
      : loadScreenDocumentResult(document).result,
    documentLabel: previewDocumentLabel,
    logDuration
  });
  const createCodeActionsProvider = (): vscode.CodeActionProvider => ({
    provideCodeActions(
      document: vscode.TextDocument,
      _range: vscode.Range | vscode.Selection,
      codeActionContext: vscode.CodeActionContext
    ) {
      return createMarkVSpecCodeActions(document, codeActionContext.diagnostics);
    }
  });
  const formatStructure = async () => {
    const editor = vscode.window.activeTextEditor;
    if (!editor || !isMarkVSpecDocument(editor.document)) {
      void vscode.window.showWarningMessage("Open a MarkVSpec document before formatting structure.");
      return;
    }

    const formatted = formatMarkVSpecStructure(editor.document.getText());
    if (formatted === editor.document.getText()) {
      return;
    }

    const fullRange = new vscode.Range(
      0,
      0,
      Math.max(editor.document.lineCount - 1, 0),
      editor.document.lineAt(Math.max(editor.document.lineCount - 1, 0)).text.length
    );
    await editor.edit((editBuilder) => {
      editBuilder.replace(fullRange, formatted);
    });
  };
  const exportCommands = registerMarkVSpecExportCommands({
    context,
    isMarkVSpecDocument,
    renderHtml: (document, mermaidScript) => isMarkVSpecProjectDocument(document)
      ? renderStandaloneProjectHtml(loadProjectFromDocument(document), mermaidScript, previewDocumentLabel(document))
      : renderStandaloneHtml(loadScreenDocumentResult(document), mermaidScript, previewDocumentLabel(document)),
    renderPdfSourceHtml: (document, mermaidScript) => renderPdfSource(document.uri.fsPath, {
      source: document.getText(),
      workspaceRoot: workspaceRootForDocument(document),
      readFile: readProjectFile,
      mermaidScript,
      allowImages: isWorkspaceTrusted() && !!workspaceRootForDocument(document)
    }).html,
    readMermaidScript: () => readMermaidScript(extensionRootUri),
    logDuration
  });
  let previewInPlace = false;
  let sourceColumn: vscode.ViewColumn | undefined;
  const showPreview = async (resource: vscode.Uri | undefined, inPlace: boolean) => {
    const document = resource
      ? await vscode.workspace.openTextDocument(resource)
      : vscode.window.activeTextEditor?.document;
    if (!document || !isMarkVSpecDocument(document)) {
      void vscode.window.showWarningMessage("Open a MarkVSpec document before opening preview.");
      return;
    }

    const column = inPlace ? vscode.ViewColumn.Active : vscode.ViewColumn.Beside;
    if (previewPanel && previewInPlace !== inPlace) {
      previewPanel.dispose();
    }
    previewInPlace = inPlace;
    sourceColumn = vscode.window.activeTextEditor?.viewColumn;
    previewDocumentUri = document.uri;

    if (previewPanel) {
      previewPanel.reveal(column);
    } else {
      previewPanel = vscode.window.createWebviewPanel(
        "markvspecPreview",
        "MarkVSpec Preview",
        column,
        {
          enableScripts: true,
          enableFindWidget: true,
          retainContextWhenHidden: true,
          localResourceRoots: [
            context.extensionUri,
            vscode.Uri.joinPath(context.extensionUri, "..", "..", "node_modules")
          ]
        }
      );

      previewPanel.onDidDispose(() => {
        previewPanel = undefined;
        previewDocumentUri = undefined;
        previewSourceByUri.clear();
        lastGoodPreviewByUri.clear();
        resolvePendingFragmentUpdates(false);
        previewUpdateController.invalidateGeneration();
        markerVisibility = {
          layout: true,
          element: true,
          action: true
        };
        previewShowRepeatedContent = false;
      }, undefined, context.subscriptions);

      previewPanel.webview.onDidReceiveMessage((message: {
        category?: MarkerCategory;
        command?: string;
        enabled?: boolean;
        generationId?: number;
        detail?: unknown;
        message?: string;
        path?: string;
        phase?: string;
        reason?: string;
        requestId?: string;
        sourceAnchor?: string;
        sourceId?: string;
        sourceKind?: string;
        sourceDocument?: string;
        startLine?: number | string;
        stack?: string;
        success?: boolean;
        endLine?: number | string;
        updateId?: string;
        webviewPatchMs?: number;
      }) => {
        if (message.command === "previewClientError") {
          logPreviewClientError(message, previewDocumentUri?.toString());
          return;
        }

        if (message.command === "fragmentUpdateResult" && message.requestId) {
          previewUpdateController.resolveFragmentUpdateResult(
            message.requestId,
            message,
            previewDocumentUri?.toString() ?? "",
            currentPreviewUpdateState()
          );
          return;
        }

        if (message.command === "renderReady" && message.updateId && typeof message.generationId === "number" && previewDocumentUri) {
          void previewPanel?.webview.postMessage({
            command: "renderReadyResult",
            updateId: message.updateId,
            generationId: message.generationId,
            commit: isCurrentPreviewGeneration(message.generationId, previewDocumentUri.toString())
          });
          return;
        }

        if (message.command === "sourceSyncReady" && previewDocumentUri) {
          void vscode.workspace.openTextDocument(previewDocumentUri).then((previewDocument) => {
            syncPreviewSourceSelection(previewDocument, { scroll: false });
          });
          return;
        }

        if (message.command === "toggleMarker" && message.category && previewDocumentUri) {
          markerVisibility = {
            ...markerVisibility,
            [message.category]: !markerVisibility[message.category]
          };
          return;
        }

        if (message.command === "toggleRepeatedContent" && typeof message.enabled === "boolean" && previewDocumentUri) {
          previewShowRepeatedContent = message.enabled;
          return;
        }

        if (message.command === "setAutoUpdate" && typeof message.enabled === "boolean" && previewDocumentUri) {
          previewAutoUpdate = message.enabled;
          if (previewAutoUpdate) {
            cancelScheduledPreviewUpdate();
            void vscode.workspace.openTextDocument(previewDocumentUri).then((document) => {
              updatePreview(document, reservePreviewGeneration(), { force: true });
              scheduleDiagnostics(document);
            });
          } else {
            cancelScheduledPreviewUpdate();
          }
          return;
        }

        if (message.command === "refreshPreview" && previewDocumentUri) {
          cancelScheduledPreviewUpdate();
          void vscode.workspace.openTextDocument(previewDocumentUri).then((document) => {
            updatePreview(document, reservePreviewGeneration(), { force: true });
            scheduleDiagnostics(document);
          });
          return;
        }

        if (message.command === "openReference" && typeof message.path === "string" && previewDocumentUri) {
          const workspaceRoot = workspaceRootForUri(previewDocumentUri);
          if (!canOpenPreviewReference(message.path, workspaceRoot, isWorkspaceTrusted(), resolveFsRealPath)) {
            void vscode.window.showWarningMessage("MarkVSpec blocked a reference outside the trusted workspace.");
            return;
          }
          void openPreviewLink(vscode.Uri.file(message.path));
          return;
        }

        if (message.command === "jumpToSource" && previewDocumentUri) {
          let uri = previewDocumentUri;
          if (message.sourceDocument) {
            // Only follow a declaration from the displayed document. Never accept a path from a case link.
            const displayed = lastGoodPreviewByUri.get(uri.toString());
            const refs = displayed && documentReferencePathsByResult.get(displayed.result);
            const path = refs?.templates.get(message.sourceDocument)?.path ?? refs?.partials.get(message.sourceDocument)?.path;
            if (!path || !canOpenPreviewReference(path, workspaceRootForUri(uri), isWorkspaceTrusted(), resolveFsRealPath)) {
              void vscode.window.showWarningMessage("MarkVSpec blocked a reference outside the trusted workspace.");
              return;
            }
            uri = vscode.Uri.file(path);
          }
          void revealPreviewSourceLocation(uri, message, openPreviewLink);
        }
      }, undefined, context.subscriptions);
    }

    cancelScheduledPreviewUpdate();
    updatePreview(document, reservePreviewGeneration(), { force: true });
    scheduleDiagnostics(document);
  };

  const showSource = async (uri: vscode.Uri) => {
    const panel = previewPanel;
    const original = previewDocumentUri;
    if (!panel || !original) {
      return;
    }
    const document = await vscode.workspace.openTextDocument(uri);
    if (panel !== previewPanel || original !== previewDocumentUri) {
      return;
    }
    // Let VS Code restore the editor's own selection and scroll position.
    const viewColumn = previewInPlace ? panel.viewColumn : sourceColumn ?? vscode.ViewColumn.One;
    const editor = await vscode.window.showTextDocument(document, { viewColumn, preview: false });
    if (previewInPlace && panel === previewPanel) {
      panel.dispose();
    }
    return editor;
  };
  const openPreviewLink = (uri: vscode.Uri) =>
    previewInPlace ? showSource(uri) : openSourceInFirstColumn(uri);
  const editSource = async () => {
    if (previewDocumentUri) {
      await showSource(previewDocumentUri);
    }
  };

  const onDidChangeTextDocument = (event: vscode.TextDocumentChangeEvent) => {
    invalidateDocumentCaches(event.document);

    if (!previewPanel || !previewDocumentUri) {
      scheduleDiagnostics(event.document);
      return;
    }

    if (event.document.uri.toString() === previewDocumentUri.toString()) {
      if (previewAutoUpdate) {
        schedulePreviewUpdate(event.document);
      } else {
        cancelScheduledPreviewUpdate();
      }
      scheduleDiagnostics(event.document);
      return;
    }

    scheduleDiagnostics(event.document);
  };

  const onDidChangeTextEditorSelection = (event: vscode.TextEditorSelectionChangeEvent) => {
    if (!previewPanel || !previewDocumentUri || !isMarkVSpecDocument(event.textEditor.document) || isMarkVSpecProjectDocument(event.textEditor.document)) {
      clearPreviewSourceSelection();
      return;
    }
    if (event.textEditor.document.uri.toString() !== previewDocumentUri.toString()) {
      clearPreviewSourceSelection();
      return;
    }
    const activeSelection = event.selections[0]?.active;
    if (!activeSelection) {
      return;
    }
    syncPreviewSourceSelection(event.textEditor.document, { scroll: true, line: activeSelection.line + 1 });
  };

  const onDidChangeActiveTextEditor = (editor: vscode.TextEditor | undefined) => {
    if (!previewPanel || previewInPlace || !editor || !isMarkVSpecDocument(editor.document) || isMarkVSpecProjectDocument(editor.document)) {
      clearPreviewSourceSelection();
      return;
    }

    sourceColumn = editor.viewColumn;
    if (shouldSkipActiveEditorPreviewUpdate(previewDocumentUri?.toString(), editor.document.uri.toString())) {
      scheduleDiagnostics(editor.document);
      return;
    }

    previewDocumentUri = editor.document.uri;
    cancelScheduledPreviewUpdate();
    updatePreview(editor.document, reservePreviewGeneration(), { force: true });
    scheduleDiagnostics(editor.document);
  };

  const onDidSaveTextDocument = (document: vscode.TextDocument) => {
    invalidateDocumentCaches(document);
    updateDiagnostics(document);
  };
  const onMessageFileChange = () => {
    invalidateDocumentCaches();
    if (!previewPanel || !previewDocumentUri) {
      return;
    }
    if (!previewAutoUpdate) {
      cancelScheduledPreviewUpdate();
      return;
    }
    void vscode.workspace.openTextDocument(previewDocumentUri).then((document) => {
      updatePreview(document, reservePreviewGeneration(), { force: true });
      scheduleDiagnostics(document);
    });
  };
  const refreshPreview = async () => {
    if (!previewPanel || !previewDocumentUri) {
      void vscode.window.showWarningMessage("Open a MarkVSpec preview before refreshing.");
      return;
    }
    const document = await vscode.workspace.openTextDocument(previewDocumentUri);
    cancelScheduledPreviewUpdate();
    updatePreview(document, reservePreviewGeneration(), { force: true });
    scheduleDiagnostics(document);
  };
  const onDidCloseTextDocument = (document: vscode.TextDocument) => {
    invalidateDocumentCaches(document);
    clearScheduledDiagnostics(document);
    diagnosticsController?.delete(document);
  };

  const activeDocument = vscode.window.activeTextEditor?.document;
  if (activeDocument) {
    updateDiagnostics(activeDocument);
  }

  registerMarkVSpecExtension({
    context,
    diagnosticsCollection: diagnosticsController.collection,
    outputChannel,
    createDocumentSymbolsProvider: createMarkVSpecDocumentSymbolsProvider,
    createCodeActionsProvider,
    formatStructure,
    openPreview: resource => showPreview(resource, false),
    previewHere: resource => showPreview(resource, true),
    editSource,
    refreshPreview,
    onDidChangeTextDocument,
    onDidChangeTextEditorSelection,
    onDidChangeActiveTextEditor,
    onDidOpenTextDocument: updateDiagnostics,
    onDidSaveTextDocument,
    onDidCloseTextDocument,
    onMessageFileChange,
    exportCommandDisposables: [exportCommands.exportHtml, exportCommands.exportPdf, ...exportCommands.related]
  });
  logDuration("activate", activationStart);
}

function syncPreviewSourceSelection(document: vscode.TextDocument, options: { line?: number; scroll: boolean }): void {
  if (!previewPanel || !previewDocumentUri || document.uri.toString() !== previewDocumentUri.toString() || isMarkVSpecProjectDocument(document)) {
    return;
  }
  const activeEditor = vscode.window.activeTextEditor;
  const activeEditorLine = activeEditor?.document.uri.toString() === document.uri.toString()
    ? activeEditor.selection.active.line + 1
    : undefined;
  const line = options.line ?? activeEditorLine;
  if (line === undefined) {
    return;
  }
  const result = loadScreenDocumentResult(document).result;
  const target = sourceAnchorTargetForLine(result, line);
  void previewPanel.webview.postMessage({
    command: "highlightSourceAnchor",
    scroll: options.scroll,
    sourceAnchor: target?.sourceAnchor ?? "",
    sourceKind: target?.kind ?? "",
    sourceId: target?.id ?? ""
  });
}

function clearPreviewSourceSelection(): void {
  if (!previewPanel) {
    return;
  }
  void previewPanel.webview.postMessage({
    command: "highlightSourceAnchor",
    scroll: false,
    sourceAnchor: "",
    sourceKind: "",
    sourceId: ""
  });
}

function logPreviewClientError(
  message: { phase?: string; message?: string; stack?: string; detail?: unknown },
  documentUri?: string
): void {
  const phase = typeof message.phase === "string" && message.phase.length > 0 ? message.phase : "unknown";
  const summary = typeof message.message === "string" && message.message.length > 0 ? message.message : "(no message)";
  outputChannel?.appendLine(`[preview-client-error] ${documentUri ?? "(unknown document)"} phase=${phase} message=${summary}`);
  if (typeof message.stack === "string" && message.stack.length > 0) {
    outputChannel?.appendLine(message.stack);
  }
  if (message.detail !== undefined) {
    outputChannel?.appendLine(`detail=${formatPreviewClientErrorDetail(message.detail)}`);
  }
}

function formatPreviewClientErrorDetail(detail: unknown): string {
  try {
    return JSON.stringify(detail);
  } catch {
    return String(detail);
  }
}

async function openSourceInFirstColumn(uri: vscode.Uri): Promise<vscode.TextEditor> {
  return vscode.window.showTextDocument(await vscode.workspace.openTextDocument(uri), vscode.ViewColumn.One);
}

export async function revealPreviewSourceLocation(
  documentUri: vscode.Uri,
  message: Parameters<typeof previewSourceJumpTargetFromMessage>[0],
  showSource: (uri: vscode.Uri) => Promise<vscode.TextEditor | undefined> = openSourceInFirstColumn
): Promise<void> {
  const target = previewSourceJumpTargetFromMessage(message);
  if (!target) {
    void vscode.window.showWarningMessage("MarkVSpec source location is unavailable for this preview item.");
    return;
  }

  const editor = await showSource(documentUri);
  if (!editor) {
    return;
  }
  const document = editor.document;
  const startLineIndex = Math.min(target.startLine - 1, Math.max(document.lineCount - 1, 0));
  const endLineIndex = Math.min(target.endLine - 1, Math.max(document.lineCount - 1, 0));
  const start = new vscode.Position(startLineIndex, 0);
  const end = new vscode.Position(endLineIndex, document.lineAt(endLineIndex).text.length);
  const range = new vscode.Range(start, end);
  editor.selection = new vscode.Selection(start, end);
  editor.revealRange(range, vscode.TextEditorRevealType.InCenterIfOutsideViewport);
}

export function deactivate(): void {
  cancelScheduledPreviewUpdate();
  previewPanel?.dispose();
  diagnosticsController?.dispose();
}

function schedulePreviewUpdate(document: vscode.TextDocument): void {
  const documentUri = document.uri.toString();
  previewUpdateController.schedule({
    document,
    documentUri,
    shouldRun: (scheduledDocumentUri, generationId) => isCurrentPreviewGeneration(generationId, scheduledDocumentUri),
    run: (scheduledDocument, generationId) => updatePreview(scheduledDocument, generationId)
  });
}

function cancelScheduledPreviewUpdate(): void {
  previewUpdateController.cancelScheduledUpdate();
}

export function shouldSkipActiveEditorPreviewUpdate(currentPreviewUri: string | undefined, activeEditorUri: string): boolean {
  return currentPreviewUri === activeEditorUri;
}

export function isPathInsideWorkspace(
  path: string,
  workspaceRoot: string | undefined,
  realpath?: (path: string) => string | undefined
): boolean {
  if (!workspaceRoot) {
    return false;
  }
  return isProjectReferenceAllowed(path, workspaceRoot, realpath);
}

export function canOpenPreviewReference(
  path: string,
  workspaceRoot: string | undefined,
  isTrusted = true,
  realpath?: (path: string) => string | undefined
): boolean {
  return isTrusted && isPathInsideWorkspace(path, workspaceRoot, realpath);
}

export function shouldUseIncrementalPreviewUpdate(hasPreviousSource: boolean, force: boolean | undefined): boolean {
  return hasPreviousSource && !force;
}

type PreviewUpdateOptions = {
  force?: boolean;
};

function updatePreview(document: vscode.TextDocument, generationId = reservePreviewGeneration(), options: PreviewUpdateOptions = {}): void {
  void updatePreviewAsync(document, generationId, options);
}

function reservePreviewGeneration(): number {
  return previewUpdateController.reserveGeneration();
}

async function updatePreviewAsync(document: vscode.TextDocument, generationId: number, options: PreviewUpdateOptions = {}): Promise<void> {
  if (!previewPanel) {
    return;
  }

  const panel = previewPanel;
  const expectedDocumentUri = document.uri.toString();
  const sourceLabel = previewDocumentLabel(document);

  const started = Date.now();
  try {
    if (isMarkVSpecProjectDocument(document)) {
      const loadingHtml = renderPreviewLoadingHtml(panel.webview, sourceLabel);
      if (!(await commitPreviewHtml(panel, loadingHtml, generationId, expectedDocumentUri)).success) {
        return;
      }
      await yieldToWebview();
      if (!isCurrentPreviewGeneration(generationId, expectedDocumentUri)) {
        return;
      }
      const project = loadProjectFromDocument(document);
      if (!isCurrentPreviewGeneration(generationId, expectedDocumentUri)) {
        return;
      }
      panel.title = project.project.project.title ? `MarkVSpec: ${project.project.project.title}` : "MarkVSpec Project";
      const projectHtml = renderProjectPreviewHtml(project, panel.webview, extensionRootUri, sourceLabel, previewAutoUpdate);
      if (!(await commitPreviewHtml(panel, projectHtml, generationId, expectedDocumentUri)).success) {
        return;
      }
      logDuration(`updatePreview project ${sourceLabel}`, started);
      return;
    }

    const previousSource = previewSourceByUri.get(expectedDocumentUri);
    const currentSource = document.getText();
    if (!options.force && previousSource === currentSource) {
      logPreviewUpdateTelemetry({
        sourceLabel,
        generationId,
        phase: "noop",
        planKind: "noop",
        elapsedMs: Date.now() - started,
        reason: "unchanged-source"
      });
      return;
    }
    let fullRenderReason = previousSource === undefined ? "no-previous-source" : options.force ? "force-update" : "unspecified";
    const parseStarted = Date.now();
    const screen = loadScreenDocumentResult(document);
    const parseMs = Date.now() - parseStarted;
    if (!isCurrentPreviewGeneration(generationId, expectedDocumentUri)) {
      return;
    }
    panel.title = screen.result.screen.title ? `MarkVSpec: ${screen.result.screen.title}` : "MarkVSpec Preview";
    const hasPreviewParseError = hasPreviewParseErrorDiagnostics(screen.result);
    const lastGoodPreview = lastGoodPreviewByUri.get(expectedDocumentUri);
    if (hasPreviewParseError && lastGoodPreview) {
      const staleRenderStarted = Date.now();
      const staleHtml = renderPreviewHtml(
        lastGoodPreview,
        panel.webview,
        markerVisibility,
        extensionRootUri,
        sourceLabel,
        previewAutoUpdate,
        true,
        previewShowRepeatedContent,
        screen.result
      );
      const fullRenderMs = Date.now() - staleRenderStarted;
      const stalePatchStarted = Date.now();
      const stalePatchResult = await commitPreviewHtml(panel, staleHtml, generationId, expectedDocumentUri);
      logPreviewUpdateTelemetry({
        sourceLabel,
        generationId,
        phase: "full-render",
        patchSuccess: stalePatchResult.success,
        patchReason: stalePatchResult.reason,
        elapsedMs: Date.now() - started,
        parseMs,
        patchMs: Date.now() - stalePatchStarted,
        webviewPatchMs: stalePatchResult.webviewPatchMs,
        fullRenderMs,
        reason: "last-known-good-stale-preview"
      });
      if (!stalePatchResult.success) {
        return;
      }
      previewSourceByUri.set(expectedDocumentUri, currentSource);
      logDuration(`updatePreview stale ${sourceLabel}`, started);
      return;
    }
    if (previousSource !== undefined && shouldUseIncrementalPreviewUpdate(true, options.force)) {
      const invalidationStarted = Date.now();
      const invalidation = computeMarkVSpecRenderInvalidation(previousSource, currentSource);
      const invalidationMs = Date.now() - invalidationStarted;
      logRenderInvalidationResult(sourceLabel, invalidation);
      const fragmentRenderStarted = Date.now();
      const fragments = invalidation.requiresFullRender ? [] : renderPreviewFragmentUpdates(screen, invalidation);
      const fragmentRenderMs = Date.now() - fragmentRenderStarted;
      const plan = buildPreviewUpdatePlan({
        hasPreviousSource: true,
        invalidation,
        fragmentGroupCount: fragments.length
      });
      logPreviewUpdateTelemetry({
        sourceLabel,
        generationId,
        phase: plan.kind === "noop" ? "noop" : "plan",
        planKind: plan.kind,
        fragmentGroups: fragments.length,
        expectedFragmentGroups: "expectedFragmentGroups" in plan ? plan.expectedFragmentGroups : undefined,
        elapsedMs: Date.now() - started,
        parseMs,
        invalidationMs,
        fragmentRenderMs,
        reason: "reason" in plan ? plan.reason : undefined
      });
      if (plan.kind === "noop") {
        previewSourceByUri.set(expectedDocumentUri, currentSource);
        rememberLastGoodPreview(expectedDocumentUri, screen);
        syncPreviewSourceSelection(document, { scroll: false });
        logDuration(`updatePreview noop ${sourceLabel}`, started);
        return;
      }
      if (plan.kind === "fragment") {
        const patchStarted = Date.now();
        const patchResult = await postPreviewFragmentUpdate(panel, fragments, generationId);
        const patchMs = Date.now() - patchStarted;
        logPreviewUpdateTelemetry({
          sourceLabel,
          generationId,
          phase: "fragment-patch",
          planKind: plan.kind,
          fragmentGroups: fragments.length,
          expectedFragmentGroups: plan.expectedFragmentGroups,
          patchSuccess: patchResult.success,
          patchReason: patchResult.reason,
          elapsedMs: Date.now() - started,
          parseMs,
          invalidationMs,
          fragmentRenderMs,
          patchMs,
          webviewPatchMs: patchResult.webviewPatchMs
        });
        if (!isCurrentPreviewGeneration(generationId, expectedDocumentUri)) {
          return;
        }
        if (patchResult.success) {
          previewSourceByUri.set(expectedDocumentUri, currentSource);
          rememberLastGoodPreview(expectedDocumentUri, screen);
          syncPreviewSourceSelection(document, { scroll: false });
          logDuration(`updatePreview fragments ${sourceLabel}`, started);
          return;
        }
        fullRenderReason = `fragment-patch-failed:${patchResult.reason}`;
        outputChannel?.appendLine(`[render-invalidation] ${sourceLabel} fragment patch failed reason=${patchResult.reason}; full render required`);
      } else if (plan.kind === "fallback-full") {
        fullRenderReason = plan.reason;
        logPreviewUpdateTelemetry({
          sourceLabel,
          generationId,
          phase: "fallback-full",
          planKind: plan.kind,
          fragmentGroups: plan.actualFragmentGroups,
          expectedFragmentGroups: plan.expectedFragmentGroups,
          elapsedMs: Date.now() - started,
          parseMs,
          invalidationMs,
          fragmentRenderMs,
          reason: plan.reason
        });
        outputChannel?.appendLine(
          `[render-invalidation] ${sourceLabel} fragment generation mismatch expected=${plan.expectedFragmentGroups} actual=${plan.actualFragmentGroups}; full render required`
        );
      } else {
        fullRenderReason = plan.reason;
      }
    }

    const fullRenderStarted = Date.now();
    const fullHtml = renderPreviewHtml(screen, panel.webview, markerVisibility, extensionRootUri, sourceLabel, previewAutoUpdate, true, previewShowRepeatedContent);
    const fullRenderMs = Date.now() - fullRenderStarted;
    const fullPatchStarted = Date.now();
    const fullPatchResult = await commitPreviewHtml(panel, fullHtml, generationId, expectedDocumentUri);
    logPreviewUpdateTelemetry({
      sourceLabel,
      generationId,
      phase: "full-render",
      planKind: previousSource === undefined ? "full" : undefined,
      patchSuccess: fullPatchResult.success,
      patchReason: fullPatchResult.reason,
      elapsedMs: Date.now() - started,
      parseMs,
      patchMs: Date.now() - fullPatchStarted,
      webviewPatchMs: fullPatchResult.webviewPatchMs,
      fullRenderMs,
      reason: fullRenderReason
    });
    if (!fullPatchResult.success) {
      return;
    }
    previewSourceByUri.set(expectedDocumentUri, currentSource);
    rememberLastGoodPreview(expectedDocumentUri, screen);
    logDuration(`updatePreview screen ${sourceLabel}`, started);
  } catch (error) {
    if (!isCurrentPreviewGeneration(generationId, expectedDocumentUri)) {
      return;
    }
    const message = error instanceof Error ? error.message : String(error);
    panel.title = "MarkVSpec Preview";
    const errorHtml = renderPreviewErrorHtml(panel.webview, sourceLabel, message);
    if (!(await commitPreviewHtml(panel, errorHtml, generationId, expectedDocumentUri)).success) {
      return;
    }
    logDuration(`updatePreview error ${sourceLabel}`, started);
  }
}

async function commitPreviewHtml(
  panel: vscode.WebviewPanel,
  html: string,
  generationId: number,
  documentUri: string
): Promise<PreviewPatchResult> {
  if (!isCurrentPreviewGeneration(generationId, documentUri)) {
    return { success: false, reason: "stale-generation-before-post" };
  }
  panel.webview.html = html;
  return { success: true, reason: "direct-webview-html" };
}

function isCurrentPreviewGeneration(generationId: number, documentUri: string): boolean {
  return previewUpdateController.isCurrentGeneration({
    hasPreviewPanel: Boolean(previewPanel),
    currentDocumentUri: previewDocumentUri?.toString()
  }, generationId, documentUri);
}

function currentPreviewUpdateState(): { hasPreviewPanel: boolean; currentDocumentUri: string | undefined } {
  return {
    hasPreviewPanel: Boolean(previewPanel),
    currentDocumentUri: previewDocumentUri?.toString()
  };
}

function rememberLastGoodPreview(documentUri: string, screen: ScreenDocumentResult): void {
  if (hasPreviewParseErrorDiagnostics(screen.result)) {
    return;
  }
  lastGoodPreviewByUri.set(documentUri, screen);
}

function yieldToWebview(): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, 0));
}

function updateDiagnostics(document: vscode.TextDocument): void {
  diagnosticsController?.update(document);
}

function scheduleDiagnostics(document: vscode.TextDocument): void {
  diagnosticsController?.schedule(document);
}

function clearScheduledDiagnostics(document: vscode.TextDocument): void {
  diagnosticsController?.clear(document);
}

function isMarkVSpecDocument(document: vscode.TextDocument): boolean {
  return document.uri.scheme === "file" && (document.languageId === "markvspec" || document.fileName.endsWith(".vspec.md") || isMarkVSpecProjectDocument(document));
}

function isMarkVSpecProjectDocument(document: vscode.TextDocument): boolean {
  return document.uri.scheme === "file" && document.fileName.endsWith(".vspec.project.md");
}

export function formatMarkVSpecStructure(source: string): string {
  const hasTrailingNewline = /\r?\n$/.test(source);
  const lines = source.split(/\r?\n/);
  if (hasTrailingNewline) {
    lines.pop();
  }

  const chunks: Array<{ format: boolean; lines: string[] }> = [];
  let current: { format: boolean; lines: string[] } = { format: false, lines: [] };

  for (const line of lines) {
    const sectionKind = semanticSectionKind(line);
    if (sectionKind !== undefined) {
      if (current.lines.length > 0) {
        chunks.push(current);
      }
      current = { format: sectionKind, lines: [line] };
      continue;
    }

    if (/^##\s+/u.test(line) && !isSemanticSectionHeading(line)) {
      if (current.lines.length > 0) {
        chunks.push(current);
      }
      current = { format: false, lines: [line] };
      continue;
    }

    current.lines.push(line);
  }

  if (current.lines.length > 0) {
    chunks.push(current);
  }

  const formatted = joinFormattedChunks(chunks.map((chunk) => chunk.format ? formatSemanticSectionLines(chunk.lines) : chunk.lines.join("\n")));

  return hasTrailingNewline ? `${formatted}\n` : formatted;
}

function formatSemanticSectionLines(lines: string[]): string {
  const output: string[] = [];
  let pendingBlank = false;

  for (const rawLine of lines) {
    const line = rawLine.trimEnd();
    if (line.trim() === "") {
      pendingBlank = true;
      continue;
    }

    const previousLine = output[output.length - 1];
    const needsLeadingBlank = output.length > 0 && (
      /^#{2,4}\s+/u.test(line) ||
      /^-\s+(?:From|Effects|Otherwise)\s*$/u.test(line) ||
      /^-\s+Process(?:\s+[A-Za-z][A-Za-z0-9_-]*)?\s*:/u.test(line) ||
      (previousLine !== undefined && /^#{2,4}\s+/u.test(previousLine))
    );
    if (needsLeadingBlank && output[output.length - 1] !== "") {
      output.push("");
    } else if (pendingBlank && output.length > 0 && output[output.length - 1] !== "") {
      output.push("");
    }

    output.push(line);
    pendingBlank = false;
  }

  while (output.length > 1 && output[output.length - 1] === "") {
    output.pop();
  }

  return output.join("\n");
}

function joinFormattedChunks(chunks: string[]): string {
  return chunks.reduce((joined, chunk) => {
    if (!joined) {
      return chunk;
    }

    if (joined.endsWith("\n") || chunk.startsWith("\n")) {
      return `${joined}\n${chunk}`;
    }

    return `${joined}\n\n${chunk}`;
  }, "");
}

function semanticSectionKind(line: string): boolean | undefined {
  if (!/^##\s+/u.test(line)) {
    return undefined;
  }

  return isSemanticSectionHeading(line);
}

function isSemanticSectionHeading(line: string): boolean {
  const title = /^##\s+(.+?)\s*$/u.exec(line)?.[1];
  if (!title) {
    return false;
  }

  return title === "States" ||
    title === "Elements" ||
    title === "Actions" ||
    title === "Validations" ||
    title === "Field Validations" ||
    title === "Cross-field Validations" ||
    title === "Business Rules" ||
    title === "Error Codes" ||
    title === "Slots" ||
    /^Slot(?::\s*.+)?$/u.test(title) ||
    /^Layout(?::\s*.+)?$/u.test(title);
}

function escapeRegExpForPattern(value: string): string {
  return value.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}

function previewDocumentLabel(document: vscode.TextDocument): string {
  const relativePath = vscode.workspace.asRelativePath(document.uri, false);
  return relativePath === document.uri.fsPath ? basename(document.uri.fsPath) : relativePath;
}

function loadProjectFromDocument(document: vscode.TextDocument): MarkVSpecProjectLoadResult {
  const cached = getCachedProjectDocumentResult(document);
  if (cached) {
    return cached;
  }

  const result = loadMarkVSpecProject(document.getText(), {
    projectPath: document.uri.fsPath,
    workspaceRoot: workspaceRootForDocument(document),
    realpath: resolveFsRealPath,
    readFile: readProjectFile
  });
  const messages = resolveProjectRendererMessagesForDocument(document, result);
  projectRendererMessagesByResult.set(result, messages);
  setCachedProjectDocumentResult(document, result);
  return result;
}

export function loadScreenDocumentResult(document: vscode.TextDocument): ScreenDocumentResult {
  const cached = getCachedScreenDocumentResult(document);
  if (cached) {
    return cached;
  }

  const screen = parseMarkVSpec(document.getText());
  const workspaceRoot = workspaceRootForDocument(document);
  const documentReferencePaths = resolveDocumentReferencePaths(document.uri.fsPath, screen);
  documentReferencePathsByResult.set(screen, documentReferencePaths);
  const loadPartials = (result: MarkVSpecParseResult) => {
    const { partials, paths } = loadPartialPreviewsForScreen({
      sourcePath: document.uri.fsPath,
      result,
      referenceInfo: documentReferencePaths.partials,
      workspaceRoot,
      parseFile: parseProjectMarkVSpecFile,
      resolveRealPath: resolveFsRealPath
    });
    if (partials.size > 0) {
      enrichPartialReferenceInfo(documentReferencePaths.partials, partials);
      registerPartialPreviews(result, partials, paths);
    }
  };
  const templateRef = screen.screen.template;
  const templatePathReference = templateRef && screen.screen.templateSrc
    ? {
        path: resolveProjectPath(document.uri.fsPath, screen.screen.templateSrc),
        displayPath: screen.screen.templateSrc,
        expectedId: templateRef
      }
    : undefined;
  if (!templateRef || !templatePathReference) {
    if (templateRef) {
      updateDocumentReferenceInfo(documentReferencePaths.templates, templateRef, { status: "missing" });
    }
    loadPartials(screen);
    const loaded = screenDocumentResult(document, screen);
    setCachedScreenDocumentResult(document, loaded);
    return loaded;
  }

  if (!isProjectReferenceAllowed(templatePathReference.path, workspaceRoot, resolveFsRealPath)) {
    updateDocumentReferenceInfo(documentReferencePaths.templates, templateRef, { status: "outside workspace" });
    screen.diagnostics.push({
      severity: "error",
      message: `Template file is outside the workspace: ${templatePathReference.displayPath}.`,
      line: 1
    });
    loadPartials(screen);
    const loaded = screenDocumentResult(document, screen);
    setCachedScreenDocumentResult(document, loaded);
    return loaded;
  }

  const template = parseProjectMarkVSpecFile(templatePathReference.path);
  if (!template) {
    updateDocumentReferenceInfo(documentReferencePaths.templates, templateRef, { status: "missing" });
    screen.diagnostics.push({
      severity: "error",
      message: `Template file not found: ${templatePathReference.displayPath}.`,
      line: 1
    });
    loadPartials(screen);
    const loaded = screenDocumentResult(document, screen);
    setCachedScreenDocumentResult(document, loaded);
    return loaded;
  }

  if (templatePathReference.expectedId && template.screen.id !== templatePathReference.expectedId) {
    updateDocumentReferenceInfo(documentReferencePaths.templates, templateRef, {
      title: template.screen.title,
      status: "id mismatch"
    });
    screen.diagnostics.push(...template.diagnostics, {
      severity: "error",
      message: `Template reference ${templatePathReference.expectedId} points to file with template ID ${template.screen.id ?? "missing"}.`,
      line: 1
    });
    loadPartials(screen);
    const loaded = screenDocumentResult(document, screen);
    setCachedScreenDocumentResult(document, loaded);
    return loaded;
  }
  if (template.screen.type !== "template") {
    updateDocumentReferenceInfo(documentReferencePaths.templates, templateRef, {
      title: template.screen.title,
      status: "wrong type"
    });
    screen.diagnostics.push(...template.diagnostics, {
      severity: "error",
      message: `Template path ${templatePathReference.displayPath} points to a non-template document.`,
      line: 1
    });
    loadPartials(screen);
    const loaded = screenDocumentResult(document, screen);
    setCachedScreenDocumentResult(document, loaded);
    return loaded;
  }

  const composed = composeMarkVSpecTemplate(template, screen, templatePathReference.path, document.uri.fsPath);
  updateDocumentReferenceInfo(documentReferencePaths.templates, templateRef, {
    title: template.screen.title,
    status: "loaded"
  });
  documentReferencePathsByResult.set(composed, documentReferencePaths);
  loadPartials(composed);
  const loaded = {
    result: composed,
    documentResult: screen,
    messages: resolveRendererMessagesForDocument(document, composed)
  };
  rendererMessagesByResult.set(composed, loaded.messages);
  rendererMessagesByResult.set(screen, loaded.messages);
  setCachedScreenDocumentResult(document, loaded);
  return loaded;
}

function screenDocumentResult(document: vscode.TextDocument, result: ReturnType<typeof parseMarkVSpec>, focus?: FocusScope): ScreenDocumentResult {
  const messages = resolveRendererMessagesForDocument(document, result);
  rendererMessagesByResult.set(result, messages);
  return { result, focus, messages };
}

function workspaceRootForDocument(document: vscode.TextDocument): string | undefined {
  return typeof vscode.workspace.getWorkspaceFolder === "function"
    ? vscode.workspace.getWorkspaceFolder(document.uri)?.uri.fsPath
    : undefined;
}

function workspaceRootForUri(uri: vscode.Uri): string | undefined {
  return typeof vscode.workspace.getWorkspaceFolder === "function"
    ? vscode.workspace.getWorkspaceFolder(uri)?.uri.fsPath
    : undefined;
}

function isWorkspaceTrusted(): boolean {
  return typeof vscode.workspace.isTrusted === "boolean" ? vscode.workspace.isTrusted : true;
}

function resolveFsRealPath(path: string): string | undefined {
  try {
    return realpathSync.native(path);
  } catch {
    return undefined;
  }
}

function resolveRendererMessagesForDocument(document: vscode.TextDocument, result: ReturnType<typeof parseMarkVSpec>): RendererMessages {
  const resolved = resolveRendererMessages({
    locale: result.screen.locale,
    sourcePath: document.uri.fsPath,
    frontMatterPath: result.screen.frontMatter["messages"],
    workspaceRoot: workspaceRootForDocument(document)
  });
  result.diagnostics.push(...resolved.diagnostics.map((diagnostic) => ({
    severity: diagnostic.severity,
    message: diagnostic.message,
    line: 1
  })));
  return resolved.messages;
}

function resolveProjectRendererMessagesForDocument(document: vscode.TextDocument, result: MarkVSpecProjectLoadResult): RendererMessages {
  const resolved = resolveRendererMessages({
    locale: result.project.project.frontMatter["locale"],
    sourcePath: document.uri.fsPath,
    frontMatterPath: result.project.project.frontMatter["messages"],
    workspaceRoot: workspaceRootForDocument(document)
  });
  result.diagnostics.push(...resolved.diagnostics.map((diagnostic) => ({
    severity: diagnostic.severity,
    message: diagnostic.message,
    line: 1
  })));
  return resolved.messages;
}

function resolveDocumentReferencePaths(
  screenPath: string,
  result: ReturnType<typeof parseMarkVSpec>
): { templates: Map<string, DocumentReferenceInfo>; partials: Map<string, DocumentReferenceInfo> } {
  const templates = new Map<string, DocumentReferenceInfo>();
  if (result.screen.template && result.screen.templateSrc) {
    templates.set(result.screen.template, {
      path: resolveProjectPath(screenPath, result.screen.templateSrc),
      displayPath: result.screen.templateSrc
    });
  }
  return {
    templates,
    partials: new Map(Object.entries(result.screen.references.partials).map(([referenceId, path]) => [referenceId, {
      path: resolveProjectPath(screenPath, path),
      displayPath: path
    } satisfies DocumentReferenceInfo]))
  };
}

function readProjectFile(path: string): string | undefined {
  return readProjectFileWithFingerprint(path)?.source;
}

function readProjectFileWithFingerprint(path: string): { source: string; fingerprint: string } | undefined {
  const normalizedPath = path.replace(/\\/gu, "/");
  const openDocument = vscode.workspace.textDocuments?.find((document) => document.uri.scheme === "file" && document.uri.fsPath.replace(/\\/gu, "/") === normalizedPath);
  if (openDocument) {
    return {
      source: openDocument.getText(),
      fingerprint: `open:${openDocument.uri.toString()}:${openDocument.version}`
    };
  }

  if (!existsSync(path)) {
    return undefined;
  }

  const stat = statSync(path);
  const fingerprint = `file:${stat.mtimeMs}:${stat.size}`;
  const cached = projectFileContentCache.get(normalizedPath);
  if (cached?.fingerprint === fingerprint) {
    return cached;
  }

  const source = readFileSync(path, "utf8");
  const entry = { source, fingerprint };
  projectFileContentCache.set(normalizedPath, entry);
  return entry;
}

function parseProjectMarkVSpecFile(path: string): ReturnType<typeof parseMarkVSpec> | undefined {
  const normalizedPath = path.replace(/\\/gu, "/");
  const file = readProjectFileWithFingerprint(path);
  if (!file) {
    return undefined;
  }

  const cached = parsedProjectFileCache.get(normalizedPath);
  if (cached?.fingerprint === file.fingerprint) {
    return cached.result;
  }

  const result = parseMarkVSpec(file.source);
  parsedProjectFileCache.set(normalizedPath, { fingerprint: file.fingerprint, result });
  return result;
}

function documentCacheKey(document: vscode.TextDocument): string | undefined {
  return typeof document.version === "number" ? `${document.uri.toString()}@${document.version}` : undefined;
}

function getCachedScreenDocumentResult(document: vscode.TextDocument): ScreenDocumentResult | undefined {
  const key = documentCacheKey(document);
  return key ? screenDocumentResultCache.get(key) : undefined;
}

function setCachedScreenDocumentResult(document: vscode.TextDocument, result: ScreenDocumentResult): void {
  const key = documentCacheKey(document);
  if (key) {
    screenDocumentResultCache.set(key, result);
  }
}

function getCachedProjectDocumentResult(document: vscode.TextDocument): MarkVSpecProjectLoadResult | undefined {
  const key = documentCacheKey(document);
  return key ? projectDocumentResultCache.get(key) : undefined;
}

function setCachedProjectDocumentResult(document: vscode.TextDocument, result: MarkVSpecProjectLoadResult): void {
  const key = documentCacheKey(document);
  if (key) {
    projectDocumentResultCache.set(key, result);
  }
}

function invalidateDocumentCaches(document?: vscode.TextDocument): void {
  screenDocumentResultCache.clear();
  projectDocumentResultCache.clear();

  if (!document) {
    projectFileContentCache.clear();
    parsedProjectFileCache.clear();
    return;
  }

  const normalizedPath = document.uri.fsPath.replace(/\\/gu, "/");
  projectFileContentCache.delete(normalizedPath);
  parsedProjectFileCache.delete(normalizedPath);
}

function logDuration(label: string, started: number): void {
  outputChannel?.appendLine(`[perf] ${label}: ${Date.now() - started}ms`);
}

function logRenderInvalidation(sourceLabel: string, previousSource: string, currentSource: string): void {
  const invalidation = computeMarkVSpecRenderInvalidation(previousSource, currentSource);
  logRenderInvalidationResult(sourceLabel, invalidation);
}

function logRenderInvalidationResult(sourceLabel: string, invalidation: ReturnType<typeof computeMarkVSpecRenderInvalidation>): void {
  outputChannel?.appendLine(
    [
      `[render-invalidation] ${sourceLabel}`,
      `sections=${formatLogList(invalidation.changedSectionIds)}`,
      `renderKeys=${formatLogList(invalidation.impactedRenderKeys)}`,
      `wireframeKeys=${formatLogList(invalidation.wireframeRenderKeys)}`,
      `documentKeys=${formatLogList(invalidation.previewDocumentRenderKeys)}`,
      `diagnosticsKeys=${formatLogList(invalidation.diagnosticsRenderKeys)}`,
      `diagnosticsMayChange=${invalidation.diagnosticsMayChange}`,
      `fullRender=${invalidation.requiresFullRender}`
    ].join(" ")
  );
}

interface PreviewFragmentUpdate {
  renderKey: string;
  html: string[];
}

export interface PreviewUpdateTelemetry {
  sourceLabel: string;
  generationId: number;
  phase: "plan" | "fragment-patch" | "full-render" | "fallback-full" | "noop";
  planKind?: PreviewUpdatePlan["kind"];
  fragmentGroups?: number;
  expectedFragmentGroups?: number;
  patchSuccess?: boolean;
  patchReason?: string;
  elapsedMs?: number;
  parseMs?: number;
  invalidationMs?: number;
  fragmentRenderMs?: number;
  patchMs?: number;
  webviewPatchMs?: number;
  fullRenderMs?: number;
  reason?: string;
}

type PreviewDesignFragmentRenderer = (context: {
  result: ReturnType<typeof parseMarkVSpec>;
  documentResult?: ReturnType<typeof parseMarkVSpec>;
  focus: FocusScope | undefined;
  renderKey: string;
}) => string[];

const previewDesignFragmentRenderers = new Map<string, PreviewDesignFragmentRenderer>([
  ["elements:list", ({ result, documentResult, focus, renderKey }) => {
    const scope = buildDocumentScope(result, focus, documentResult);
    return extractRenderKeyFragments(renderViewportStateScreensSpec(scope), renderKey);
  }],
  ["form-groups:list", ({ result, documentResult, focus, renderKey }) => {
    const scope = buildDocumentScope(result, focus, documentResult);
    return extractRenderKeyFragments(renderFormGroupsSpec(scope.specResult, scope.sourceResult), renderKey);
  }],
  ["layouts:list", ({ result, documentResult, focus, renderKey }) => {
    const scope = buildDocumentScope(result, focus, documentResult);
    return extractRenderKeyFragments(renderViewportStateScreensSpec(scope), renderKey);
  }]
]);

type RenderInvalidationSummary = Pick<
  ReturnType<typeof computeMarkVSpecRenderInvalidation>,
  "requiresFullRender" | "wireframeRenderKeys" | "previewDocumentRenderKeys"
> & {
  diagnosticsMayChange?: boolean;
};

export type PreviewUpdatePlan =
  | { kind: "full"; reason: "no-previous-source" | "requires-full-render" | "diagnostics-may-change" }
  | { kind: "noop"; reason: "unchanged-source" | "no-render-keys" }
  | { kind: "fragment"; expectedFragmentGroups: number }
  | { kind: "fallback-full"; reason: "fragment-generation-mismatch"; expectedFragmentGroups: number; actualFragmentGroups: number };

export function buildPreviewUpdatePlan(input: {
  hasPreviousSource: boolean;
  invalidation?: RenderInvalidationSummary;
  fragmentGroupCount?: number;
  sourceUnchanged?: boolean;
}): PreviewUpdatePlan {
  if (input.sourceUnchanged && input.hasPreviousSource) {
    return { kind: "noop", reason: "unchanged-source" };
  }
  if (!input.hasPreviousSource || !input.invalidation) {
    return { kind: "full", reason: "no-previous-source" };
  }
  if (input.invalidation.requiresFullRender) {
    return { kind: "full", reason: "requires-full-render" };
  }
  if (input.invalidation.diagnosticsMayChange) {
    return { kind: "full", reason: "diagnostics-may-change" };
  }

  const expectedFragmentGroups = input.invalidation.wireframeRenderKeys.length + input.invalidation.previewDocumentRenderKeys.length;
  const actualFragmentGroups = input.fragmentGroupCount ?? 0;
  if (expectedFragmentGroups === 0 && actualFragmentGroups === 0) {
    return { kind: "noop", reason: "no-render-keys" };
  }
  if (actualFragmentGroups > 0 && actualFragmentGroups === expectedFragmentGroups) {
    return { kind: "fragment", expectedFragmentGroups };
  }

  return {
    kind: "fallback-full",
    reason: "fragment-generation-mismatch",
    expectedFragmentGroups,
    actualFragmentGroups
  };
}

export function formatPreviewUpdateTelemetry(input: PreviewUpdateTelemetry): string {
  const parts = [
    `[preview-update] ${input.sourceLabel}`,
    `generation=${input.generationId}`,
    `phase=${input.phase}`
  ];
  if (input.planKind) {
    parts.push(`plan=${input.planKind}`);
  }
  if (input.fragmentGroups !== undefined) {
    parts.push(`fragments=${input.fragmentGroups}`);
  }
  if (input.expectedFragmentGroups !== undefined) {
    parts.push(`expectedFragments=${input.expectedFragmentGroups}`);
  }
  if (input.patchSuccess !== undefined) {
    parts.push(`patchSuccess=${input.patchSuccess}`);
  }
  if (input.patchReason) {
    parts.push(`patchReason=${input.patchReason}`);
  }
  if (input.reason) {
    parts.push(`reason=${input.reason}`);
  }
  for (const [key, value] of [
    ["elapsedMs", input.elapsedMs],
    ["parseMs", input.parseMs],
    ["invalidationMs", input.invalidationMs],
    ["fragmentRenderMs", input.fragmentRenderMs],
    ["patchMs", input.patchMs],
    ["webviewPatchMs", input.webviewPatchMs],
    ["fullRenderMs", input.fullRenderMs]
  ] as const) {
    if (value !== undefined) {
      parts.push(`${key}=${value}`);
    }
  }
  return parts.join(" ");
}

function logPreviewUpdateTelemetry(input: PreviewUpdateTelemetry): void {
  outputChannel?.appendLine(formatPreviewUpdateTelemetry(input));
}

export function renderPreviewFragmentUpdates(
  screen: ReturnType<typeof parseMarkVSpec> | ScreenDocumentResult,
  invalidation: Pick<ReturnType<typeof computeMarkVSpecRenderInvalidation>, "wireframeRenderKeys" | "previewDocumentRenderKeys">
): PreviewFragmentUpdate[] {
  const { result, focus } = normalizeScreenDocumentResult(screen);
  // An enclosing template can introduce repeats absent from the edited source.
  // A definition-only fragment cannot replace each of its distinct placements.
  if (result.layoutGroups.some((layout) => layout.repeat !== undefined) ||
    result.slotContents.some((slot) => slot.layoutGroups.some((layout) => layout.repeat !== undefined))) {
    return [];
  }
  const documentResult = "documentResult" in screen ? screen.documentResult : undefined;
  const scope = buildDocumentScope(result, focus, documentResult);
  const wireframeHtml = renderViewportStateScreensSpec(scope);
  const wireframeFragments = invalidation.wireframeRenderKeys
    .map((renderKey) => ({
      renderKey,
      html: extractRenderKeyFragments(wireframeHtml, renderKey)
    }))
    .filter((fragment) => fragment.html.length > 0);
  const documentFragments = invalidation.previewDocumentRenderKeys
    .map((renderKey) => ({
      renderKey,
      html: renderPreviewDesignKeyFragments(result, documentResult, focus, renderKey)
    }))
    .filter((fragment) => fragment.html.length > 0);
  return [...wireframeFragments, ...documentFragments];
}

function renderPreviewDesignKeyFragments(
  result: ReturnType<typeof parseMarkVSpec>,
  documentResult: ReturnType<typeof parseMarkVSpec> | undefined,
  focus: FocusScope | undefined,
  renderKey: string
): string[] {
  return previewDesignFragmentRenderers.get(renderKey)?.({ result, documentResult, focus, renderKey }) ?? [];
}

export function extractRenderKeyFragments(html: string, renderKey: string): string[] {
  const fragments: string[] = [];
  const attribute = `data-mm-render-key="${escapeHtml(renderKey)}"`;
  let searchFrom = 0;

  while (searchFrom < html.length) {
    const attributeIndex = html.indexOf(attribute, searchFrom);
    if (attributeIndex === -1) {
      break;
    }

    const start = html.lastIndexOf("<", attributeIndex);
    if (start === -1 || html.startsWith("<!--", start)) {
      searchFrom = attributeIndex + attribute.length;
      continue;
    }

    const tagMatch = /^<([a-z][a-z0-9-]*)\b/iu.exec(html.slice(start));
    if (!tagMatch) {
      searchFrom = attributeIndex + attribute.length;
      continue;
    }

    const end = findElementHtmlEnd(html, start, tagMatch[1].toLowerCase());
    if (end === -1) {
      searchFrom = attributeIndex + attribute.length;
      continue;
    }

    fragments.push(html.slice(start, end));
    searchFrom = end;
  }

  return fragments;
}

function findElementHtmlEnd(html: string, start: number, tagName: string): number {
  const tagPattern = new RegExp(`<\\/?${escapeRegExpForPattern(tagName)}\\b[^>]*>`, "giu");
  tagPattern.lastIndex = start;
  let depth = 0;
  let match: RegExpExecArray | null;
  while ((match = tagPattern.exec(html)) !== null) {
    const token = match[0];
    const isClosing = token.startsWith("</");
    const isSelfClosing = /\/>\s*$/u.test(token);
    if (isClosing) {
      depth -= 1;
      if (depth === 0) {
        return tagPattern.lastIndex;
      }
      continue;
    }

    if (!isSelfClosing) {
      depth += 1;
    }
  }

  return -1;
}

async function postPreviewFragmentUpdate(panel: vscode.WebviewPanel, fragments: PreviewFragmentUpdate[], generationId: number): Promise<PreviewPatchResult> {
  return previewUpdateController.postFragmentUpdate(panel.webview, fragments, generationId);
}

function resolvePendingFragmentUpdates(success: boolean): void {
  previewUpdateController.resolvePendingFragmentUpdates(success);
}

function formatLogList(values: string[]): string {
  return values.length > 0 ? values.join(",") : "-";
}

export function renderPreviewHtml(
  screen: ReturnType<typeof parseMarkVSpec> | ScreenDocumentResult,
  webview: vscode.Webview,
  visibleMarkers: { layout: boolean; element: boolean; action: boolean },
  extensionUri: vscode.Uri | undefined,
  sourceLabel?: string,
  autoUpdate = PREVIEW_AUTO_UPDATE_DEFAULT,
  interactiveControls = true,
  showRepeatedContent = false,
  staleDiagnosticsResult?: ReturnType<typeof parseMarkVSpec>
): string {
  return renderScreenPreviewHtml(screen, {
    target: "webview",
    visibleMarkers,
    sourceLabel,
    autoUpdate,
    interactiveControls,
    showRepeatedContent,
    staleDiagnosticsResult,
    nonce: createNonce(),
    cspSource: webview.cspSource,
    mermaidScriptUri: extensionUri ? String(mermaidScriptWebviewUri(webview, extensionUri)) : undefined
  });
}

function renderScreenPreviewHtml(
  screen: ReturnType<typeof parseMarkVSpec> | ScreenDocumentResult,
  options: ScreenPreviewHtmlOptions
): string {
  const { result, focus } = normalizeScreenDocumentResult(screen);
  const documentResult = "documentResult" in screen ? screen.documentResult : undefined;
  const messages = "messages" in screen && screen.messages ? screen.messages : rendererMessagesForResult(result);
  rendererMessagesByResult.set(result, messages);
  if (documentResult) {
    rendererMessagesByResult.set(documentResult, messages);
  }
  const document = renderDesignDocumentHtml(result, "", { focus, messages, documentResult, processSourceLinks: options.target === "webview" });
  const previewDiagnostics = previewDiagnosticsForResult(options.staleDiagnosticsResult ?? result);
  const title = result.screen.title ?? result.screen.id ?? "Untitled MarkVSpec Screen";
  const resolvedLocale = resolveLocale(result.screen.locale);
  const clientMessages = previewClientMessages(messages);
  const nonce = options.nonce ?? createNonce();
  const scriptNonce = options.target === "webview" ? ` nonce="${nonce}"` : "";
  const cspMeta = options.target === "webview" && options.cspSource
    ? `<meta http-equiv="Content-Security-Policy" content="default-src 'none'; img-src ${options.cspSource}; style-src ${options.cspSource} 'unsafe-inline'; script-src 'nonce-${nonce}' ${options.cspSource};">`
    : "";
  const mermaidScriptTag = renderPreviewMermaidScriptTag(options, scriptNonce);
  const parseErrorPlaceholder = renderPreviewParseErrorPlaceholder(result);
  const staleOverlay = options.staleDiagnosticsResult
    ? renderPreviewStaleOverlay(options.staleDiagnosticsResult)
    : "";

  return `<!doctype html>
<html lang="${escapeHtml(resolvedLocale)}">
  <head>
    <meta charset="utf-8">
    ${cspMeta}
    <meta name="viewport" content="width=device-width, initial-scale=1">
    <title>${escapeHtml(title)}</title>
    <style>
${renderScreenPreviewStyles()}
body.hide-marker-action .mm-template-action,body.hide-marker-element .mm-template-element{display:none}
body.hide-marker-element.hide-marker-action .mm-template-caption,
body.hide-marker-element .mm-template-caption:not(:has(.mm-template-action)){display:none!important}
${documentDesignCss(options.target === "webview", result.screen.id)}
    </style>
  </head>
  <body class="${previewBodyClasses(options.visibleMarkers, options.showRepeatedContent)}">
    <header class="toolbar">
      <div class="toolbar-controls">
        <div class="control-group marker-actions" role="group" aria-label="${escapeHtml(messages.markerVisibility)}">
          <span class="control-label">${escapeHtml(messages.markers)}</span>
          <span class="segmented">
          ${renderMarkerToggle("layout", messages.layout, options.visibleMarkers.layout, messages)}
          ${renderMarkerToggle("element", messages.element, options.visibleMarkers.element, messages)}
          ${renderMarkerToggle("action", messages.action, options.visibleMarkers.action, messages)}
          </span>
        </div>
        <div class="control-group repeated-actions" role="group" aria-label="${escapeHtml(messages.showRepeatedContent)}">
          <label class="switch-control" title="${escapeHtml(messages.showRepeatedContent)}">
            <input type="checkbox" data-repeated-toggle role="switch" aria-label="${escapeHtml(messages.showRepeatedContent)}" ${options.showRepeatedContent ? "checked" : ""}>
            <span>${escapeHtml(messages.showRepeatedContent)}</span>
          </label>
        </div>
        ${options.interactiveControls ? renderPreviewUpdateControls(messages, options.autoUpdate) : ""}
        ${renderPreviewDiagnosticsSummary(previewDiagnostics, messages)}
      </div>
    </header>
    <button class="toc-toggle" type="button" aria-label="${escapeHtml(messages.toggleContents)}" aria-expanded="true" title="${escapeHtml(messages.toggleContents)}" data-toc-toggle>
      <span class="toc-toggle-bars" aria-hidden="true"></span>
    </button>
    <main class="content">
      ${staleOverlay}
      ${parseErrorPlaceholder}
      <section class="preview">${document}</section>
    </main>
    ${renderPreviewPrintWireframeOverrideStyle({ includePartialPreviewClamp: true })}
    <nav class="toc" aria-label="${escapeHtml(messages.contents)}">
      <div class="toc-title">${escapeHtml(messages.contents)}</div>
      ${renderTableOfContentsList(messages)}
    </nav>
      ${mermaidScriptTag}
    <script${scriptNonce}>
      ${wireframePrintScript()}
      ${renderPreviewClientScript({
        target: options.target,
        messages: clientMessages,
        diagnostics: previewDiagnostics,
        sourceLabel: options.sourceLabel,
        defaultPositionKey: "__markvspec-preview__",
        mermaidRenderIdPrefix: "markvspec-mermaid-",
        updateTimeoutMs: PREVIEW_WEBVIEW_UPDATE_TIMEOUT_MS
      })}
    </script>
  </body>
</html>`;
}


export function renderStandaloneHtml(
  screen: ReturnType<typeof parseMarkVSpec> | ScreenDocumentResult,
  mermaidScript: string | undefined,
  sourceLabel?: string
): string {
  return renderScreenPreviewHtml(screen, {
    target: "standalone",
    visibleMarkers: { layout: true, element: true, action: true },
    sourceLabel,
    autoUpdate: true,
    interactiveControls: false,
    showRepeatedContent: false,
    mermaidScript
  });
}

function normalizeScreenDocumentResult(screen: ReturnType<typeof parseMarkVSpec> | ScreenDocumentResult): ScreenDocumentResult {
  return "result" in screen ? screen : { result: screen };
}

function previewDiagnosticsForResult(result: ReturnType<typeof parseMarkVSpec>): PreviewDiagnosticItem[] {
  return result.diagnostics.map((diagnostic) => {
    const foreign = diagnostic.sourcePath && diagnostic.sourcePath !== scenarioDocumentPath(result);
    const target = diagnostic.line && !foreign ? sourceAnchorTargetForLine(result, diagnostic.line) : undefined;
    return {
      severity: diagnostic.severity,
      message: renderDiagnosticMessageForLocale(diagnostic, result.screen.locale),
      line: diagnostic.line,
      sourceAnchor: target?.sourceAnchor,
      sourceKind: target?.kind,
      sourceId: target?.id
    };
  });
}

function renderPreviewDiagnosticsSummary(diagnostics: readonly PreviewDiagnosticItem[], messages: RendererMessages): string {
  if (diagnostics.length === 0) {
    return "";
  }
  const counts = {
    error: diagnostics.filter((diagnostic) => diagnostic.severity === "error").length,
    warning: diagnostics.filter((diagnostic) => diagnostic.severity === "warning").length,
    info: diagnostics.filter((diagnostic) => diagnostic.severity === "info").length
  };
  const affectedCounts = {
    error: diagnostics.filter((diagnostic) => diagnostic.severity === "error" && diagnostic.sourceAnchor).length,
    warning: diagnostics.filter((diagnostic) => diagnostic.severity === "warning" && diagnostic.sourceAnchor).length,
    info: diagnostics.filter((diagnostic) => diagnostic.severity === "info" && diagnostic.sourceAnchor).length
  };
  const severities: MarkVSpecDiagnosticSeverity[] = ["error", "warning", "info"];
  return `
        <div class="control-group diagnostic-summary" role="group" aria-label="${escapeHtml(messages.diagnostics)}" data-mm-diagnostic-summary>
          <span class="control-label">${escapeHtml(messages.diagnostics)}</span>
          <span class="diagnostic-total">${diagnostics.length}</span>
          <span class="diagnostic-severities">
          ${severities
            .filter((severity) => counts[severity] > 0)
            .map((severity) => renderPreviewDiagnosticSeverityButton(severity, counts[severity], affectedCounts[severity]))
            .join("")}
          </span>
        </div>`;
}

function renderPreviewDiagnosticSeverityButton(severity: MarkVSpecDiagnosticSeverity, count: number, affectedCount: number): string {
  const icon = severity === "error" ? "circle-x" : severity === "warning" ? "triangle-alert" : "info";
  const label = `${severity}: ${count}`;
  return `<button class="diagnostic-severity-pill diagnostic-severity-pill-${severity}" type="button" data-mm-diagnostic-summary-severity="${severity}" ${affectedCount === 0 ? "disabled" : ""} title="${escapeHtml(label)}">${renderPreviewIcon(icon)}<span>${escapeHtml(String(count))}</span></button>`;
}

function renderPreviewParseErrorPlaceholder(result: ReturnType<typeof parseMarkVSpec>): string {
  const diagnostics = result.diagnostics.filter((diagnostic) => isPreviewParseErrorDiagnostic(diagnostic));
  if (diagnostics.length === 0) {
    return "";
  }
  const isJapanese = resolveLocale(result.screen.locale) === "ja";
  const title = isJapanese ? "プレビューを生成する前にソース修正が必要です" : "Fix source errors to complete the preview";
  const message = isJapanese
    ? "Front Matter または基本メタデータにエラーがあります。描画可能な範囲は下に表示し、診断は Problems とこの preview に表示します。"
    : "Front Matter or basic metadata has errors. Renderable content remains below, with diagnostics shown in Problems and this preview.";
  return `
      <section class="preview-error-placeholder" data-preview-error-placeholder aria-live="polite">
        <div class="preview-error-placeholder-title">${escapeHtml(title)}</div>
        <p>${escapeHtml(message)}</p>
        <ul>
          ${diagnostics.map((diagnostic) => renderPreviewParseErrorItem(diagnostic, result.screen.locale)).join("")}
        </ul>
      </section>`;
}

function renderPreviewStaleOverlay(result: ReturnType<typeof parseMarkVSpec>): string {
  const diagnostics = result.diagnostics.filter((diagnostic) => diagnostic.severity === "error");
  const isJapanese = resolveLocale(result.screen.locale) === "ja";
  const title = isJapanese ? "直前の正常なプレビューを表示しています" : "Showing the last valid preview";
  const message = isJapanese
    ? "現在のソースにはエラーがあります。下の preview は現在のソースと一致していない可能性があります。"
    : "The current source has errors. The preview below may not match the current source.";
  return `
      <section class="preview-stale-overlay" data-preview-stale-overlay aria-live="polite">
        <div class="preview-stale-overlay-title">${escapeHtml(title)}</div>
        <p>${escapeHtml(message)}</p>
        ${diagnostics.length > 0 ? `<ul>${diagnostics.map((diagnostic) => renderPreviewParseErrorItem(diagnostic, result.screen.locale)).join("")}</ul>` : ""}
      </section>`;
}

function renderPreviewParseErrorItem(diagnostic: ReturnType<typeof parseMarkVSpec>["diagnostics"][number], locale: string | undefined): string {
  const line = diagnostic.line;
  const lineText = line ? `Line ${line}` : "Source";
  const lineControl = line
    ? `<button type="button" class="preview-error-source-link" data-mm-diagnostic-line="${line}">${escapeHtml(lineText)}</button>`
    : `<span class="preview-error-source-line">${escapeHtml(lineText)}</span>`;
  return `<li>${lineControl}<span class="preview-error-message">${escapeHtml(renderDiagnosticMessageForLocale(diagnostic, locale))}</span></li>`;
}

function hasPreviewParseErrorDiagnostics(result: ReturnType<typeof parseMarkVSpec>): boolean {
  return result.diagnostics.some((diagnostic) => isPreviewParseErrorDiagnostic(diagnostic));
}

function isPreviewParseErrorDiagnostic(diagnostic: ReturnType<typeof parseMarkVSpec>["diagnostics"][number]): boolean {
  if (diagnostic.severity !== "error") {
    return false;
  }
  return diagnostic.code?.startsWith("frontMatter.") === true ||
    diagnostic.message === "Unclosed YAML Front Matter." ||
    diagnostic.message.startsWith("Invalid YAML Front Matter:");
}


export function renderProjectPreviewHtml(
  project: MarkVSpecProjectLoadResult,
  webview: vscode.Webview,
  extensionUri: vscode.Uri | undefined,
  sourceLabel?: string,
  autoUpdate = PREVIEW_AUTO_UPDATE_DEFAULT,
  interactiveControls = true
): string {
  return renderProjectPreviewHtmlDocument(project, {
    target: "webview",
    sourceLabel,
    autoUpdate,
    interactiveControls,
    nonce: createNonce(),
    cspSource: webview.cspSource,
    mermaidScriptUri: extensionUri ? String(mermaidScriptWebviewUri(webview, extensionUri)) : undefined
  });
}

function renderProjectPreviewHtmlDocument(
  project: MarkVSpecProjectLoadResult,
  options: ProjectPreviewHtmlOptions
): string {
  const messages = projectRendererMessagesForResult(project);
  const resolvedLocale = resolveLocale(project.project.project.frontMatter["locale"]);
  const nonce = options.nonce ?? createNonce();
  const title = project.project.project.title ?? project.project.project.id ?? "Untitled MarkVSpec Project";
  const clientMessages = previewClientMessages(messages);
  const metaItems = [options.sourceLabel].filter((item): item is string => Boolean(item)).map((item) => `<span class="meta-item">${escapeHtml(item)}</span>`);
  const document = renderProjectDesignDocumentHtml(project, messages);
  const scriptNonce = options.target === "webview" ? ` nonce="${nonce}"` : "";
  const cspMeta = options.target === "webview" && options.cspSource
    ? `<meta http-equiv="Content-Security-Policy" content="default-src 'none'; img-src ${options.cspSource}; style-src ${options.cspSource} 'unsafe-inline'; script-src 'nonce-${nonce}' ${options.cspSource};">`
    : "";
  const mermaidScriptTag = renderPreviewMermaidScriptTag(options, scriptNonce);

  return `<!doctype html>
<html lang="${escapeHtml(resolvedLocale)}">
  <head>
    <meta charset="utf-8">
    ${cspMeta}
    <meta name="viewport" content="width=device-width, initial-scale=1">
    <title>${escapeHtml(title)}</title>
    <style>
${renderProjectPreviewStyles()}
${documentDesignCss(options.target === "webview", project.project.project.id)}
    </style>
  </head>
  <body>
    <header class="toolbar">
      <div>
        <div class="title">${escapeHtml(title)}</div>
        <div class="meta">${metaItems.join("")}</div>
      </div>
      ${options.interactiveControls ? `<div class="toolbar-controls">
        ${renderPreviewUpdateControls(messages, options.autoUpdate)}
      </div>` : ""}
    </header>
    <button class="toc-toggle" type="button" aria-label="${escapeHtml(messages.toggleContents)}" aria-expanded="true" title="${escapeHtml(messages.toggleContents)}" data-toc-toggle>
      <span class="toc-toggle-bars" aria-hidden="true"></span>
    </button>
    <main class="content">${document}</main>
    ${renderPreviewPrintWireframeOverrideStyle()}
    <nav class="toc" aria-label="${escapeHtml(messages.contents)}">
      <div class="toc-title">${escapeHtml(messages.contents)}</div>
      ${renderTableOfContentsList(messages)}
    </nav>
    ${mermaidScriptTag}
    <script${scriptNonce}>
      ${wireframePrintScript()}
      ${renderPreviewClientScript({
        target: options.target,
        messages: clientMessages,
        sourceLabel: options.sourceLabel,
        defaultPositionKey: "__markvspec-project-preview__",
        mermaidRenderIdPrefix: "markvspec-project-mermaid-",
        updateTimeoutMs: PREVIEW_WEBVIEW_UPDATE_TIMEOUT_MS
      })}
    </script>
  </body>
</html>`;
}

export function renderStandaloneProjectHtml(
  project: MarkVSpecProjectLoadResult,
  mermaidScript: string | undefined,
  sourceLabel?: string
): string {
  return renderProjectPreviewHtmlDocument(project, {
    target: "standalone",
    sourceLabel,
    autoUpdate: true,
    interactiveControls: false,
    mermaidScript
  });
}

function readMermaidScript(extensionUri: vscode.Uri | undefined): string | undefined {
  return extensionUri ? readMermaidScriptFromExtension(extensionUri) : undefined;
}

function renderMarkerToggle(category: "layout" | "element" | "action", labelText: string, pressed: boolean, messages: RendererMessages): string {
  return `<button type="button" data-marker-toggle="${category}" aria-pressed="${pressed ? "true" : "false"}" title="${escapeHtml(`${messages.toggleMarker}: ${labelText}`)}">${escapeHtml(labelText)}</button>`;
}

function createNonce(): string {
  const chars = "ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789";
  let value = "";
  for (let index = 0; index < 32; index += 1) {
    value += chars.charAt(Math.floor(Math.random() * chars.length));
  }

  return value;
}
