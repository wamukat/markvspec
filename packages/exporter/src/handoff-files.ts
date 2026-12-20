import { copyFileSync, lstatSync, mkdirSync, mkdtempSync, readFileSync, realpathSync, renameSync, rmSync, statSync, writeFileSync } from "node:fs";
import { dirname, isAbsolute, join, relative, resolve, sep } from "node:path";
import { buildReaderModel, renderDiagnosticMessageForLocale, transferDiagnostics, type ReaderDocument, type ReaderResult } from "@markvspec/core";
import type { RelatedScreens } from "@markvspec/document-renderer/design/handoff";
import { renderHandoffBytes } from "./handoff.js";

export interface HandoffFile {
  sourcePath: string;
  outputPath: string;
  result: ReaderResult;
  related?: RelatedScreens;
}

function inside(root: string, file: string) {
  const name = relative(root, file);
  return !isAbsolute(name) && name !== ".." && !name.startsWith(".." + sep);
}

// Compare existing files without assuming a case-insensitive file system.
// Device and inode also identify hard links. Never merge unavailable files.
export function handoffFileIdentity(path: string): string {
  const info = statSync(path, { bigint: true });
  return info.ino === 0n ? realpathSync.native(path) : `${info.dev}:${info.ino}`;
}

// Keep relative references in the spelling used by the caller. A workspace
// may itself be a symlink (e.g. /tmp on macOS). Stop at the closest root.
function handoffLimit(source: string, roots: readonly string[]) {
  const candidates = new Set<string>();
  for (const root of roots) {
    try { candidates.add(handoffFileIdentity(root)); }
    catch { /* An unavailable workspace cannot grant access. */ }
  }
  for (let dir = dirname(source); candidates.size; dir = dirname(dir)) {
    if (candidates.has(handoffFileIdentity(dir))) return dir;
    if (dirname(dir) === dir) break;
  }
  return dirname(source);
}

// Resolve only files explicitly requested by the reader. Start with the
// shortest aliases, widening for sibling folders only within the caller's root.
export function prepareHandoff(sourcePath: string, outputPath: string, root: string | readonly string[],
  editorText?: (path: string) => string | undefined, related: readonly string[] = []): HandoffFile {
  if (!related.length) return readDocument(sourcePath, outputPath, root, editorText);
  const inputs = [sourcePath, ...related];
  const seen = new Set<string>();
  for (const [i,path] of inputs.entries()) {
    if (!/\.vspec\.md$/iu.test(path) || !statSync(path,{throwIfNoEntry:false})?.isFile())
      throw new Error("Expected a single screen file / 画面ファイルを1件指定してください (#" + (i+1) + ")");
    const key = handoffFileIdentity(path);
    // A lexical ".." can back out of a symlink rather than its target.
    // Never validate one file and then read a different normalized path.
    const normalized = resolve(path);
    if (path !== normalized && (!statSync(normalized,{throwIfNoEntry:false})?.isFile() ||
        handoffFileIdentity(normalized) !== key || realpathSync.native(path) !== realpathSync.native(normalized)))
      throw new Error("Ambiguous screen path / 画面の実体を特定できません (#" + (i+1) + ")");
    if (seen.has(key)) throw new Error("Duplicate screen file / 同じファイルの重複指定 (#" + (i+1) + ")");
    seen.add(key);
  }
  const files = inputs.map(path => readDocument(path,outputPath,root,editorText));
  const diagnostics = files.flatMap(f => f.result.diagnostics);
  const screens: ReaderDocument[] = [];
  const additionalModels: RelatedScreens["additionalModels"] = [];
  const owners: RelatedScreens["owners"] = new Map();
  for (const [i,{result}] of files.entries()) {
    if (!result.ok) continue;
    const doc = result.model.documents.get(result.model.entry);
    if (!doc || doc.definition.screen.type !== "screen")
      throw new Error("Only screens can be related / 関連指定には画面だけを使用できます。");
    screens.push(doc);
    if (i) additionalModels.push(result.model);
    if (i) for (const d of result.diagnostics) owners.set(d, doc);
  }
  const specs = screens.map(doc => doc.definition);
  const ids = new Set(specs.map(spec => spec.screen.id));
  for (const doc of screens) {
    const {definition:spec,file} = doc;
    if (specs.filter(s => s.screen.id === spec.screen.id).length > 1) {
      diagnostics.push({severity:"error",sourcePath:file,line:1,message:"Duplicate screen ID / 画面IDの重複: " + spec.screen.id});
    }
    // Only an absent owner is outside the check. A missing publication on
    // a provided screen still fails the same checks as a complete project.
    const transfers = spec.transfers?.filter(t => ids.has(t.endpoint.split(".")[0]));
    for (const d of transferDiagnostics({...spec,transfers},specs)) {
      const diagnostic = {...d,sourcePath:file};
      diagnostics.push(diagnostic);
      if (doc !== screens[0]) owners.set(diagnostic, doc);
    }
  }
  const first = files[0].result;
  const result: ReaderResult = !first.ok || diagnostics.some(d => d.severity === "error")
    ? {ok:false,diagnostics} : {...first,diagnostics};
  return {sourcePath,outputPath,result,related:{screens,owners,additionalModels}};
}

