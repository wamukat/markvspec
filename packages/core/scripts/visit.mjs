// Alias.resolve only needs nodes in document order, including keys. It
// resolves repeated anchors to the last definition preceding the alias.
import { isCollection, isPair } from "./nodes/identity.js";

export function visit(doc, visitor) {
  function walk(node) {
    if (isPair(node)) {
      walk(node.key);
      walk(node.value);
    } else if (node) {
      visitor.Node(null, node);
      if (isCollection(node)) node.items.forEach(walk);
    }
  }
  walk(doc.contents);
}
