import { dirname, join } from "node:path";
import * as vscode from "vscode";
import { defaultExportHtmlBaseName } from "./preview-shell.js";

export function useHandoff(document: vscode.TextDocument) {
  return vscode.workspace.getConfiguration("markvspec", document.uri).get("exportFormat") === "handoff";
}

export async function exportHandoffDocument(document: vscode.TextDocument, format: "html" | "pdf") {
  const ja = /^ja/iu.test(vscode.env.language);
  const t = (jp: string, en: string) => ja ? jp : en;
  const source = document.uri.fsPath;
  const action = t("出力", "Export");
  try {
    const { prepareHandoff, publishHandoffs, handoffMessages } = await import("@markvspec/exporter");
    const root = vscode.workspace.getWorkspaceFolder(document.uri)?.uri.fsPath ?? dirname(source);
    const destination = join(dirname(source), defaultExportHtmlBaseName(source) + ".handoff." + format);
    const dirty = new Set<string>();
    const file = prepareHandoff(source, destination, root, path => {
      const editor = path === source ? document : vscode.workspace.textDocuments.find(d =>
        d.uri.scheme === "file" && d.uri.fsPath === path);
      if (editor?.isDirty) dirty.add(path);
      return editor?.getText();
    });
    const messages = handoffMessages(file, vscode.env.language);
    if (!file.result.ok) {
      void vscode.window.showWarningMessage(t("画面設計書を生成できません。", "Cannot generate the screen specification."),
        { modal: true, detail: messages.join("\n") });
      return { exported: false, diagnostics: messages };
    }
    if (dirty.size && await vscode.window.showInformationMessage(
      t("未保存の変更を含めて画面設計書を出力しますか？", "Include unsaved changes in the screen specification?"),
      { modal: true, detail: [...dirty].join("\n") }, action) !== action) return;
    const uri = await vscode.window.showSaveDialog({
      title: t("画面設計書を出力", "Export screen specification"),
      defaultUri: vscode.Uri.file(destination),
      filters: format === "html" ? { HTML: ["html","htm"] } : { PDF: ["pdf"] },
      saveLabel: action
    });
    if (!uri) return;
    if (uri.scheme !== "file") throw new Error(t("ローカルファイルを選択してください。","Choose a local file."));
    await publishHandoffs([{ ...file, outputPath: uri.fsPath }], format);
    const done = t("画面設計書を出力しました。", "Exported screen specification to ") + uri.fsPath;
    if (messages.length) void vscode.window.showWarningMessage(done, { modal: true, detail: messages.join("\n") });
    else void vscode.window.showInformationMessage(done);
    return { exported: true, diagnostics: messages };
  } catch (error) {
    const hint = format === "pdf" ? t("PDF には Chrome、Edge、Brave または Chromium が必要です。", "PDF requires Chrome, Edge, Brave or Chromium. ") : "";
    void vscode.window.showWarningMessage(t("画面設計書を出力できません。", "Screen specification export failed. ") +
      hint + (error instanceof Error ? error.message : String(error)));
  }
}
