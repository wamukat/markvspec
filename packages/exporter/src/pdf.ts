import { readFileSync, realpathSync } from "node:fs";
import { basename, dirname, extname, relative, resolve } from "node:path";
import {
  composeMarkVSpecTemplate, isProjectReferenceAllowed, loadMarkVSpecProject, parseMarkVSpec,
  renderDiagnosticMessageForLocale, resolveProjectPath, resolveRendererMessages, type MarkVSpecDiagnostic, type MarkVSpecParseResult
} from "@markvspec/core";
import { escapeHtml } from "@markvspec/document-renderer";
import { documentReferencePathsByResult, renderDesignDocumentHtml, renderTableOfContentsList } from "@markvspec/document-renderer/design/document";
import { registerPartialPreviews } from "@markvspec/document-renderer/design/partial-preview";
import { renderProjectDesignDocumentHtml } from "@markvspec/document-renderer/design/project-preview-document";
import { renderPdfHtml } from "@markvspec/document-renderer/design/pdf";
import { enrichPartialReferenceInfo, loadPartialPreviewsForScreen, type DocumentReferenceInfo } from "./partial-loader.js";
import { resolveFrontMatterMessagesPath, readTextFile, isMarkVSpecProjectPath } from "./inputs.js";

interface PdfInput {
  source?: string;
  workspaceRoot?: string;
  readFile?: (path: string) => string | undefined;
  allowImages?: boolean;
  messagesPath?: string;
  mermaidScript?: string;
}

function realpath(path: string) {
  try { return realpathSync(path); } catch { return undefined; }
}

// Never resolve relative images against the output directory or load a network URL.
function images(html: string, path: string, options: PdfInput) {
  return html.replace(/<img src="([^"]*)" alt="([^"]*)"[^>]*>/gu, (_, src: string, alt: string) => {
    const fallback = `<span>${alt} (${src})</span>`;
    if (options.allowImages === false) return fallback;
    try {
      const file = resolve(dirname(path), decodeURIComponent(src.replaceAll("&amp;", "&")));
      const type = extname(file).slice(1).toLowerCase();
      if (!["png","jpeg","jpg","webp","gif","svg"].includes(type) ||
          !isProjectReferenceAllowed(file, options.workspaceRoot ?? dirname(path), realpath)) return fallback;
      const data = readFileSync(file).toString("base64");
      return `<img alt="${alt}" data-path="${src}" src="data:image/${type === "svg" ? "svg+xml" : type};base64,${data}">`;
    } catch { return fallback; }
  });
}

function diagnosticPaths(diagnostics: MarkVSpecDiagnostic[], sourcePath: string, locale: string) {
  return diagnostics.map(d => d.sourcePath ? {
    ...d, code: undefined, message: relative(dirname(sourcePath), d.sourcePath) + " · " + renderDiagnosticMessageForLocale(d, locale)
  } : d);
}

