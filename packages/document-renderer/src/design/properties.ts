import type { MarkVSpecParseResult, RendererMessages } from "@markvspec/core";
import { escapeHtml, renderTable } from "../index.js";

// Only suppress keys whose complete value is already represented by a dedicated column.
export function renderAdditionalProperties(result: MarkVSpecParseResult, messages: RendererMessages): string {
  const rows: string[][] = [];
  function collect(items: typeof result.formGroups | typeof result.validations | typeof result.rules | typeof result.errorCodes, columns: string[]) {
    for (const item of items) {
      const values = Object.entries(item.properties).flatMap(([key, value]) =>
        columns.includes(key) ? [] : [value].flat().map((entry, index) => ({
          line: item.propertyLocations[key]?.[index]?.line ?? 0,
          text: key + ": " + entry
        }))
      );
      const marker = [item.properties.marker].flat().find(Boolean);
      if (values.length || marker) rows.push([escapeHtml(item.id), escapeHtml(marker ?? "-"), values.sort((a, b) => a.line - b.line)
        .map(entry => `<code>${escapeHtml(entry.text)}</code>`).join("<br>") || "-"]);
    }
  }
  collect(result.formGroups, ["marker", "fields", "field", "submit"]);
  collect(result.validations, ["marker", "target", "inputs", "input", "run", "check", "when", "message", "error code"]);
  collect(result.rules, ["marker", "message", "messages", "description"]);
  collect(result.errorCodes, ["marker", "target", "message", "display", "business rule"]);
  return rows.length ? `<section class="doc-section"><h2>${escapeHtml(messages.properties)}</h2>${renderTable([messages.id, messages.markers, messages.properties], rows)}</section>` : "";
}
