import type { MarkdownDocument } from "./markdown-document.js";
import type { MarkVSpecDiagnostic } from "./types.js";

export function addUnknownFrontMatterDiagnostics(
  document: MarkdownDocument,
  knownKeys: ReadonlySet<string>,
  diagnostics: MarkVSpecDiagnostic[]
): void {
  for (const [key, value] of Object.entries(document.frontMatterData)) {
    if (knownKeys.has(key)) {
      continue;
    }
    const line = document.frontMatterLines.get(key) ?? 1;
    if (isScalarValue(value)) {
      diagnostics.push({
        severity: "info",
        code: "frontMatter.representedExtension",
        message: `Extension item in Front Matter: ${key}: ${String(value)}. This is not a standard MarkVSpec key, but it is preserved in Front Matter metadata.`,
        line
      });
      continue;
    }
    diagnostics.push({
      severity: "warning",
      code: "frontMatter.unsupportedExtension",
      message: `Unsupported Front Matter extension field ${key}. Unknown Front Matter fields must use scalar values to be preserved.`,
      line
    });
  }
}

function isScalarValue(value: unknown): value is string | number | boolean {
  return typeof value === "string" || typeof value === "number" || typeof value === "boolean";
}
