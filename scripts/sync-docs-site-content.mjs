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
  if (relativePath === "README.md") {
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

  if (parts.length === 0 || parts[0] === "README.md") {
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
  return `/markvspec/examples/${relativeToExamples}`.replace(/\/{2,}/gu, "/");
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

function convertLinks(sourcePath, markdown) {
  return markdown.replace(/(?<!!)\[([^\]]+)\]\(([^)\s]+)(?:\s+"[^"]*")?\)/gu, (match, label, href) => {
    return `[${label}](${convertHref(sourcePath, href)})`;
  });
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
  if (lang === "ja") {
    return [
      "---",
      `title: ${quoteYaml(title)}`,
      `description: ${quoteYaml("画面の配置と操作の結果を一つの Markdown ファイルに書き、VS Code で仕様書とプレビューを並べて確認できます。")}`,
      "template: splash",
      "hero:",
      `  title: ${quoteYaml("MarkVSpec")}`,
      `  tagline: ${quoteYaml("Markdown で画面仕様を書き、プレビューで確かめる")}`,
      "  image:",
      "    html: |",
      '      <figure class="reservation-demo">',
      '        <figcaption>本の予約 <span>ボタンの表示例</span></figcaption>',
      '        <code>- disabled when: waiting</code>',
      '        <div>予約前 <span>この本を予約</span></div>',
      '        <div>返事待ち <span>この本を予約</span></div>',
      '      </figure>',
      "  actions:",
      `    - text: ${quoteYaml("予約画面を作ってみる")}`,
      "      link: /markvspec/ja/start/first-screen/#reservation",
      "      icon: right-arrow",
      "      variant: primary",
      `    - text: ${quoteYaml("VS Code ではじめる")}`,
      "      link: /markvspec/ja/start/",
      "      variant: secondary",
      "---",
      "",
      "",
    ].join("\n");
  }

  return [
    "---",
    `title: ${quoteYaml(title)}`,
    `description: ${quoteYaml("Describe a screen’s layout and behavior in one Markdown file. Review the specification alongside its live preview in VS Code.")}`,
    "template: splash",
    "hero:",
    `  title: ${quoteYaml("MarkVSpec")}`,
    `  tagline: ${quoteYaml("Write a screen specification in Markdown and preview it as you edit")}`,
    "  actions:",
    `    - text: ${quoteYaml("Start")}`,
    "      link: /markvspec/en/start/",
    "      icon: right-arrow",
    "      variant: primary",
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
  let siteBody = convertLinks(sourcePath, body);
  if (relativePath === "reference/grammar.md") {
    siteBody = siteBody.replace(/```ebnf/gu, "```text");
  }
  return `${frontmatter}${siteBody.trimEnd()}\n`;
}

function buildGeneratedFiles() {
  const generated = new Map();
  for (const lang of languages) {
    const sourceRoot = join(docsRoot, lang);
    for (const sourcePath of collectMarkdownFiles(sourceRoot)) {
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
