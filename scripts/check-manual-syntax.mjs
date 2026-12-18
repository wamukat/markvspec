// Compare the public tables directly with the runtime, independently of older reference files.
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { grammarSectionDefinitions, grammarStructuredItemDefinitionsByContext } from "../packages/core/dist/grammar-definition.js";
import { elementAcceptsOptions, elementTypeRegistry } from "../packages/core/dist/index.js";

const source = readFileSync(new URL("../docs/ja/manual/syntax.md", import.meta.url), "utf8");
function columnAfter(header) {
  assert.ok(source.includes(header), header);
  return source.split(header)[1].trim().split("\n\n")[0].split("\n").slice(1)
    .map(row => [...row.split("|")[2].matchAll(/`([^`]+)`/gu)].map(match => match[1]));
}
for (const {order, title} of grammarSectionDefinitions) {
  const heading = ({Layout: "Layout: mobile", Slot: "Slot: main"})[title] ?? title;
  assert.ok(source.includes("| " + order + " | `## " + heading + "` |"), heading);
}
const contexts = Object.entries(grammarStructuredItemDefinitionsByContext);
assert.deepEqual(columnAfter("| 場所 | 標準の項目や見出し |"), contexts.map(([context, keys]) =>
  // The parser still recognizes these old block labels for migration diagnostics.
  keys.filter(key => key.classification === "canonical" &&
    !(context === "action.process-syntax" && ["content", "input"].includes(key.key))).map(key => key.key)));
const types = [...elementTypeRegistry].sort(([a], [b]) => a.localeCompare(b));
assert.deepEqual(columnAfter("| 型 | 型別の項目 |"), types.map(([name, entry]) => [
  ...entry.properties,
  // A nested list is handled separately from scalar properties.
  ...(elementAcceptsOptions(name) ? ["options"] : []),
]));
const reference = readFileSync(new URL("../docs/ja/reference/elements.md", import.meta.url), "utf8");
const withOptions = [...reference.matchAll(/^\| \[`(\w+)`\]\(.*?\|.*?\|[^|]*`options`[^|]*\|$/gmu)].map(m => m[1]);
assert.deepEqual(withOptions.sort(), types.map(([name]) => name).filter(elementAcceptsOptions).sort());
assert.deepEqual([...source.matchAll(/^\| \[(\w+)\]\(gallery.md#part-/gmu)].map(m => m[1]), types.map(([name]) => name));
console.log("Public manual:", grammarSectionDefinitions.length, "sections,", contexts.length, "contexts,", types.length, "types.");
