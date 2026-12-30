import { unified } from "unified";
import remarkParse from "remark-parse";
import { getExamples } from "../docs-site/src/lib/example-data.js";
import { existsSync, readdirSync, readFileSync } from "node:fs";
import { dirname, extname, join, relative, resolve } from "node:path";
import { loadExampleCatalog, validateExampleCatalog } from "./example-catalog.mjs";

const root = process.cwd();
const docsRoot = join(root, "docs");
const docsSiteContentRoot = join(root, "docs-site", "src", "content", "docs");
const docsSitePublicRoot = join(root, "docs-site", "public");
const examplesRoot = join(root, "examples");
const base = "/markvspec";
const failures = [];

const docsMarkdownFiles = collectFiles(docsRoot, (filePath) => filePath.endsWith(".md"));
const docsSiteMarkdownFiles = collectFiles(docsSiteContentRoot, (filePath) => filePath.endsWith(".md"));
const exampleFiles = collectFiles(examplesRoot, (filePath) => filePath.endsWith(".vspec.md"));
const editorPaths = new Set(getExamples().map(example => example.editorPath).filter(Boolean));
const showcaseSlugs = new Set(exampleFiles.map((filePath) => basenameWithoutVspec(filePath)));
const projectPreviewSlugs = new Set(["account-project"]);

const catalog = loadExampleCatalog(root);
const catalogPaths = new Set(catalog.examples.map((entry) => entry.path));
const exampleSourcePaths = new Set(exampleFiles.map(repoPath).filter((path) => catalogPaths.has(path)));
const { errors: catalogErrors, warnings: catalogWarnings } = validateExampleCatalog(catalog, { root, exampleFiles });
for (const error of catalogErrors) {
  failures.push(`examples/catalog.yml: ${error}`);
}
for (const warning of catalogWarnings) {
  console.warn(`examples/catalog.yml warning: ${warning}`);
}

for (const filePath of docsMarkdownFiles) {
  checkDocsSourceLinks(filePath);
}

for (const filePath of docsSiteMarkdownFiles) {
  checkDocsSiteAbsoluteLinks(filePath);
}

if (failures.length > 0) {
  console.error("Docs link check failed:");
  for (const failure of failures) {
    console.error(`- ${failure}`);
  }
  process.exit(1);
}

console.log(`Docs link check passed (${docsMarkdownFiles.length} docs files, ${catalog.examples.length} catalog entries).`);

