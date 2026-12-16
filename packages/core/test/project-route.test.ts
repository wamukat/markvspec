import assert from "node:assert/strict";
import test from "node:test";
import { buildProjectTransitionGraph, loadMarkVSpecProject, renderProjectTransitionMermaid } from "../src/index.js";

function loadProject(destination: string, routes: string[]) {
  const screens = ["/home", ...routes].map((route, i) => ({
    id: `SCR-PAGE${i}`,
    path: `page${i}.vspec.md`,
    route
  }));
  const files = new Map(screens.map(({ id, path, route }, i) => [path, `---
id: ${id}
type: screen
title: ${id}
route: "${route}"
---

# ${id} ${id}

## States

- idle*
${i === 0 ? `
## Actions

### A-Go Go

#### From
- idle
#### P1: Process Go
- navigate: ${destination}
` : ""}`]));
  return loadMarkVSpecProject(`---
id: PRJ-SITE
type: project
title: Site
screens:
${screens.map(({ id, path }) => `  - id: ${id}\n    path: ${path}`).join("\n")}
---

# PRJ-SITE Site
`, { readFile: (path) => files.get(path) });
}

test("matches a unique route by exact path and preserves the original navigation", () => {
  for (const target of ["/items", "/items?sort=name", "/items#details", "/items?page=2#details"]) {
    const project = loadProject(target, ["/items?sort=date#top"]);
    const graph = buildProjectTransitionGraph(project);
    assert.equal(graph.edges.length, 1);
    assert.equal(graph.edges[0].target, "SCR-PAGE1");
    assert.equal(graph.edges[0].targetType, "screen");
    assert.equal(graph.edges[0].originalTarget, target);
    assert.match(renderProjectTransitionMermaid(graph), /SCR_PAGE0 -->\|"A-Go Go"\| SCR_PAGE1/u);
  }
});

test("warns with all candidate IDs and leaves an ambiguous route unresolved", () => {
  const project = loadProject("/items#details", ["/items", "/items?sort=date"]);
  const graph = buildProjectTransitionGraph(project);
  assert.equal(graph.edges[0].target, "/items#details");
  assert.equal(graph.edges[0].targetType, "external");
  assert(project.diagnostics.some((d) => d.severity === "warning" && d.line === graph.edges[0].location.line &&
    d.message.includes("ambiguous route /items#details") && d.message.includes("SCR-PAGE1, SCR-PAGE2")));
});

test("keeps absolute URLs and unmatched paths external without guessing placeholders", () => {
  for (const target of ["/items/", "/ITEMS", "/items/12", "https://example.org/items", "//example.org/items"]) {
    const project = loadProject(target, ["/items", "/items/{id}", "https://example.org/items", "//example.org/items"]);
    const edge = buildProjectTransitionGraph(project).edges[0];
    assert.equal(edge.targetType, "external");
    assert.equal(edge.target, target);
    assert.equal(edge.originalTarget, undefined);
  }
});
