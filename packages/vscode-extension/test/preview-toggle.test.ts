import assert from "node:assert/strict";
import test from "node:test";
import * as vscode from "vscode";
import { activate, deactivate } from "../src/extension.js";

interface VscodeMock {
  activeTextEditor: unknown;
  readonly commands: Map<string, (resource?: vscode.Uri) => Promise<void>>;
  readonly openedDocuments: Map<string, unknown>;
  readonly shownDocuments: Array<{ document: unknown; column: vscode.ViewColumn | vscode.TextDocumentShowOptions }>;
  readonly webviewPanels: Array<{ viewType: string; column: vscode.ViewColumn; disposed: boolean }>;
  reset(): void;
}

test("switches between a preview and its source in the same group and still opens side previews", async (t) => {
  const mock = (vscode as unknown as { __vscodeMock: VscodeMock }).__vscodeMock;
  mock.reset();

  const subscriptions: vscode.Disposable[] = [];
  activate({ extensionUri: vscode.Uri.file(process.cwd()), subscriptions } as vscode.ExtensionContext);
  t.after(() => {
    deactivate();
    subscriptions.forEach((subscription) => subscription.dispose());
    mock.reset();
  });

  const fileName = "/tmp/switch.vspec.md";
  const source = "---\nid: SCR-SWITCH\ntype: screen\ntitle: Toggle\n---\n\n# SCR-SWITCH Toggle\n";
  const lines = source.split("\n");
  const document = {
    fileName,
    uri: vscode.Uri.file(fileName),
    getText: () => source,
    lineCount: lines.length,
    lineAt: (line: number) => ({ text: lines[line] })
  };
  const sourceEditor = {
    document,
    selection: { active: new vscode.Position(6, 0) },
    viewColumn: vscode.ViewColumn.Three
  };
  mock.openedDocuments.set(fileName, document);
  mock.activeTextEditor = sourceEditor;

  const previewHere = mock.commands.get("markvspec.previewHere");
  const editSource = mock.commands.get("markvspec.editSource");
  const openPreview = mock.commands.get("markvspec.openPreview");
  assert(previewHere);
  assert(editSource);
  assert(openPreview);

  await previewHere(document.uri);
  const [preview] = mock.webviewPanels;
  assert.equal(preview.viewType, "markvspecPreview");
  assert.equal(preview.column, vscode.ViewColumn.Active);

  mock.activeTextEditor = undefined;
  await editSource();
  assert.equal(mock.shownDocuments.length, 1);
  assert.equal(mock.shownDocuments[0].document, document);
  assert.deepEqual(mock.shownDocuments[0].column, { viewColumn: vscode.ViewColumn.Three, preview: false });
  assert.equal(preview.disposed, true);

  mock.activeTextEditor = sourceEditor;
  await openPreview();
  assert.equal(mock.webviewPanels[1].column, vscode.ViewColumn.Beside);
});
