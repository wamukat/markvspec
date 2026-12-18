import { fromMarkdown } from "mdast-util-from-markdown";

// Only rewrite destinations of authored links. Keep code, titles and
// the original Markdown layout intact, including links inside GFM tables.
export function rewriteLinks(markdown, convert, image = href => href) {
  const edits = [];
  function walk(node) {
    for (const child of node.children ?? []) walk(child);
    if (node.type === "link" || node.type === "image") {
      const { start, end } = node.position;
      const raw = markdown.slice(start.offset, end.offset);
      const pos = raw.indexOf("](", node.children?.at(-1)?.position.end.offset - start.offset || 0);
      if (pos < 0) return;
      const offset = start.offset + pos + 2;
      const href = node.type === "image" ? image(node.url) : convert(node.url);
      if (href !== node.url) {
        const suffix = raw.slice(pos + 2);
        const prefix = suffix.match(/^\s*<?/u)[0];
        const from = offset + prefix.length;
        const length = prefix.endsWith("<") ? suffix.indexOf(">", prefix.length) - prefix.length
          : suffix.slice(prefix.length, -1).match(/^\S*/u)[0].length;
        edits.push([from, from + length, href]);
      }
    }
  }
  walk(fromMarkdown(markdown));
  for (const [from, to, href] of edits.reverse()) {
    markdown = markdown.slice(0, from) + href + markdown.slice(to);
  }
  return markdown;
}
