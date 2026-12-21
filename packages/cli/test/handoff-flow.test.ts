import assert from "node:assert/strict";
import { mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import test from "node:test";
import { main } from "../src/index.js";

const book = "../../examples/01-basics/book.vspec.md";
const login = "../../examples/04-real-world-screens/login-basic.vspec.md";
const flow = (html: string, doc = "d1") => {
  assert.ok(html.includes('href="#' + doc + '-flow"'));
  return html.split('id="' + doc + '-flow"')[1].split('id="' + doc + '-views"')[0];
};

test("handoff diagrams link every occurrence to its own source row, including related screens", async t => {
  const dir = mkdtempSync(join(tmpdir(),"handoff-flow-"));
  t.after(() => rmSync(dir,{recursive:true,force:true}));
  assert.equal(await main(["export","html",book,"--format=handoff","--related",login,"--out",dir]),0);
  const html = readFileSync(join(dir,"book.handoff.html"),"utf8");
  assert.doesNotMatch(html,/<script/iu);
  assert.match(html,/default-src 'none'; style-src 'unsafe-inline'; base-uri 'none'; form-action 'none'/u);
  const primary = flow(html);
  assert.match(primary,/状態遷移図 · SCR-BOOK.*★ 初期 ready.*sent.*waiting.*success · 201 created.*done.*failure · 503 unavailable.*failed.*A-Reserve.*sent.*waiting/su);
  assert.equal(primary.match(/class="flow-edge"/gu)?.length,4);
  assert.match(html,/id="d1-l92".*?href="#d1-route-1">遷移図 T1.1.*?href="#d1-route-4">遷移図 T1.4/su);
  const other = flow(html,"d2");
  assert.match(other,/SCR-LOGIN.*A-SubmitLogin.*↻ send-failed.*A-HandleLoginResponse.*failure · 401 invalid credentials.*unavailable · 5xx or timeout/su);
  assert.doesNotMatch(other,/SCR-HOME|SCR-PASSWORD-RESET|href="#d1-/u);
  for (const [,doc,id,target] of html.matchAll(/class="flow-edge" id="(d\d+)-route-(\d+)".*?href="#(d\d+-l\d+)"/gsu)) {
    const row = html.split('id="' + target + '"')[1].split("</tr>")[0];
    assert.ok(row.includes('href="#' + doc + '-route-' + id + '"'));
  }
});

test("long labels and dense repeated loops stay distinct, navigation alone keeps the destination without a diagram", async t => {
  const dir = mkdtempSync(join(tmpdir(),"handoff-loops-"));
  t.after(() => rmSync(dir,{recursive:true,force:true}));
  const file = join(dir,"screen.vspec.md");
  const source = readFileSync("../../examples/01-basics/hello-screen.vspec.md","utf8");
  const render = async (text: string) => {
    writeFileSync(file,text);
    assert.equal(await main(["export","html",file,"--format=handoff","--out",dir]),0);
    return readFileSync(join(dir,"screen.handoff.html"),"utf8");
  };
  const label = "LongLabel".repeat(16);
  const steps = Array.from({length:18},(_,i) => "- case: result-" + i + "\n  - state: idle").join("\n");
  const dense = flow(await render(source.replace("A-Continue Continue","A-Continue " + label).replace("- state: idle",steps)));
  assert.equal(dense.split(label).length - 1,18);
  assert.equal(dense.match(/↻ result-/gu)?.length,18);
  const cases = flow(await render(source.replaceAll("idle","SCR-LOCAL") + "\n#### Otherwise\n- state: SCR-LOCAL\n"));
  assert.equal(cases.match(/class="flow-edge"/gu)?.length,2);
  assert.match(cases,/↻ otherwise/u);
  const implicit = await render(source.replace("#### From\n- idle\n",""));
  assert.doesNotMatch(implicit,/d1-flow|class="flow-edge"/u);
  assert.match(implicit,/No start state specified/u);
  const empty = await render(source.replace("- state: idle","- navigate: SCR-NEXT"));
  assert.match(empty,/No explicit in-screen transitions.*href="#d1-actions".*SCR-NEXT/su);
  assert.doesNotMatch(empty,/d1-flow|class="flow-edge"|Could not render|Follow a destination/u);
});

test("the overview and diagram agree on initial display even with a different partial default", async t => {
  const dir = mkdtempSync(join(tmpdir(),"handoff-initial-"));
  t.after(() => rmSync(dir,{recursive:true,force:true}));
  const file = join(dir,"initial.vspec.md");
  const source = readFileSync("../../examples/01-basics/hello-screen.vspec.md","utf8")
    .replace("locale: en","locale: en\ndefault-state: ready");
  for (const declarations of ["idle\n- ready","ready\n- idle*"]) {
    writeFileSync(file,source.replace("idle*",declarations));
    assert.equal(await main(["export","html",file,"--format=handoff","--out",dir]),0);
    const html = readFileSync(join(dir,"initial.handoff.html"),"utf8");
    assert.match(html,/Initial view <a href="#d1-l\d+">idle<\/a>/u);
    assert.match(flow(html),/class="flow-node flow-initial">★ Initial idle.*>ready</su);
    assert.doesNotMatch(flow(html),/★ Initial ready/u);
  }
});
