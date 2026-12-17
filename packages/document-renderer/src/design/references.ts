export interface DocumentReferenceInfo {
  path?: string;
  pdfPath?: string;
  displayPath?: string;
  title?: string;
  status?: string;
}

export function isPartialId(value: string): boolean {
  return /^PRT-[\p{L}\p{N}-]+$/u.test(value);
}
