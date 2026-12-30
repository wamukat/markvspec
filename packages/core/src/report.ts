import type { MarkVSpecDiagnostic } from "./types.js";

export function reportError(diagnostics: MarkVSpecDiagnostic[], message: string, line: number | undefined): void {
  diagnostics.push({ severity: "error", message, line });
}

export function reportWarning(diagnostics: MarkVSpecDiagnostic[], message: string, line: number | undefined): void {
  diagnostics.push({ severity: "warning", message, line });
}
