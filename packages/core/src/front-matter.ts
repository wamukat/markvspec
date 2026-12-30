export { isMap, isScalar, LineCounter, parseDocument } from "yaml";
import { frontmatterFromMarkdown } from "mdast-util-frontmatter";
import { frontmatter } from "micromark-extension-frontmatter";

export const markdownOptions = {
  extensions: [frontmatter("yaml")],
  mdastExtensions: [frontmatterFromMarkdown("yaml")]
};