function readDocument(sourcePath: string, outputPath: string, root: string | readonly string[],
  editorText?: (path: string) => string | undefined): HandoffFile {
  const source = resolve(sourcePath);
  const limit = handoffLimit(source, typeof root === "string" ? [root] : root);
  const boundary = realpathSync.native(limit);
  const cache = new Map<string, string>();
  for (let dir = dirname(source); ; dir = dirname(dir)) {
    const entry = relative(dir, source).split(sep).join("/");
    const sources = {
      get(name: string) {
        const file = resolve(dir, name);
        if (!inside(dir, file) || !/(?:^|[./])vspec(?:\.project)?\.md$/iu.test(name) || /[:\\\0]/u.test(name)) return;
        if (cache.has(file)) return cache.get(file);
        let real: string;
        try {
          real = realpathSync.native(file);
          if (!inside(boundary, real) || !statSync(real).isFile()) return;
        } catch { return undefined; }
        const text = editorText?.(file) ?? readFileSync(real, "utf8");
        cache.set(file, text);
        return text;
      }
    };
    const result = buildReaderModel({ entry, sources });
    if (relative(limit, dir) === "" || dirname(dir) === dir || result.ok || !result.diagnostics.some(d => d.code === "reader.path")) {
      return { sourcePath, outputPath, result };
    }
  }
}

export function handoffMessages(file: HandoffFile, locale: string) {
  return file.result.diagnostics.map(d => {
    const owner = file.related?.owners.get(d);
    const path = (owner ? owner.definition.screen.id + " · " : "") + (d.sourcePath ?? file.sourcePath);
    const ja = /^ja/iu.test(locale);
    const guidance = d.code === "reader.path" || d.code === "reader.missing"
      ? (ja ? "参照元と参照先を含むフォルダーを作業ディレクトリまたはワークスペースにし、相対パスを確認してください。"
        : "Check relative paths and open the containing folder as the working directory or workspace. ")
      : "";
    return path + (d.line ? ":" + d.line : "") + " " + d.severity + ": " + guidance + renderDiagnosticMessageForLocale(d, locale);
  });
}

// Stage the entire batch next to its destinations. Rendering, browser and
// write failures must never truncate a previously delivered document.
export async function publishHandoffs(files: HandoffFile[], format: "html" | "pdf", beforeCommit?: () => void) {
  if (!files.length) return;
  const dir = dirname(resolve(files[0].outputPath));
  const names = new Set<string>();
  for (const { result, outputPath } of files) {
    const target = resolve(outputPath);
    if (!result.ok || dirname(target) !== dir || !(format === "html" ? /\.html?$/iu : /\.pdf$/iu).test(target))
      throw new Error("Invalid handoff output: " + target);
    const key = target.normalize("NFC").toLowerCase();
    if (names.has(key)) throw new Error("Export output collision / 出力名の重複: " + target);
    names.add(key);
    const existing = lstatSync(target, { throwIfNoEntry: false });
    if (existing && !existing.isFile()) throw new Error("Not a regular output file / 通常ファイルではありません: " + target);
  }
  mkdirSync(dir, { recursive: true });
  const stage = mkdtempSync(join(dir, ".markvspec-"));
  const pending: { target: string; path: string; backup?: string }[] = [];
  let installed = 0;
  let keep = false;
  try {
    for (const { result, outputPath, related } of files) {
      if (!result.ok) throw new Error("Invalid handoff input");
      const target = resolve(outputPath);
      const path = join(stage, String(pending.length));
      const bytes = await renderHandoffBytes(result, format, related).catch(error => {
        if (format === "pdf" && error instanceof Error && /Invalid MARKVSPEC_PDF_BROWSER|No compatible PDF browser|spawn .*ENOENT/u.test(error.message)) {
          throw new Error("PDF requires Chrome, Edge, Brave or Chromium / PDF 出力には対応ブラウザーが必要です。 " + error.message, { cause: error });
        }
        throw error;
      });
      writeFileSync(path, bytes);
      const backup = lstatSync(target, { throwIfNoEntry: false }) ? path + ".old" : undefined;
      if (backup) copyFileSync(target, backup);
      pending.push({ target, path, backup });
    }
    beforeCommit?.();
    for (const item of pending) {
      renameSync(item.path, item.target);
      installed++;
    }
  } catch (error) {
    while (installed) {
      const { target, backup } = pending[--installed];
      try {
        if (backup) renameSync(backup, target);
        else rmSync(target);
      } catch { keep = true; }
    }
    if (keep) throw new Error("Restore failed. Backups / 復旧用ファイル: " + stage, { cause: error });
    throw error;
  } finally {
    if (!keep) rmSync(stage, { recursive: true, force: true, maxRetries: 3 });
  }
}
