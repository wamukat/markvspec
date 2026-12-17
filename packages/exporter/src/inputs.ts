import type { MarkVSpecDiagnostic } from "@markvspec/core";
import { basename, dirname, isAbsolute, relative, resolve } from "node:path";
import { readFileSync } from "node:fs";

export function resolveFrontMatterMessagesPath(sourcePath: string, frontMatterPath: string | undefined): { path?: string; diagnostics: MarkVSpecDiagnostic[] } {
  if (!frontMatterPath) {
    return { diagnostics: [] };
  }
  if (isAbsolute(frontMatterPath)) {
    return {
      diagnostics: [{
        severity: "warning",
        message: `Renderer message file in front matter must be relative to the MarkVSpec file: ${frontMatterPath}.`,
        line: 1
      }]
    };
  }

  const sourceDir = dirname(resolve(sourcePath));
  const resolvedPath = resolve(sourceDir, frontMatterPath);
  if (!isPathWithin(resolvedPath, sourceDir)) {
    return {
      diagnostics: [{
        severity: "warning",
        message: `Renderer message file in front matter is outside the MarkVSpec file directory: ${frontMatterPath}.`,
        line: 1
      }]
    };
  }

  return { path: frontMatterPath, diagnostics: [] };
}

export function readTextFile(path: string): string | undefined {
  try {
    return readFileSync(path, "utf8");
  } catch {
    return undefined;
  }
}

export function isMarkVSpecProjectPath(path: string): boolean {
  return path.endsWith(".vspec.project.md") || basename(path) === "vspec.project.md";
}

function isPathWithin(path: string, root: string): boolean {
  const absolutePath = resolve(path);
  const absoluteRoot = resolve(root);
  const relativePath = relative(absoluteRoot, absolutePath);
  return relativePath === "" || Boolean(relativePath && !relativePath.startsWith("..") && !isAbsolute(relativePath));
}
