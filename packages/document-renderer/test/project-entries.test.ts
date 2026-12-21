import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";
import { buildReaderModel } from "@markvspec/core";
import { renderHandoffHtml } from "../src/design/handoff.js";

const entry = "account-project.vspec.project.md";
const template = "templates/account-shell.vspec.md";
const dashboard = "screens/account-dashboard.vspec.md";
const settings = "screens/account-settings.vspec.md";
function account() {
  return new Map([entry, template, settings, dashboard, "partials/account-summary.partial.vspec.md"]
    .map(file => [file, readFileSync("../../examples/07-project-documents/" + file, "utf8")]));
}

function render(sources: Map<string,string>) {
  const result = buildReaderModel({ entry, sources });
  assert.ok(result.ok, JSON.stringify(result.diagnostics));
  return renderHandoffHtml(result);
}

test("project contents distinguish registration from references and link both ways", () => {
  const html = render(account());
  const contents = html.split('id="project-map"')[0];
  assert.ok(contents.includes("Registered screens (2)"));
  assert.match(contents,/SCR-ACCOUNT-DASHBOARD<.*Account Dashboard.*>\/account<.*screens\/account-dashboard.*#index-l10.*SCR-ACCOUNT-SETTINGS<.*Account Settings.*>\/account\/settings</su);
  assert.match(contents,/Registered templates \(1\).*TPL-ACCOUNT-SHELL<.*Account Shell.*>loaded<.*templates\/account-shell/su);
  assert.match(contents,/References only \(1\).*Partial.*PRT-ACCOUNT-SUMMARY.*partials\/account-summary/su);
  for (const id of ["SCR-ACCOUNT-DASHBOARD","SCR-ACCOUNT-SETTINGS","TPL-ACCOUNT-SHELL","PRT-ACCOUNT-SUMMARY"]) {
    const links = [...contents.matchAll(new RegExp('href="#(d[0-9]+)">' + id + '<','gu'))];
    assert.equal(links.length,1);
    const prefix = links[0][1];
    assert.ok(contents.includes('id="entry-' + prefix + '"'));
    assert.ok(html.split('<header id="' + prefix + '">')[1].split("</nav>")[0].includes('href="#entry-' + prefix + '"'));
  }
});

test("Japanese entries preserve registration order with identical titles and omitted route", () => {
  const sources = account();
  sources.set(entry,sources.get(entry)!.replace("type: project","type: project\nlocale: ja"));
  const title = "共有".repeat(35);
  for (const path of [dashboard,settings]) {
    sources.set(path,sources.get(path)!.replace(/^title: .+$/mu,"title: " + title).replace("route: /account/settings\n",""));
  }
  const contents = render(sources).split('id="project-map"')[0];
  assert.ok(contents.includes("登録画面（2件）"));
  assert.equal(contents.split(title).length,3);
  assert.ok(contents.includes('href="#index-l12">登録名 Account Dashboard</a>'));
  assert.match(contents,/SCR-ACCOUNT-DASHBOARD<.*>\/account<.*SCR-ACCOUNT-SETTINGS<.*>未指定<.*登録テンプレート（1件）.*読み込み済み.*参照のみ（1件）/su);
});

test("a missing registered template blocks handoff", () => {
  const sources = account();
  sources.delete(template);
  assert.equal(buildReaderModel({ entry,sources }).ok,false);
});

test("a template loaded through screen sources alone remains outside registration", () => {
  const sources = account();
  sources.set(entry,sources.get(entry)!.replace(/templates:.*?screens:/su,"screens:")
    .replaceAll("    template: TPL-ACCOUNT-SHELL\n",""));
  const contents = render(sources).split('id="project-map"')[0];
  assert.match(contents,/Registered templates \(0\).*References only \(2\).*Template<br>loaded.*TPL-ACCOUNT-SHELL</su);
});

for (const [kind,id,path] of [
  ["partial","PRT-ACCOUNT-SUMMARY","partials/account-summary.partial.vspec.md"],
  ["template","TPL-ACCOUNT-SHELL",template]
]) {
  test("a " + kind + " registered as a screen blocks handoff at the project path", () => {
    const sources = account();
    sources.set(entry,sources.get(entry)!.replace(/templates:.*?\n---/su,
      "screens:\n  - id: " + id + "\n    path: " + path + "\n---"));
    const result = buildReaderModel({ entry,sources });
    assert.equal(result.ok,false);
    assert.ok(result.diagnostics.some(d => d.severity === "error" && d.sourcePath === entry && d.line === 7 &&
      d.message.includes(id) && d.message.includes(kind) && d.message.includes("screen")));
  });
}
