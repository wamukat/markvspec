import type { List, RootContent } from "mdast";
import { grammarSectionForTitle, type GrammarSectionKind } from "./grammar-definition.js";
import { parseMarkdownDocument } from "./markdown-document.js";
import { isStandaloneHtmlCommentBlock } from "./markdown-html-comments.js";

export type ReaderSourceKind =
  | "blank" | "frontMatter" | "heading" | "item" | "property"
  | "prose" | "code" | "comment" | "unknown";

export interface ReaderSourceLine {
  /** One-based occurrence within this source. Repeated names never replace an earlier entry. */
  line: number;
  /** Inclusive extent of the heading, list item or block beginning here. */
  endLine: number;
  raw: string;
  kind: ReaderSourceKind;
  section?: string;
  sectionKind?: GrammarSectionKind | "Unknown";
  parentLine?: number;
  depth?: number;
  key?: string;
  /** Heading text or the literal value on this line, before semantic normalization. */
  value?: string;
}

export interface ReaderSource {
  /** Source order, including blank lines. Access a parser location with lines[location.line - 1]. */
  lines: ReaderSourceLine[];
}

/**
 * Inventory syntax, not interpreted facts. A key-shaped list item need not be a
 * recognized DSL property. The semantic model owns that decision and defaults.
 */
export function readerSource(source: string): ReaderSource {
  const document = parseMarkdownDocument(source, []);
  const lines: ReaderSourceLine[] = document.lines.map((raw, index) => ({
    line: index + 1,
    endLine: index + 1,
    raw,
    kind: index < document.bodyStartIndex ? "frontMatter" : raw.trim() ? "unknown" : "blank"
  }));

  // Sections and declarations are sibling Markdown nodes. Restore their
  // enclosing heading chain without treating headings inside code as syntax.
  const stack: Array<ReaderSourceLine & { depth: number }> = [];
  for (const heading of document.headings) {
    if (heading.line <= document.bodyStartIndex) continue;
    const current = lines[heading.line - 1];
    if (!current) continue;
    let enclosing = stack.at(-1);
    while (enclosing && enclosing.depth >= heading.depth) {
      enclosing.endLine = heading.line - 1;
      stack.pop();
      enclosing = stack.at(-1);
    }
    current.kind = "heading";
    current.value = heading.text;
    if (enclosing) current.parentLine = enclosing.line;
    stack.push(Object.assign(current, { depth: heading.depth }));
  }
  for (const heading of stack) heading.endLine = lines.length;

  let section: ReaderSourceLine | undefined;
  let parent: ReaderSourceLine | undefined;
  for (const row of lines) {
    if (row.kind === "heading") {
      if (row.depth === 1) section = undefined;
      if (row.depth === 2) {
        section = row;
        section.sectionKind = grammarSectionForTitle(row.value ?? "")?.kind ?? "Unknown";
      }
      parent = row;
    } else if (parent) {
      row.parentLine = parent.line;
    }
    if (section) {
      row.section = section.value;
      row.sectionKind = section.sectionKind;
    }
  }

  function listItems(list: List, outer?: number): void {
    for (const item of list.children) {
      const pos = item.position;
      if (!pos) continue;
      const row = lines[pos.start.line - 1];
      if (!row || row.kind === "frontMatter") continue;
      // Compact "- - nested" occupies one physical line. Keep its full raw
      // text rather than manufacturing a self-reference or another location.
      if (outer !== row.line) {
        if (outer) row.parentLine = outer;
        row.endLine = pos.end.line;
        const literal = row.raw.slice(pos.start.column - 1).replace(/^(?:[-+*]|\d+[.)])\s*/u, "");
        const pair = /^([^:]+?):(?:\s+(.*)|$)/u.exec(literal);
        row.kind = pair ? "property" : "item";
        if (pair) row.key = pair[1].trim();
        row.value = pair ? pair[2] ?? "" : literal;
      }
      for (const child of item.children) block(child, row.line);
    }
  }

  function block(node: RootContent, outer?: number): void {
    if (node.type === "list") return listItems(node, outer);
    const pos = node.position;
    if (!pos || pos.start.line <= document.bodyStartIndex) return;
    const kind = blockKind(node);
    for (let n = pos.start.line; n <= pos.end.line; n++) {
      const row = lines[n - 1];
      if (!row || row.kind === "heading" || n === outer) continue;
      if (row.kind !== "blank" || kind === "comment" || kind === "code") row.kind = kind;
      if (n === pos.start.line) {
        row.endLine = pos.end.line;
        if (outer) row.parentLine = outer;
      } else {
        row.parentLine = pos.start.line;
      }
    }
  }

  for (const node of document.tree.children) block(node);
  return { lines };
}

function blockKind(node: RootContent): ReaderSourceKind {
  if (node.type === "paragraph") return "prose";
  if (node.type === "code") return "code";
  if (node.type === "html" && isStandaloneHtmlCommentBlock({ type: node.type, text: node.value })) {
    return "comment";
  }
  return "unknown";
}
