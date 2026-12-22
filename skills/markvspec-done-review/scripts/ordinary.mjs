// Compare anonymous ordinary standalone documents with same-version output
// and the frozen input. Never read an answer key or overwrite a prediction.
import { readFileSync, writeFileSync } from "node:fs";
import { resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { renderStandaloneHtmlForFile } from "../../../packages/exporter/dist-test/src/index.js";
import { ordinaryFacts, ordinaryChanges, sourceIssues } from "../../../packages/exporter/dist-test/test/ordinary.js";

const [trial, destination, reference] = process.argv.slice(2);
if (!trial || !destination) throw Error("Usage: node ordinary.mjs trial predictions.json [reference-directory]");
const entries = JSON.parse(readFileSync(resolve(trial, "map.json"), "utf8"));
if (!entries || typeof entries !== "object" || Array.isArray(entries) || !Object.keys(entries).length) throw Error("Missing trials");
const root = fileURLToPath(new URL("../../../", import.meta.url));
const read = path => readFileSync(path, "utf8");
const results = Object.create(null);
const cache = new Map();
for (const [id, name] of Object.entries(entries)) {
  try {
    if (!/^[a-z0-9_-]+$/i.test(id) || typeof name !== "string" ||
      !/^(ja|en)\/(form-submit-flow|single-field-validation|profile-edit-rich|login-basic|shared|parallel-initial-load)\.html$/.test(name)) {
      throw Error("Unknown trial entry");
    }
    if (!cache.has(name)) {
      const [lang, stem] = name.slice(0, -5).split("/");
      const ja = stem === "shared" ? "packages/exporter/test/fixtures/ordinary/ja" : process.env.MARKVSPEC_ORDINARY_JA;
      if (lang === "ja" && !ja) throw Error("Set MARKVSPEC_ORDINARY_JA to the frozen Japanese source directory");
      const folder = lang === "ja" ? ja :
        /^(login|profile)/.test(stem) ? "examples/04-real-world-screens" : "examples/03-actions";
      const file = resolve(root, folder, stem + ".vspec.md");
      const source = read(file);
      const normal = ordinaryFacts(reference ? read(resolve(reference, name)) : renderStandaloneHtmlForFile(file).html);
      if (!normal.actions || !normal.figures) throw Error("Unsupported reference structure");
      cache.set(name, { source, normal, existing: sourceIssues(source, normal) });
    }
    const { source, normal, existing } = cache.get(name);
    const candidate = ordinaryFacts(read(resolve(trial, id + ".html")));
    if (!candidate.sections) throw Error("Unsupported document structure");
    const changes = ordinaryChanges(normal, candidate);
    const sourceReview = [];
    const gaps = sourceIssues(source, candidate, sourceReview);
    for (const item of sourceReview) {
      const path = item.split(" ")[0];
      if (!changes.review.some(change => change.startsWith(path + " "))) changes.review.push(item);
    }
    results[id] = { ...changes, existing, gaps };
  } catch (error) {
    results[id] = { missing: String(error) };
  }
}
writeFileSync(destination, JSON.stringify(results, null, 2) + "\n", { flag: "wx" });
