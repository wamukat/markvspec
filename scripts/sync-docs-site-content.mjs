import { loadExampleCatalog } from "./example-catalog.mjs";
import { rewriteLinks } from "./rewrite-docs-links.mjs";
import {
  existsSync,
  mkdirSync,
  readdirSync,
  readFileSync,
  rmSync,
  writeFileSync,
} from "node:fs";
import { dirname, join, relative, resolve } from "node:path";
import { fileURLToPath } from "node:url";

const root = resolve(dirname(fileURLToPath(import.meta.url)), "..");
const docsRoot = join(root, "docs");
const docsSiteRoot = join(root, "docs-site", "src", "content", "docs");
const languages = ["en", "ja"];
const checkOnly = process.argv.includes("--check");
const catalogPaths = new Set(loadExampleCatalog(root).examples.map((entry) => entry.path));

function toPosixPath(filePath) {
  return filePath.split(/[\\/]/u).join("/");
}

function quoteYaml(value) {
  return JSON.stringify(value);
}

function isMarkdownFile(filePath) {
  return filePath.endsWith(".md");
}

function collectFiles(dir, predicate) {
  if (!existsSync(dir)) {
    return [];
  }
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

function collectMarkdownFiles(dir) {
  const entries = readdirSync(dir, { withFileTypes: true });
  const files = [];
  for (const entry of entries) {
    const fullPath = join(dir, entry.name);
    if (entry.isDirectory()) {
      if (entry.name === "maintainers") {
        continue;
      }
      files.push(...collectMarkdownFiles(fullPath));
    } else if (entry.isFile() && isMarkdownFile(entry.name)) {
      files.push(fullPath);
    }
  }
  return files.sort((a, b) => a.localeCompare(b));
}

function siteRelativePathForSource(lang, sourcePath) {
  const relativePath = toPosixPath(relative(join(docsRoot, lang), sourcePath));
  if (relativePath === "README.md" || relativePath === "manual/index.md") {
    return "index.md";
  }
  return relativePath;
}

function siteUrlForDocsPath(targetPath) {
  const relativeToDocs = toPosixPath(relative(docsRoot, targetPath));
  const [lang, ...parts] = relativeToDocs.split("/");
  if (!languages.includes(lang)) {
    return null;
  }

  if (parts.join("/") === "manual/index.md" || parts.length === 0 || parts[0] === "README.md") {
    return `/markvspec/${lang}/`;
  }

  const pathParts = [...parts];
  const last = pathParts[pathParts.length - 1];
  if (last === "index.md") {
    pathParts.pop();
  } else if (last?.endsWith(".md")) {
    pathParts[pathParts.length - 1] = last.slice(0, -3);
  }

  return `/markvspec/${lang}/${pathParts.join("/")}/`.replace(/\/{2,}/gu, "/");
}

function siteUrlForExamplesPath(targetPath) {
  const relativeToExamples = toPosixPath(relative(join(root, "examples"), targetPath));
  if (relativeToExamples.startsWith("../")) {
    return null;
  }
  const publishedPath = catalogPaths.has(`examples/${relativeToExamples}`)
    ? `source/${relativeToExamples}`
    : relativeToExamples;
  return `/markvspec/examples/${publishedPath}`.replace(/\/{2,}/gu, "/");
}

function splitHref(rawHref) {
  const hashIndex = rawHref.indexOf("#");
  if (hashIndex === -1) {
    return { path: rawHref, hash: "" };
  }
  return { path: rawHref.slice(0, hashIndex), hash: rawHref.slice(hashIndex) };
}

function isExternalHref(href) {
  return /^(?:[a-z][a-z0-9+.-]*:|#|\/)/iu.test(href);
}

function convertHref(sourcePath, rawHref) {
  const { path: hrefPath, hash } = splitHref(rawHref);
  if (isExternalHref(rawHref) || hrefPath === "") {
    return rawHref;
  }

  const targetPath = resolve(dirname(sourcePath), hrefPath);
  const download = toPosixPath(relative(join(root, "docs-site/public/manual-files"), targetPath));
  if (!download.startsWith("../")) return `/markvspec/manual-files/${download}${hash}`;
  const docsHref = siteUrlForDocsPath(targetPath);
  if (docsHref) {
    return `${docsHref}${hash}`;
  }

  const examplesHref = siteUrlForExamplesPath(targetPath);
  if (examplesHref) {
    return `${examplesHref}${hash}`;
  }

  return rawHref;
}

function extractTitle(markdown, sourcePath) {
  const lines = markdown.split("\n");
  const headingIndex = lines.findIndex((line) => /^#\s+\S/u.test(line));
  if (headingIndex === -1) {
    throw new Error(`Missing H1 heading in ${toPosixPath(relative(root, sourcePath))}`);
  }
  const title = lines[headingIndex].replace(/^#\s+/u, "").trim();
  const body = [...lines.slice(0, headingIndex), ...lines.slice(headingIndex + 1)].join("\n").replace(/^\n+/u, "");
  return { title, body };
}

function indexFrontmatter(lang, title) {
  if (lang === "ja") return pageFrontmatter(title);
  return [
    "---",
    `title: ${quoteYaml(title)}`,
    `description: ${quoteYaml("Describe a screen’s layout and behavior in one Markdown file. Review the specification alongside its live preview in VS Code.")}`,
    "hero:",
    `  title: ${quoteYaml("MarkVSpec")}`,
    `  tagline: ${quoteYaml("Write a screen specification in Markdown and preview it as you edit")}`,
    "  actions:",
    `    - text: ${quoteYaml("Explore the concepts")}`,
    "      link: /markvspec/en/concepts/",
    "      icon: right-arrow",
    "      variant: primary",
    `    - text: ${quoteYaml("Start")}`,
    "      link: /markvspec/en/start/",
    "      variant: secondary",
    "---",
    "",
    "",
  ].join("\n");
}

function pageFrontmatter(title) {
  return ["---", `title: ${quoteYaml(title)}`, "---", "", ""].join("\n");
}

function renderSiteMarkdown(lang, sourcePath) {
  const source = readFileSync(sourcePath, "utf8");
  const { title, body } = extractTitle(source, sourcePath);
  const relativePath = siteRelativePathForSource(lang, sourcePath);
  const frontmatter = relativePath === "index.md" ? indexFrontmatter(lang, title) : pageFrontmatter(title);
  const home = lang === "ja" && relativePath === "index.md";
  let siteBody = rewriteLinks(body, href => convertHref(sourcePath, href),
    href => home && href.startsWith("../../assets/") ? href.slice(3) : href);
  if (relativePath === "reference/grammar.md") {
    siteBody = siteBody.replace(/```ebnf/gu, "```text");
  }
  return `${frontmatter}${siteBody.trimEnd()}\n`;
}

function buildGeneratedFiles() {
  const generated = new Map();
  for (const lang of languages) {
    const roots = lang === "ja" ? ["manual", "concepts", "reference"] : [""];
    for (const sourcePath of roots.flatMap(dir => collectMarkdownFiles(join(docsRoot, lang, dir)))) {
      const relativePath = siteRelativePathForSource(lang, sourcePath);
      generated.set(`${lang}/${relativePath}`, Buffer.from(renderSiteMarkdown(lang, sourcePath)));
    }
  }
  for (const sourcePath of collectFiles(join(docsRoot, "assets"), (filePath) => !isMarkdownFile(filePath))) {
    generated.set(`assets/${toPosixPath(relative(join(docsRoot, "assets"), sourcePath))}`, readFileSync(sourcePath));
  }
  return generated;
}

function readCurrentSiteFiles() {
  const current = new Map();
  for (const filePath of collectFiles(docsSiteRoot, () => true)) {
    current.set(toPosixPath(relative(docsSiteRoot, filePath)), readFileSync(filePath));
  }
  return current;
}

function checkDrift(generated, current) {
  const issues = [];
  for (const key of [...generated.keys()].sort((a, b) => a.localeCompare(b))) {
    if (!current.has(key)) {
      issues.push(`missing: docs-site/src/content/docs/${key}`);
    } else if (!current.get(key).equals(generated.get(key))) {
      issues.push(`changed: docs-site/src/content/docs/${key}`);
    }
  }
  for (const key of [...current.keys()].sort((a, b) => a.localeCompare(b))) {
    if (!generated.has(key)) {
      issues.push(`stale: docs-site/src/content/docs/${key}`);
    }
  }
  return issues;
}

function writeGeneratedFiles(generated) {
  rmSync(docsSiteRoot, { recursive: true, force: true });

  for (const [relativePath, content] of generated) {
    const outputPath = join(docsSiteRoot, relativePath);
    mkdirSync(dirname(outputPath), { recursive: true });
    writeFileSync(outputPath, content);
  }
}

const generated = buildGeneratedFiles();

if (checkOnly) {
  const issues = checkDrift(generated, readCurrentSiteFiles());
  if (issues.length > 0) {
    console.error("docs-site content is out of sync with docs/.");
    console.error(issues.map((issue) => `- ${issue}`).join("\n"));
    console.error("Run `npm run sync:docs-site` before local preview/build. Generated docs-site content is not committed.");
    process.exit(1);
  }
  console.log(`docs-site content is in sync with docs/ (${generated.size} files).`);
} else {
  writeGeneratedFiles(generated);
  console.log(`Synced ${generated.size} files from docs/ to docs-site/src/content/docs/.`);
}
