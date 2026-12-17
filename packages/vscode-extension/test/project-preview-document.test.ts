import { existsSync, readFileSync } from "node:fs";
import { resolve } from "node:path";
import assert from "node:assert/strict";
import test from "node:test";
import { loadMarkVSpecProject } from "@markvspec/core";
import { renderProjectDesignDocumentHtml } from "@markvspec/document-renderer/design/project-preview-document";

test("renders project document HTML without importing the VS Code extension facade", () => {
  const projectPath = resolve("../../packages/core/test-fixtures/parse-output-coverage/project/markvspec.project.md");
  const project = loadMarkVSpecProject(readFileSync(projectPath, "utf8"), {
    projectPath,
    readFile: (path) => existsSync(path) ? readFileSync(path, "utf8") : undefined
  });

  const html = renderProjectDesignDocumentHtml(project);

  assert.match(html, /PRJ-COVERAGE-SENTINEL/);
  assert.match(html, /<h3>Project Overview<\/h3>[\s\S]*Project lead sentinel for project-level preview and export coverage\./);
  assert.match(html, /<h2>Project Notes<\/h2>[\s\S]*<h3>Notes<\/h3>[\s\S]*Project notes sentinel for project preview only\./);
  assert.match(html, /<h3>Operations Memo<\/h3>[\s\S]*Project custom note sentinel for project preview only\./);
  assert(html.indexOf("Project Notes") < html.indexOf("Templates"), "Project Notes should render before Templates");
  assert.match(html, /Project Transition Diagram/);
  assert.match(html, /SCR_COVERAGE_PROJECT --&gt;/);
});

test("project diagram and table share a resolved screen while showing the original path", () => {
  const project = loadMarkVSpecProject(`---
id: PRJ-SITE
type: project
title: Site
screens:
  - id: SCR-LIST
    path: list.vspec.md
  - id: SCR-DETAIL
    path: detail.vspec.md
---
# PRJ-SITE Site`, {
    readFile: (path) => path === "list.vspec.md" ? `---
id: SCR-LIST
type: screen
title: List
---
# SCR-LIST List

## States
- idle*

## Actions
### A-Show Show
#### From
- idle
#### P1: Process Show
- navigate: /detail?id=2&lang=en#top` : `---
id: SCR-DETAIL
type: screen
title: Detail
route: /detail
---
# SCR-DETAIL Detail

## States
- idle*`
  });
  const html = renderProjectDesignDocumentHtml(project);
  assert.match(html, /SCR_LIST --&gt;\|&quot;A-Show Show&quot;\| SCR_DETAIL/u);
  assert.match(html, /<td>screen<\/td><td>.*SCR-DETAIL.*<br><code>\/detail\?id=2&amp;lang=en#top<\/code><\/td>/u);
});
