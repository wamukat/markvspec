import assert from "node:assert/strict";
import { mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import test from "node:test";
import { main } from "../src/index.js";

function rows(html: string) {
  assert.ok(html.includes('href="#project-transitions"'));
  return html.split('id="project-transitions"')[1].split("</table>")[0].split("<tr>").slice(2);
}

test("account navigation keeps both return states and links to the exact action, step and directive", async t => {
  const dir = mkdtempSync(join(tmpdir(),"handoff-account-"));
  t.after(() => rmSync(dir,{recursive:true,force:true}));
  const project = "../../examples/07-project-documents/account-project.vspec.project.md";
  assert.equal(await main(["export","html",project,"--format=handoff","--out",dir]),0);
  const html = readFileSync(join(dir,"account-project.project.handoff.html"),"utf8");
  const routes = rows(html);
  const diagram = html.split('id="project-map"')[1].split('id="project-transitions"')[0];
  assert.match(diagram,/Group 1 · 2 screens/u);
  assert.match(diagram,/href="#project-route-1">First row · T1</u);
  assert.match(diagram,/href="#node-d1">Diagram · SCR-/u);
  assert.match(diagram,/href="#d1">Details · SCR-/u);
  assert.match(diagram,/Isolated screens · 0/u);
  assert.equal(diagram.match(/class="arrow"/gu)?.length,2);
  assert.match(diagram,/href="#node-d1".*?>T2<.*?>T3</u);
  for (const prefix of ["d1","d2"]) {
    assert.ok(diagram.includes('id="node-' + prefix + '"'));
    assert.ok(diagram.includes('href="#' + prefix + '"'));
    assert.ok(html.split('<header id="' + prefix + '">')[1].split("</nav>")[0].includes('href="#node-' + prefix + '"'));
  }
  assert.equal(routes.length,3);
  assert.match(routes[0],/SCR-ACCOUNT-DASHBOARD.*idle.*A-OpenSettings.*P1 Open settings screen.*selected.*SCR-ACCOUNT-SETTINGS/u);
  for (const [i,state] of ["idle","saved"].entries()) {
    assert.match(routes[i+1],/SCR-ACCOUNT-SETTINGS.*A-BackToDashboard.*P1 Return to dashboard.*selected.*SCR-ACCOUNT-DASHBOARD/u);
    assert.ok(routes[i+1].includes('data-label="Start state">' + state + '</td>'));
  }
  for (const [i,row] of routes.entries()) {
    assert.ok(diagram.includes('id="map-project-route-' + (i+1) + '"'));
    assert.ok(row.includes('href="#map-project-route-' + (i+1) + '"'));
    const key = row.match(/href="#(d\d+-l\d+)">L\d+/u)![1];
    const detail = html.split('id="' + key + '"')[1].split("</tr>")[0];
    assert.ok(detail.includes('href="#project-route-' + (i+1) + '"'));
  }
});

test("project navigation distinguishes ambiguous and unresolved routes, self, external, repeated case labels and errors", async t => {
  const dir = mkdtempSync(join(tmpdir(),"handoff-routes-"));
  t.after(() => rmSync(dir,{recursive:true,force:true}));
  const project = join(dir,"vspec.project.md");
  const hello = readFileSync("../../examples/01-basics/hello-screen.vspec.md","utf8");
  const ids = ["HELLO","TWO","THREE"];
  writeFileSync(project,["---","id: PRJ-TEST","type: project","title: Test","locale: ja","screens:",
    ...ids.flatMap(id => ["  - id: SCR-" + id,"    path: " + id + ".vspec.md"]),"---","","# PRJ-TEST Test"].join("\n"));
  for (const id of ids) writeFileSync(join(dir,id + ".vspec.md"),hello.replaceAll("SCR-HELLO","SCR-" + id)
    .replace("/hello",id === "HELLO" ? "/hello" : "/shared"));
  const run = () => main(["export","html",project,"--format=handoff","--out",dir]);
  const read = () => readFileSync(join(dir,"vspec.project.handoff.html"),"utf8");
  assert.equal(await run(),0);
  assert.match(read(),/該当する遷移はありません/u);
  assert.match(read(),/孤立画面 · 3/u);
  assert.doesNotMatch(read(),/href="#project-route-1"/u);
  const source = join(dir,"HELLO.vspec.md");
  writeFileSync(source,hello.replaceAll("idle","SCR-HELLO"));
  assert.equal(await run(),0);
  assert.match(read(),/該当する遷移はありません/u);
  const spec = hello.replace("- state: idle",[
    "- case: local","  - navigate: /hello?q=1&x=2#here",
    "- case: maybe","  - navigate: /shared?v=2",
    "- case: unknown","  - navigate: /absent",
    "- case: away","  - navigate: https://example.org/test",
    "#### P2: Process Retry","- case: local","  - navigate: SCR-HELLO"
  ].join("\n"));
  writeFileSync(source,spec);
  assert.equal(await run(),0);
  const output = read();
  const routes = rows(output);
  const diagram = output.split('id="project-map"')[1].split('id="project-transitions"')[0];
  assert.match(diagram,/孤立画面 · 3/u);
  assert.match(diagram,/href="#node-d1">図内 · SCR-/u);
  assert.match(diagram,/href="#d1">詳細 · SCR-/u);
  assert.match(diagram,/href="#project-route-1">先頭行 · T1</u);
  assert.match(diagram,/自己宛 .*?>T1<.*?>T5</u);
  assert.match(diagram,/候補が複数 · \/shared\?v=2/u);
  assert.match(diagram,/外部 · https:/u);
  assert.match(diagram,/未登録 · \/absent/u);
  assert.equal(routes.length,5);
  assert.match(routes[0],/P1 Stay.*local.*自己宛.*SCR-HELLO.*\/hello\?q=1&amp;x=2#here/u);
  assert.match(routes[1],/候補が複数・未確定.*\/shared\?v=2.*SCR-TWO.*SCR-THREE/u);
  assert.doesNotMatch(routes[1],/href="#d[23]"/u);
  assert.match(routes[2],/未登録.*\/absent/u);
  assert.match(routes[3],/外部.*https:\/\/example.org\/test/u);
  assert.match(routes[4],/P2 Retry.*local.*自己宛/u);
  writeFileSync(source,spec.replace("navigate: SCR-HELLO","navigate: SCR-MISSING"));
  assert.equal(await run(),1);
  assert.equal(read(),output);
});

test("project diagram groups incoming-only screens with their sources and repeats a large fan-out", async t => {
  const dir = mkdtempSync(join(tmpdir(),"handoff-map-"));
  t.after(() => rmSync(dir,{recursive:true,force:true}));
  const project = join(dir,"vspec.project.md");
  const hello = readFileSync("../../examples/01-basics/hello-screen.vspec.md","utf8");
  const ids = ["A","B","C","D","E","F","G","H","I"];
  writeFileSync(project,["---","id: PRJ-MAP","type: project","title: Map","screens:",
    ...ids.flatMap(id => ["  - id: SCR-" + id,"    path: " + id + ".vspec.md"]),"---","","# PRJ-MAP Map"].join("\n"));
  for (const id of ids) {
    const targets = id === "B" ? [...Array<string>(9).fill("A"),"C","D","E","F"] : id === "G" ? ["H"] : [];
    const actions = targets.map((to,i) => "- case: to" + to + i + "\n  - navigate: SCR-" + to).join("\n");
    writeFileSync(join(dir,id + ".vspec.md"),hello.replaceAll("SCR-HELLO","SCR-" + id)
      .replace("/hello","/" + id).replace("- state: idle",actions || "- state: idle"));
  }
  assert.equal(await main(["export","html",project,"--format=handoff","--out",dir]),0);
  const html = readFileSync(join(dir,"vspec.project.handoff.html"),"utf8");
  const diagram = html.split('id="project-map"')[1].split('id="project-transitions"')[0];
  assert.match(diagram,/Group 1 · 6 screens/u);
  assert.match(diagram,/Group 2 · 2 screens/u);
  assert.match(diagram,/Isolated screens · 1/u);
  assert.equal(diagram.match(/id="node-/gu)?.length,9);
  assert.equal(diagram.match(/ · End</gu)?.length,6);
  assert.equal(diagram.match(/class="arrow"/gu)?.length,6);
  assert.match(diagram,/Same connection .*?>T9</u);
  assert.match(diagram,/SCR-B<[^]*?\(continued\)[^]*?>T12</u);
});
