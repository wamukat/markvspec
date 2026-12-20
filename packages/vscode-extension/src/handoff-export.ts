import { readFileSync } from "node:fs";
import { dirname, join } from "node:path";
import * as vscode from "vscode";
import { defaultExportHtmlBaseName } from "./preview-shell.js";

export function useHandoff(document: vscode.TextDocument) {
  return vscode.workspace.getConfiguration("markvspec", document.uri).get("exportFormat") === "handoff";
}

export async function exportHandoffDocument(document: vscode.TextDocument, format: "html" | "pdf", related: string[] = []) {
  const ja = /^ja/iu.test(vscode.env.language);
  const t = (jp: string, en: string) => ja ? jp : en;
  const source = document.uri.fsPath;
  const action = t("出力", "Export");
  try {
    const { handoffFileIdentity, prepareHandoff, publishHandoffs, handoffMessages } = await import("@markvspec/exporter");
    const roots = (vscode.workspace.workspaceFolders ?? [])
      .filter(folder => folder.uri.scheme === "file").map(folder => folder.uri.fsPath);
    const editors = new Map<string, vscode.TextDocument[]>();
    for (const editor of new Set([document, ...vscode.workspace.textDocuments])) {
      if (editor.uri.scheme !== "file" || (editor !== document && !editor.isDirty)) continue;
      let key: string;
      try { key = handoffFileIdentity(editor.uri.fsPath); }
      catch {
        if (editor === document) throw new Error(t("原文を確認できません。", "Cannot access source file: ") + source);
        continue;
      }
      const group = editors.get(key) ?? [];
      group.push(editor);
      editors.set(key, group);
    }
    const destination = join(dirname(source), defaultExportHtmlBaseName(source) + ".handoff." + format);
    const dirty = new Set<string>();
    const inputs = new Map<string, {key:string; text:string}>();
    function editorSource(path: string) {
      const group = editors.get(handoffFileIdentity(path));
      if (!group) return;
      const changed = group.filter(editor => editor.isDirty);
      if (!changed.length) return group[0].getText();
      const text = changed[0].getText();
      if (changed.some(editor => editor.getText() !== text)) {
        throw new Error(t("同じファイルに異なる未保存の変更があります。内容を確認してください。",
          "Conflicting unsaved edits to the same file. Review these editors: ") +
          changed.map(editor => editor.uri.fsPath).join(", "));
      }
      for (const editor of changed) dirty.add(editor.uri.fsPath);
      return text;
    }
    const file = prepareHandoff(source, destination, roots, path => {
      const value = editorSource(path);
      if (related.length) inputs.set(path, {key: handoffFileIdentity(path), text:value ?? readFileSync(path,"utf8")});
      return inputs.get(path)?.text ?? value;
    }, related);
    function checkInputs() {
      const changed = () => new Error(t("入力が変更されました。もう一度出力してください。", "Inputs changed. Please export again."));
      for (const [path,{key,text}] of inputs) {
        if (handoffFileIdentity(path) !== key || (editorSource(path) ?? readFileSync(path,"utf8")) !== text) throw changed();
        for (const editor of vscode.workspace.textDocuments) {
          if (!editor.isDirty || editor.uri.scheme !== "file") continue;
          let id: string;
          try { id = handoffFileIdentity(editor.uri.fsPath); } catch { continue; }
          if (id === key && editor.getText() !== text) throw changed();
        }
      }
    }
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
    await publishHandoffs([{ ...file, outputPath: uri.fsPath }], format, related.length ? checkInputs : undefined);
    const done = t("画面設計書を出力しました。", "Exported screen specification to ") + uri.fsPath;
    if (messages.length) void vscode.window.showWarningMessage(done, { modal: true, detail: messages.join("\n") });
    else void vscode.window.showInformationMessage(done);
    return { exported: true, diagnostics: messages };
  } catch (error) {
    void vscode.window.showWarningMessage(t("画面設計書を出力できません。", "Screen specification export failed. ") +
      (error instanceof Error ? error.message : String(error)));
  }
}
