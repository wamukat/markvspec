import assert from "node:assert/strict";
import test from "node:test";
import { existsSync, mkdirSync, mkdtempSync, readFileSync, readdirSync, rmSync, symlinkSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import * as vscode from "vscode";
import type { PdfBrowserCommand } from "@markvspec/exporter";
import { registerMarkVSpecExportCommands } from "../src/export-commands.js";

type VscodeMock = {
  exportFormat?: string;
  confirmation?: string;
  commands: Map<string, (resource?: vscode.Uri) => Promise<void>>;
  informationMessages: string[];
  warningMessages: string[];
  writtenFiles: Array<{ uri: vscode.Uri; content: Uint8Array }>;
  createdDirectories: vscode.Uri[];
  saveDialogCalls: Array<{ defaultUri?: vscode.Uri; filters?: Record<string, string[]>; saveLabel?: string }>;
  activeTextEditor?: { document: vscode.TextDocument };
  saveDialogResult?: vscode.Uri;
  openDialogResult?: vscode.Uri[];
  openedDocuments: Map<string, vscode.TextDocument>;
  reset(): void;
};

const vscodeMock = (vscode as unknown as { __vscodeMock: VscodeMock }).__vscodeMock;

test("export HTML command writes rendered HTML to the selected file", async () => {
  vscodeMock.reset();
  const sourceDocument = textDocument("/workspace/screen.vspec.md");
  const targetUri = vscode.Uri.file("/workspace/screen.html");
  vscodeMock.activeTextEditor = { document: sourceDocument };
  vscodeMock.saveDialogResult = targetUri;

  registerExports({
    renderHtml: (document, mermaidScript) => {
      assert.equal(document, sourceDocument);
      assert.equal(mermaidScript, "mermaid script");
      return "<html>screen</html>";
    }
  });

  await command("markvspec.exportHtml")();

  assert.equal(vscodeMock.saveDialogCalls[0]?.defaultUri?.fsPath, "/workspace/screen.html");
  assert.deepEqual(vscodeMock.saveDialogCalls[0]?.filters, { HTML: ["html", "htm"] });
  assert.equal(vscodeMock.saveDialogCalls[0]?.saveLabel, "Export");
  assert.equal(vscodeMock.writtenFiles.length, 1);
  assert.equal(vscodeMock.writtenFiles[0]?.uri, targetUri);
  assert.equal(Buffer.from(vscodeMock.writtenFiles[0]?.content ?? []).toString("utf8"), "<html>screen</html>");
  assert.deepEqual(vscodeMock.informationMessages, ["Exported MarkVSpec HTML to /workspace/screen.html."]);
});

test("export HTML command opens the provided resource before rendering", async () => {
  vscodeMock.reset();
  const sourceUri = vscode.Uri.file("/workspace/from-resource.vspec.md");
  const sourceDocument = textDocument(sourceUri.fsPath);
  const targetUri = vscode.Uri.file("/workspace/from-resource.html");
  vscodeMock.openedDocuments.set(sourceUri.fsPath, sourceDocument);
  vscodeMock.saveDialogResult = targetUri;

  registerExports({
    renderHtml: (document) => {
      assert.equal(document, sourceDocument);
      return "<html>resource</html>";
    }
  });

  await command("markvspec.exportHtml")(sourceUri);

  assert.equal(Buffer.from(vscodeMock.writtenFiles[0]?.content ?? []).toString("utf8"), "<html>resource</html>");
});

test("export PDF command warns without a compatible browser", async () => {
  vscodeMock.reset();
  const sourceDocument = textDocument("/workspace/screen.vspec.md");
  vscodeMock.activeTextEditor = { document: sourceDocument };
  vscodeMock.saveDialogResult = vscode.Uri.file("/workspace/screen.pdf");

  registerExports({
    resolvePdfBrowserCommands: () => []
  });

  await command("markvspec.exportPdf")();

  assert.equal(vscodeMock.saveDialogCalls[0]?.defaultUri?.fsPath, "/workspace/screen.pdf");
  assert.deepEqual(vscodeMock.saveDialogCalls[0]?.filters, { PDF: ["pdf"] });
  assert.equal(vscodeMock.saveDialogCalls[0]?.saveLabel, "Export");
  assert.equal(vscodeMock.writtenFiles.length, 0);
  assert.deepEqual(vscodeMock.warningMessages, [
    "MarkVSpec PDF export requires Google Chrome, Microsoft Edge, Brave, or Chromium. Use Export Static HTML and print from a browser."
  ]);
});

test("export PDF command writes source HTML and calls the PDF exporter", async () => {
  vscodeMock.reset();
  const sourceDocument = textDocument("/workspace/screen.vspec.md");
  const targetUri = vscode.Uri.file("/workspace/screen.pdf");
  const browser: PdfBrowserCommand = { command: "/Applications/Chromium.app", args: [] };
  const exportCalls: Array<{ htmlPath: string; outputPath: string; browsers: PdfBrowserCommand[] }> = [];
  vscodeMock.activeTextEditor = { document: sourceDocument };
  vscodeMock.saveDialogResult = targetUri;

  registerExports({
    renderPdfSourceHtml: (document, mermaidScript) => {
      assert.equal(document, sourceDocument);
      assert.equal(mermaidScript, "mermaid script");
      return "<html>pdf source</html>";
    },
    resolvePdfBrowserCommands: () => [browser],
    exportPdfFromHtmlWithFallback: async (htmlPath, outputPath, browsers) => {
      exportCalls.push({ htmlPath, outputPath, browsers });
    }
  });

  await command("markvspec.exportPdf")();

  assert.deepEqual(vscodeMock.createdDirectories.map((uri) => uri.fsPath), ["/tmp/markvspec-global"]);
  assert.equal(vscodeMock.writtenFiles.length, 1);
  assert.equal(vscodeMock.writtenFiles[0]?.uri.fsPath, "/tmp/markvspec-global/screen.pdf-source.html");
  assert.equal(Buffer.from(vscodeMock.writtenFiles[0]?.content ?? []).toString("utf8"), "<html>pdf source</html>");
  assert.deepEqual(exportCalls, [{
    htmlPath: "/tmp/markvspec-global/screen.pdf-source.html",
    outputPath: "/workspace/screen.pdf",
    browsers: [browser]
  }]);
  assert.deepEqual(vscodeMock.informationMessages, ["Exported MarkVSpec PDF to /workspace/screen.pdf."]);
});

test("export PDF command reports exporter failures", async () => {
  vscodeMock.reset();
  vscodeMock.activeTextEditor = { document: textDocument("/workspace/screen.vspec.md") };
  vscodeMock.saveDialogResult = vscode.Uri.file("/workspace/screen.pdf");

  registerExports({
    resolvePdfBrowserCommands: () => [{ command: "/Applications/Chromium.app", args: [] }],
    exportPdfFromHtmlWithFallback: async () => {
      throw new Error("print failed");
    }
  });

  await command("markvspec.exportPdf")();

  assert.deepEqual(vscodeMock.warningMessages, [
    "MarkVSpec could not export PDF. print failed. Use Export Static HTML and print from a browser."
  ]);
});

function registerExports(overrides: Partial<Parameters<typeof registerMarkVSpecExportCommands>[0]> = {}): void {
  registerMarkVSpecExportCommands({
    context: {
      globalStorageUri: vscode.Uri.file("/tmp/markvspec-global")
    } as vscode.ExtensionContext,
    isMarkVSpecDocument: () => true,
    renderHtml: () => "<html></html>",
    renderPdfSourceHtml: () => "<html>pdf</html>",
    readMermaidScript: () => "mermaid script",
    logDuration: () => undefined,
    resolvePdfBrowserCommands: () => [{ command: "/Applications/Chromium.app", args: [] }],
    exportPdfFromHtmlWithFallback: async () => undefined,
    ...overrides
  });
}

function command(name: string): (resource?: vscode.Uri) => Promise<void> {
  const callback = vscodeMock.commands.get(name);
  assert.ok(callback, `${name} should be registered`);
  return callback;
}

function textDocument(path: string): vscode.TextDocument {
  return {
    uri: vscode.Uri.file(path)
  } as vscode.TextDocument;
}

test("cancelling the unsaved PDF prompt leaves the editor and output untouched", async () => {
  vscodeMock.reset();
  const document = Object.assign(textDocument("/workspace/dirty.vspec.md"), { isDirty: true });
  vscodeMock.activeTextEditor = { document };
  registerExports({ renderPdfSourceHtml: () => assert.fail("unexpected export") });
  await command("markvspec.exportPdf")();
  assert.equal(vscodeMock.saveDialogCalls.length, 0);
  assert.equal(vscodeMock.writtenFiles.length, 0);
  assert.equal(document.isDirty, true);
});

test("handoff HTML uses confirmed editor text, with independent cancel and diagnostic paths", async t => {
  vscodeMock.reset();
  const root = mkdtempSync(join(tmpdir(),"markvspec-editor-"));
  t.after(() => { vscodeMock.reset(); rmSync(root,{recursive:true,force:true}); });
  const src = join(root,"screen.vspec.md");
  const target = join(root,"screen.handoff.html");
  const original = readFileSync("../../examples/01-basics/hello-screen.vspec.md","utf8");
  writeFileSync(src,original);
  writeFileSync(target,"prior");
  let text = original.replaceAll("Hello MarkVSpec","Unsaved caption");
  const document = Object.assign(textDocument(src),{ isDirty: true, getText: () => text });
  vscodeMock.activeTextEditor = { document };
  vscodeMock.exportFormat = "handoff";
  registerExports({ renderHtml: () => assert.fail("classic renderer called") });
  const run = command("markvspec.exportHtml");
  await run();
  assert.equal(vscodeMock.saveDialogCalls.length,0);
  vscodeMock.confirmation = "Export";
  await run();
  assert.equal(vscodeMock.saveDialogCalls[0].defaultUri?.fsPath,target);
  assert.equal(readFileSync(target,"utf8"),"prior");
  vscodeMock.saveDialogResult = vscode.Uri.file(target);
  await run();
  const output = readFileSync(target,"utf8");
  assert.match(output,/Unsaved caption/u);
  assert.equal(readFileSync(src,"utf8"),original);
  text = "# Invalid";
  await run();
  assert.match(vscodeMock.warningMessages.at(-1)!, /Cannot generate/u);
  assert.equal(readFileSync(target,"utf8"),output);
});

test("handoff PDF cancellation and browser failure leave an existing file intact", async t => {
  vscodeMock.reset();
  const root = mkdtempSync(join(tmpdir(),"markvspec-editor-"));
  const previous = process.env.MARKVSPEC_PDF_BROWSER;
  t.after(() => {
    if (previous === undefined) delete process.env.MARKVSPEC_PDF_BROWSER;
    else process.env.MARKVSPEC_PDF_BROWSER = previous;
    vscodeMock.reset();
    rmSync(root,{recursive:true,force:true});
  });
  const path = join(root,"screen.vspec.md");
  const text = readFileSync("../../examples/01-basics/hello-screen.vspec.md","utf8");
  writeFileSync(path,text);
  const target = join(root,"screen.handoff.pdf");
  writeFileSync(target,"prior");
  vscodeMock.activeTextEditor = { document: Object.assign(textDocument(path), { getText: () => text }) };
  vscodeMock.exportFormat = "handoff";
  process.env.MARKVSPEC_PDF_BROWSER = join(root,"absent");
  registerExports();
  await command("markvspec.exportPdf")();
  assert.equal(vscodeMock.warningMessages.length,0);
  vscodeMock.saveDialogResult = vscode.Uri.file(target);
  await command("markvspec.exportPdf")();
  assert.match(vscodeMock.warningMessages[0],/Chrome/u);
  assert.equal(readFileSync(target,"utf8"),"prior");
  assert.equal(readdirSync(root).length,2);
});

test("Japanese handoff prompts and missing browser guidance are localized", async t => {
  const root = mkdtempSync(join(tmpdir(),"markvspec-ja-"));
  const env = vscode.env as { language: string };
  const language = env.language;
  const previous = process.env.MARKVSPEC_PDF_BROWSER;
  t.after(() => {
    env.language = language;
    if (previous === undefined) delete process.env.MARKVSPEC_PDF_BROWSER;
    else process.env.MARKVSPEC_PDF_BROWSER = previous;
    vscodeMock.reset();
    rmSync(root,{recursive:true,force:true});
  });
  env.language = "ja";
  vscodeMock.reset();
  vscodeMock.exportFormat = "handoff";
  const path = join(root,"screen.vspec.md");
  const text = readFileSync("../../examples/01-basics/hello-screen.vspec.md","utf8");
  writeFileSync(path,text);
  vscodeMock.activeTextEditor = { document: Object.assign(textDocument(path), { isDirty:true, getText: () => text }) };
  registerExports();
  await command("markvspec.exportHtml")();
  assert.match(vscodeMock.informationMessages[0],/未保存/u);
  assert.equal(vscodeMock.saveDialogCalls.length,0);
  vscodeMock.confirmation = "出力";
  vscodeMock.saveDialogResult = vscode.Uri.file(join(root,"design.pdf"));
  process.env.MARKVSPEC_PDF_BROWSER = join(root,"missing");
  await command("markvspec.exportPdf")();
  assert.equal(vscodeMock.saveDialogCalls[0].saveLabel,"出力");
  assert.match(vscodeMock.warningMessages[0],/対応ブラウザー/u);
  assert.deepEqual(readdirSync(root),["screen.vspec.md"]);
});

test("both handoff commands accept a bare project index opened as Markdown", async t => {
  const root = mkdtempSync(join(tmpdir(),"markvspec-project-"));
  t.after(() => { vscodeMock.reset(); rmSync(root,{recursive:true,force:true}); });
  const path = join(root,"vspec.project.md");
  const text = ["---","id: PRJ-TEST","type: project","title: Test","screens:",
    "  - id: SCR-HELLO","    path: hello.vspec.md","---","","# PRJ-TEST Test"].join("\n");
  writeFileSync(path,text);
  writeFileSync(join(root,"hello.vspec.md"), readFileSync("../../examples/01-basics/hello-screen.vspec.md","utf8"));
  vscodeMock.reset();
  vscodeMock.activeTextEditor = { document: Object.assign(textDocument(path), { languageId: "markdown", getText: () => text }) };
  registerExports({ isMarkVSpecDocument: () => false });
  await command("markvspec.exportHtml")();
  assert.equal(vscodeMock.saveDialogCalls.length,0);
  vscodeMock.exportFormat = "handoff";
  await command("markvspec.exportPdf")();
  assert.equal(vscodeMock.saveDialogCalls[0].defaultUri?.fsPath,join(root,"vspec.project.handoff.pdf"));
  const target = join(root,"vspec.project.handoff.html");
  vscodeMock.saveDialogResult = vscode.Uri.file(target);
  await command("markvspec.exportHtml")();
  assert.match(readFileSync(target,"utf8"),/SCR-HELLO/u);
});

test("handoff resolves an aliased workspace and confirms dirty aliases without crossing its boundary", async t => {
  const root = mkdtempSync(join(tmpdir(), "markvspec-alias-"));
  const workspace = vscode.workspace as unknown as { workspaceFolders?: unknown[]; textDocuments: vscode.TextDocument[] };
  const before = { workspaceFolders: workspace.workspaceFolders, textDocuments: workspace.textDocuments };
  t.after(() => {
    Object.assign(workspace, before);
    vscodeMock.reset();
    rmSync(root, { recursive: true, force: true });
  });
  const work = join(root, "work");
  const alias = join(root, "alias");
  mkdirSync(join(work, "index"), { recursive: true });
  symlinkSync(work, alias, "junction");
  const path = join(work, "index", "vspec.project.md");
  const child = join(work, "hello.vspec.md");
  const original = readFileSync("../../examples/01-basics/hello-screen.vspec.md", "utf8");
  writeFileSync(child, original);
  const project = (file: string) => ["---","id: PRJ-TEST","type: project","title: Test","screens:",
    "  - id: SCR-HELLO","    path: ../" + file,"---","","# PRJ-TEST Test"].join("\n");
  writeFileSync(path, project("hello.vspec.md"));
  workspace.workspaceFolders = [{ uri: vscode.Uri.file(alias) }];
  const dirty = (file: string, label: string) => Object.assign(textDocument(file), {
    isDirty: true, getText: () => original.replaceAll("Hello MarkVSpec", label)
  });
  workspace.textDocuments = [dirty(join(alias, "hello.vspec.md"), "Changed title")];
  vscodeMock.reset();
  vscodeMock.activeTextEditor = { document: Object.assign(textDocument(path), { getText: () => readFileSync(path, "utf8") }) };
  vscodeMock.exportFormat = "handoff";
  registerExports();
  const target = join(root, "result.html");
  writeFileSync(target, "prior");
  vscodeMock.saveDialogResult = vscode.Uri.file(target);
  for (const format of ["Html", "Pdf"]) {
    await command("markvspec.export" + format)();
    assert.match(vscodeMock.informationMessages.at(-1) ?? "", /unsaved/u);
    assert.equal(vscodeMock.saveDialogCalls.length, 0);
    assert.equal(readFileSync(target, "utf8"), "prior");
  }
  vscodeMock.confirmation = "Export";
  const run = command("markvspec.exportHtml");
  await run();
  const output = readFileSync(target, "utf8");
  assert.match(output, /Changed title/u);
  assert.equal(readFileSync(child, "utf8"), original);
  workspace.textDocuments.push(dirty(child, "Conflict"));
  await run();
  assert.match(vscodeMock.warningMessages.at(-1) ?? "", /conflicting/i);
  assert.equal(readFileSync(target, "utf8"), output);
  // A different case can name either the same file or a distinct file.
  const upper = join(work, "HELLO.vspec.md");
  const sameFile = existsSync(upper);
  if (!sameFile) writeFileSync(upper, original);
  workspace.textDocuments = [dirty(upper, "Case-sensitive test")];
  await run();
  assert.equal(readFileSync(target, "utf8").includes("Case-sensitive test"), sameFile);
  workspace.textDocuments = [];
  const prior = readFileSync(target, "utf8");
  const calls = vscodeMock.saveDialogCalls.length;
  assert.equal(calls, 2);
  mkdirSync(join(root, "outside"));
  writeFileSync(join(root, "outside", "hello.vspec.md"), original);
  symlinkSync(join(root, "outside"), join(work, "escape"), "junction");
  writeFileSync(path, project("escape/hello.vspec.md"));
  await run();
  assert.match(vscodeMock.warningMessages.at(-1) ?? "", /Cannot generate/u);
  assert.equal(vscodeMock.saveDialogCalls.length, calls);
  assert.equal(readFileSync(target, "utf8"), prior);
});

test("related commands require explicit selection and confirm edits to the selected screens", async t => {
  vscodeMock.reset();
  const root = mkdtempSync(join(tmpdir(),"markvspec-multiple-"));
  const workspace = vscode.workspace as unknown as { textDocuments: vscode.TextDocument[] };
  t.after(() => { workspace.textDocuments = []; vscodeMock.reset(); rmSync(root,{recursive:true,force:true}); });
  const docs = ["enroll","review","receipt"].map(name => {
    const file = name + ".vspec.md";
    const text = readFileSync("../../examples/08-contracts/" + file,"utf8");
    writeFileSync(join(root,file),text);
    return Object.assign(textDocument(join(root,file)),{getText: () => text});
  });
  registerExports();
  vscodeMock.activeTextEditor = {document: docs[0]};
  const run = command("markvspec.exportRelatedHtml");
  await run();
  assert.equal(vscodeMock.saveDialogCalls.length,0);
  vscodeMock.openDialogResult = docs.slice(1).map(doc => doc.uri);
  const changed = docs[1].getText().replace("Through confirmation","Editor scope");
  workspace.textDocuments = [Object.assign(docs[1],{isDirty:true,getText:() => changed})];
  await command("markvspec.exportRelatedPdf")();
  assert.match(vscodeMock.informationMessages.at(-1) ?? "",/unsaved/u);
  assert.equal(vscodeMock.saveDialogCalls.length,0);
  vscodeMock.confirmation = "Export";
  const target = join(root,"result.html");
  vscodeMock.saveDialogResult = vscode.Uri.file(target);
  await run();
  const html = readFileSync(target,"utf8");
  assert.match(html,/Editor scope/u);
  assert.match(html,/Restore and consume · SCR-RECEIPT/u);
  assert.ok(!html.includes(root));
});
