// Score anonymous HTML candidates after the exporter suite has built its tests.
// No answer file is read. The caller must preserve predictions before unblinding.
import { readFileSync, writeFileSync } from "node:fs";
import { resolve } from "node:path";
import { changedDescriptions } from "../../../packages/exporter/dist-test/test/receipt-prose.js";
import { actionIssues } from "../../../packages/exporter/dist-test/test/receipt-actions.js";
import { contractIssues } from "../../../packages/exporter/dist-test/test/receipt-contracts.js";
import { viewIssues } from "../../../packages/exporter/dist-test/test/receipt-views.js";

const [dir, destination] = process.argv.slice(2);
if (!dir || !destination) throw Error("Usage: node receipt.mjs trial-directory predictions.json");
const entries = JSON.parse(readFileSync(resolve(dir, "map.json"), "utf8"));
if (!entries || Array.isArray(entries) || !Object.keys(entries).length) throw Error("Missing trial cases");
const results = Object.create(null);
for (const [id, filename] of Object.entries(entries)) {
  if (!/^[a-z0-9_-]+$/i.test(id) || typeof filename !== "string" || !/^[a-z-]+\.html$/.test(filename)) {
    throw Error("Invalid trial entry: " + id);
  }
  const name = filename.slice(0, -5);
  const html = readFileSync(resolve(dir, id + ".html"), "utf8");
  const issues = [actionIssues, contractIssues, viewIssues].flatMap(check => check(name, html));
  const folder = ["login-basic", "profile-edit-rich"].includes(name) ? "04-real-world-screens" : "03-actions";
  const source = readFileSync(new URL(`../../../examples/${folder}/${name}.vspec.md`, import.meta.url), "utf8");
  results[id] = { issues, review: changedDescriptions(source, html) };
}
writeFileSync(destination, JSON.stringify(results, null, 2) + "\n", { flag: "wx" });