export function renderPdfSource(sourcePath: string, options: PdfInput = {}) {
  // VS Code removes the UTF-8 signature when decoding a saved document.
  const source = (options.source ?? readFileSync(sourcePath, "utf8")).replace(/^\uFEFF/u, "");
  const { workspaceRoot } = options;
  function readFile(path: string) {
    try {
      return (options.readFile ?? readTextFile)(path)?.replace(/^\uFEFF/u, "");
    } catch {
      return undefined;
    }
  }
  const project = isMarkVSpecProjectPath(sourcePath)
    ? loadMarkVSpecProject(source, { projectPath: sourcePath, workspaceRoot, readFile, realpath }) : undefined;
  const single = project ? undefined : parseMarkVSpec(source);
  const meta = project?.project.project ?? single!.screen;
  const dictionary = resolveFrontMatterMessagesPath(sourcePath, meta.frontMatter.messages);
  const resolved = resolveRendererMessages({
    sourcePath, locale: meta.frontMatter.locale, explicitPath: options.messagesPath,
    frontMatterPath: dictionary.path, workspaceRoot, searchBoundaryPath: dirname(sourcePath),
    readFile: path => isProjectReferenceAllowed(path, workspaceRoot, realpath) ? readFile(path) : undefined
  });
  const { messages, locale } = resolved;
  const diagnostics: MarkVSpecDiagnostic[] = [
    ...(project?.diagnostics ?? []), ...dictionary.diagnostics, ...resolved.diagnostics.map(d => ({
      ...d, line: 1,
      message: d.sourcePath && d.message.endsWith(": " + d.sourcePath + ".")
        ? d.message.slice(0, -d.sourcePath.length - 3) + "." : d.message
    }))
  ];

  function chapter(original: MarkVSpecParseResult, path: string, composed?: MarkVSpecParseResult) {
    const templates = new Map<string, DocumentReferenceInfo>();
    const partials = new Map<string, DocumentReferenceInfo>();
    const { template, templateSrc } = original.screen;
    let result = composed ?? original;
    if (template || templateSrc) {
      const indexed = project?.templates.find(t => t.index.id === template);
      const target = templateSrc ? resolveProjectPath(path, templateSrc) : indexed?.resolvedPath;
      const allowed = target && isProjectReferenceAllowed(target, workspaceRoot, realpath);
      const content = allowed ? readFile(target) : undefined;
      const definition = content === undefined ? undefined : parseMarkVSpec(content);
      const status = target && !allowed ? "outside workspace" : !definition ? "missing"
        : template && definition.screen.id !== template ? "id mismatch"
        : definition.screen.type !== "template" ? "wrong type" : "loaded";
      templates.set(template ?? "", { status, title: definition?.screen.title, pdfPath: templateSrc ?? indexed?.index.path });
      if (!composed) {
        if (definition) definition.diagnostics = definition.diagnostics.map(d => ({ ...d, sourcePath: target }));
        if (definition && status === "loaded") {
          result = composeMarkVSpecTemplate(definition, original, target || undefined, path);
        } else {
          original.diagnostics.push(...(definition?.diagnostics ?? []), {
            severity: "error", line: 1, message: `Template ${template ?? ""} (${templateSrc ?? ""}): ${status}.`
          });
        }
      }
    }
    const inherited = result.diagnostics.length;
    const loaded = loadPartialPreviewsForScreen({
      sourcePath: path, result, workspaceRoot, referenceInfo: partials, resolveRealPath: realpath,
      parseFile: file => {
        const content = readFile(file);
        return content === undefined ? undefined : parseMarkVSpec(content);
      }
    });
    enrichPartialReferenceInfo(partials, loaded.partials);
    for (const [id, displayPath] of Object.entries(original.screen.references.partials)) {
      partials.set(id, { ...partials.get(id), pdfPath: displayPath, path: undefined });
    }
    // PDF badges must not link back to private workspace paths.
    registerPartialPreviews(result, loaded.partials, new Map());
    documentReferencePathsByResult.set(original, { templates, partials });
    if (!project) {
      diagnostics.push(...result.diagnostics);
      result.diagnostics = diagnosticPaths(diagnostics, path, locale);
    } else {
      diagnostics.push(...result.diagnostics.slice(inherited).map(d => ({ ...d, sourcePath: d.sourcePath ?? path })));
      result.diagnostics = diagnosticPaths(result.diagnostics, path, locale);
    }
    return images(renderDesignDocumentHtml(result, "", { documentResult: original, messages, pdf: true }), path, options);
  }

  let body: string;
  if (project) {
    const chapters = project.screens.map(({ index, sourceResult, result, resolvedPath, loadDiagnostic }, i) => {
      const title = escapeHtml([index.id, result?.screen.title ?? index.title].filter(Boolean).join(" · "));
      const prefix = "screen-" + i + "-";
      const content = sourceResult && resolvedPath && result
        ? chapter(sourceResult, resolvedPath, result)
          .replace(/ (id="|href="#)([^"]+)"/gu, (_, attr, id) => ` ${attr}${prefix}${id}"`)
        : `<h2>${title}</h2><p>${index.path ? escapeHtml(index.path) + " · " : ""}${escapeHtml(loadDiagnostic?.message ?? messages.missing)}</p>`;
      return `<section class="pdf-screen" data-title="${title}">${content}</section>`;
    }).join("");
    const overview = renderProjectDesignDocumentHtml({
      ...project, diagnostics: diagnosticPaths(diagnostics, sourcePath, locale),
      templates: project.templates.map(t => ({ ...t, resolvedPath: t.index.path })),
      screens: project.screens.map(s => ({ ...s, resolvedPath: s.index.path }))
    }, messages, chapters);
    body = `<nav class="toc-inline"><div class="toc-title">${escapeHtml(messages.contents)}</div>${renderTableOfContentsList(messages)}</nav>` + images(overview, sourcePath, options);
  } else body = chapter(single!, sourcePath);
  // Chromium resolves file links against the temporary HTML. Markdown needs
  // a visible path. Wireframe links already have an href row in the spec.
  body = body.replace(/<a\b([^>]*) href="([^"]*)"([^>]*)>(.*?)<\/a>/gsu,
    (anchor, before: string, href: string, after: string, label: string) => {
      if (/^(?:#|https?:\/\/|mailto:|tel:)/iu.test(href)) return anchor;
      return before.includes("mm-element-link")
        ? `<a${before}${after}>${label}</a>`
        : `${label} (<code>${href}</code>)`;
    });
  return {
    html: renderPdfHtml(body, meta.id ?? basename(sourcePath), locale, messages, options.mermaidScript),
    diagnostics, locale, messageSourcePath: resolved.sourcePath
  };
}
