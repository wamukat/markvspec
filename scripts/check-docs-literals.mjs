// Compare what readers can copy with the authored examples, not just href targets.
import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import { pathToFileURL } from "node:url";
import { fromMarkdown } from "mdast-util-from-markdown";
import { parse } from "parse5";
import menu from "../docs-site/src/manual.json" with { type: "json" };
import { japaneseSource, japaneseRoute } from "../docs-site/src/routes.mjs";

const known = [
  ["manual/find", "--fail-on-warnings", "—fail-on-warnings", 2448],
  ...["manual/share", "reference/output"].map(page =>
    [page, "[補足](docs/rules.pdf)", "[補足](/markvspec/ja/" + page.split("/")[0] + "/docs/rules.pdf/)", 2449]),
];

function *walk(node) {
  yield node;
  for (const child of node.children ?? node.childNodes ?? []) yield* walk(child);
}

function options(text) {
  return text.match(/(?<![\w-])(?:--|[—–−－])[\da-zA-Z][\w-]*/gu) ?? [];
}

function links(text) {
  return text.match(/!?\[[^\]\n]*\]\([^) \n]+\)/gu) ?? [];
}

function count(values) {
  const result = new Map();
  for (const value of values) result.set(value, (result.get(value) ?? 0) + 1);
  return result;
}

export function inspect(page, markdown, html, strict = false) {
  const nodes = [...walk(fromMarkdown(markdown))];
  const source = nodes.flatMap(n => {
    if (n.type === "text") return options(n.value);
    if (n.type === "inlineCode" || n.type === "code") return [...options(n.value), ...links(n.value)];
    return [];
  });
  const article = [...walk(parse(html))].find(n =>
    n.attrs?.some(a => a.name === "class" && a.value.split(/\s+/).includes("sl-markdown-content")));
  if (!article) throw new Error(page + ": missing rendered article");
  let hasText = false;
  const tokens = [];
  function collect(n) {
    if (["style", "script", "template"].includes(n.tagName)) return;
    if (n.tagName === "code") {
      const text = [...walk(n)].map(c => ["div", "br"].includes(c.tagName) ? "\n" : c.value ?? "").join("");
      if (text.trim()) hasText = true;
      tokens.push(...options(text), ...links(text));
    } else if (n.nodeName === "#text") {
      if (n.value.trim()) hasText = true;
      tokens.push(...options(n.value));
    } else for (const c of n.childNodes ?? []) collect(c);
  }
  collect(article);
  if (!hasText) throw new Error(page + ": empty article");
  const before = count(source);
  const after = count(tokens);
  const diff = new Map([...new Set([...source, ...tokens])].map(t =>
    [t, (before.get(t) ?? 0) - (after.get(t) ?? 0)]));
  const warnings = [];
  if (!strict) {
    for (const [path, old, changed, id] of known) {
      if (path === page && diff.get(old) === 1 && diff.get(changed) === -1 &&
          before.get(old) === 1 && after.get(changed) === 1) {
        warnings.push(page + " #" + id + " " + old + " → " + changed);
        diff.delete(old);
        diff.delete(changed);
      }
    }
  }
  return { warnings, errors: [...diff].filter(([, n]) => n !== 0).map(([t]) =>
    page + " " + t + " source=" + (before.get(t) ?? 0) + " rendered=" + (after.get(t) ?? 0)) };
}

if (process.argv[1] && import.meta.url === pathToFileURL(resolve(process.argv[1])).href) {
  const pages = Object.values(menu).flat().map(japaneseSource);
  if (!pages.length) throw new Error("Empty Japanese manual");
  for (const page of pages) {
    const result = inspect(page, readFileSync("docs/ja/" + page + ".md", "utf8"),
      readFileSync("_site/ja/" + japaneseRoute(page) + "index.html", "utf8"),
      process.argv.includes("--strict"));
    for (const s of result.warnings) console.warn("Known:", s);
    for (const s of result.errors) console.error("Mismatch:", s);
    if (result.errors.length) process.exitCode = 1;
  }
  console.log("Japanese pages checked:", pages.length);
}
