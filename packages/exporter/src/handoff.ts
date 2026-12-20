import { buildReaderModel, type ReaderInput } from "@markvspec/core";
import { renderHandoffHtml } from "@markvspec/document-renderer/design/handoff";
import { printHandoffPdf } from "./handoff-print.js";

/** Caller owns input discovery and publication. Return no artifact on diagnostic failure. */
export async function exportHandoff(input: ReaderInput, format: "html" | "pdf") {
  const result = buildReaderModel(input);
  if (!result.ok) return result;
  const html = renderHandoffHtml(result);
  const bytes = format === "pdf" ? await printHandoffPdf(html) : new TextEncoder().encode(html);
  return { ok: true as const, diagnostics: result.diagnostics, bytes };
}