function checkDocsSourceLinks(filePath) {
  const markdown = readFileSync(filePath, "utf8");
  // Markdown parsers leave broken destinations as plain text. Inspect only text
  // nodes so code samples and valid links with titles aren't reported as errors.
  if (/\.md#[^)\n]* /u.test(markdown)) {
    const visit = (node) => {
      if (node.type === "text") {
        for (const match of node.value.matchAll(/\]\(([^)\s]+\.md#[^)\n]* [^)\n]+)\)/gu)) {
          failures.push(`${repoPath(filePath)} has a space in a link fragment: ${match[1]}`);
        }
      }
      node.children?.forEach(visit);
    };
    visit(unified().use(remarkParse).parse(markdown));
  }
  for (const link of markdownLinks(markdown)) {
    if (isIgnoredHref(link.href)) {
      continue;
    }
    if (link.href.startsWith("/")) {
      failures.push(`${repoPath(filePath)} links to absolute path in docs source: ${link.href}`);
      continue;
    }
    const target = resolveMarkdownSourceTarget(filePath, link.href);
    if (!target.exists) {
      failures.push(`${repoPath(filePath)} links to missing target: ${link.href}`);
    }
  }
}

function checkDocsSiteAbsoluteLinks(filePath) {
  const markdown = readFileSync(filePath, "utf8");
  for (const link of markdownLinks(markdown)) {
    if (!link.href.startsWith(base)) {
      continue;
    }
    const target = resolveSiteTarget(link.href);
    if (!target.exists) {
      failures.push(`${repoPath(filePath)} links to missing site target: ${link.href}`);
    }
  }
}

function resolveMarkdownSourceTarget(sourcePath, rawHref) {
  const hrefPath = hrefWithoutHashOrQuery(rawHref);
  if (!hrefPath) {
    return { exists: true };
  }

  const absolute = resolve(dirname(sourcePath), hrefPath);
  const examplePath = relative(examplesRoot, absolute).split("\\").join("/");
  if (examplePath === "" || /^(editor|showcase|project|generated|dynamic)\//u.test(examplePath)) {
    return resolveSiteTarget(`${base}/examples/${examplePath}`);
  }

  return { exists: markdownOrAssetExists(absolute) };
}

function resolveSiteTarget(rawHref) {
  const hrefPath = hrefWithoutHashOrQuery(rawHref);
  const sitePath = hrefPath.slice(base.length) || "/";

  if (sitePath === "/" || sitePath === "/examples/" || sitePath === "/examples") {
    return { exists: true };
  }

  if (sitePath.startsWith("/examples/editor/")) {
    return { exists: editorPaths.has(sitePath) };
  }

  if (sitePath.startsWith("/examples/showcase/")) {
    const slug = sitePath.slice("/examples/showcase/".length).replace(/\.html\/?$/u, "");
    return { exists: showcaseSlugs.has(slug) };
  }

  if (sitePath.startsWith("/examples/project/")) {
    const slug = sitePath.slice("/examples/project/".length).replace(/\.html\/?$/u, "");
    return { exists: projectPreviewSlugs.has(slug) };
  }

  if (sitePath.startsWith("/examples/generated/") || sitePath.startsWith("/examples/dynamic/")) {
    return { exists: false };
  }

  if (sitePath.startsWith("/examples/source/")) {
    const sourcePath = sitePath.slice("/examples/source/".length);
    return { exists: exampleSourcePaths.has(`examples/${sourcePath}`) };
  }

  if (sitePath.startsWith("/examples/")) {
    const publicTarget = join(docsSitePublicRoot, sitePath);
    return { exists: existsSync(publicTarget) || existsSync(`${publicTarget}.html`) };
  }

  if (sitePath.startsWith("/manual-files/") || sitePath.startsWith("/assets/") || sitePath === "/favicon.svg") {
    return { exists: existsSync(join(docsSitePublicRoot, sitePath)) };
  }

  const docsTarget = routeToDocsSiteMarkdown(sitePath);
  return { exists: Boolean(docsTarget) };
}

function routeToDocsSiteMarkdown(sitePath) {
  const normalized = sitePath.replace(/^\/+|\/+$/gu, "");
  const parts = normalized.split("/");
  const lang = parts[0];
  if (lang !== "ja" && lang !== "en") {
    return undefined;
  }
  const routeParts = parts.slice(1);
  const candidates = routeParts.length === 0
    ? [join(docsSiteContentRoot, lang, "README.md"), join(docsSiteContentRoot, lang, "index.md")]
    : [
        join(docsSiteContentRoot, lang, ...routeParts) + ".md",
        join(docsSiteContentRoot, lang, ...routeParts, "index.md"),
        join(docsSiteContentRoot, lang, ...routeParts, "README.md"),
      ];
  return candidates.find((candidate) => existsSync(candidate));
}

function markdownOrAssetExists(absolutePath) {
  if (existsSync(absolutePath)) {
    return true;
  }
  if (!extname(absolutePath)) {
    return existsSync(`${absolutePath}.md`)
      || existsSync(join(absolutePath, "index.md"))
      || existsSync(join(absolutePath, "README.md"));
  }
  return false;
}

function markdownLinks(markdown) {
  const links = [];
  function visit(node) {
    if (node.type === "link" || node.type === "image") links.push({ href: node.url });
    node.children?.forEach(visit);
  }
  visit(unified().use(remarkParse).parse(markdown));
  return links;
}

function isIgnoredHref(href) {
  return /^(?:[a-z][a-z0-9+.-]*:|#|data:)/iu.test(href);
}

function hrefWithoutHashOrQuery(href) {
  const [withoutHash] = href.split("#", 1);
  const [withoutQuery] = withoutHash.split("?", 1);
  return withoutQuery;
}

function collectFiles(dir, predicate) {
  const entries = readdirSync(dir, { withFileTypes: true });
  const files = [];
  for (const entry of entries) {
    const fullPath = join(dir, entry.name);
    if (entry.isDirectory()) {
      files.push(...collectFiles(fullPath, predicate));
    } else if (entry.isFile() && predicate(fullPath)) {
      files.push(fullPath);
    }
  }
  return files.sort((a, b) => a.localeCompare(b));
}

function basenameWithoutVspec(filePath) {
  return filePath.split(/[\\/]/u).pop().replace(/\.vspec\.md$/u, "");
}

function repoPath(filePath) {
  return relative(root, filePath).split(/[\\/]/u).join("/");
}
