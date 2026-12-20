import { buildReaderModel, type ReaderDocument, type ReaderInput, type ReaderResult } from "@markvspec/core";
import { renderHandoffHtml } from "@markvspec/document-renderer/design/handoff";
import { printHandoffPdf } from "./handoff-print.js";

/** Caller owns input discovery and publication. Return no artifact on diagnostic failure. */
export async function exportHandoff(input: ReaderInput, format: "html" | "pdf") {
  const result = buildReaderModel(input);
  if (!result.ok) return result;
  const bytes = await renderHandoffBytes(result, format);
  return { ok: true as const, diagnostics: result.diagnostics, bytes };
}

export async function renderHandoffBytes(result: Extract<ReaderResult, { ok: true }>, format: "html" | "pdf", screens?: ReaderDocument[]) {
  const html = renderHandoffHtml(result, screens);
  return format === "pdf" ? printHandoffPdf(html) : new TextEncoder().encode(html);
}
