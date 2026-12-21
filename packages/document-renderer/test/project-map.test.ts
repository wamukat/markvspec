import assert from "node:assert/strict";
import test from "node:test";
import { projectMap } from "../src/design/handoff-map.js";

test("a diagram layout failure keeps the two alternative paths available", () => {
  const screens = new Map<never,never>();
  screens.values = () => { throw new Error("layout failed"); };
  const result = projectMap({ screens, routes: [] }, (_,en) => en);
  assert.equal(result.mapped,false);
  assert.match(result.html,/Could not lay out screens and arrows/u);
  assert.match(result.html,/href="#index".*href="#project-transitions"/u);
});
