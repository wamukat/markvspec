import assert from "node:assert/strict";
import { mkdtempSync, mkdirSync, readdirSync, readFileSync, rmSync, symlinkSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import test from "node:test";
import { main } from "../src/index.js";

const example = readFileSync("../../examples/04-real-world-screens/login-basic.vspec.md","utf8");

test("handoff is opt-in and does not share the classic output path", async t => {
  const root = mkdtempSync(join(tmpdir(), "markvspec-format-"));
  t.after(() => rmSync(root,{recursive:true,force:true}));
  const source = join(root,"login.vspec.md");
  writeFileSync(source,example);
  const args = ["export","html",source,"--out",root];
  assert.equal(await main(args),0);
  const classic = readFileSync(join(root,"login.html"),"utf8");
  assert.equal(await main([...args,"--format=classic"]),0);
  assert.equal(await main([...args,"--format","handoff"]),0);
  assert.equal(readFileSync(join(root,"login.html"),"utf8"),classic);
  const target = join(root,"login.handoff.html");
  const output = readFileSync(target,"utf8");
  assert.match(output,/id="d1-f10"/u);
  for (const bad of [["--format"],["--format","other"],["--format=handoff","--format=classic"],
    ["--format=handoff","--messages","custom.json"]]) assert.equal(await main([...args,...bad]),1);
  writeFileSync(source,"# Invalid");
  assert.equal(await main([...args,"--format","handoff"]),1);
  assert.equal(readFileSync(target,"utf8"),output);
});

test("collisions, an invalid batch member, symlink targets and unavailable PDF tools preserve prior files", async t => {
  const root = mkdtempSync(join(tmpdir(),"markvspec-stage-"));
  t.after(() => rmSync(root,{recursive:true,force:true}));
  const source = join(root,"source.vspec.md");
  const out = join(root,"out");
  mkdirSync(out);
  writeFileSync(source,example);
  writeFileSync(join(out,"source.vspec.md"),example);
  const target = join(out,"source.handoff.html");
  writeFileSync(target,"prior");
  const args = ["export","html",source,"--format","handoff","--out",out];
  assert.equal(await main([...args,join(out,"source.vspec.md")]),1);
  const broken = join(root,"z.vspec.md");
  writeFileSync(broken,"# Invalid");
  assert.equal(await main([...args,broken]),1);
  assert.equal(readFileSync(target,"utf8"),"prior");
  if (process.platform !== "win32") {
    rmSync(target);
    symlinkSync(source,target);
    assert.equal(await main(args),1);
    assert.equal(readFileSync(source,"utf8"),example);
  }
  const pdf = join(out,"source.handoff.pdf");
  writeFileSync(pdf,"original");
  const previous = process.env.MARKVSPEC_PDF_BROWSER;
  try {
    process.env.MARKVSPEC_PDF_BROWSER = join(root,"missing");
    assert.equal(await main(["export","pdf",...args.slice(2)]),1);
  } finally {
    if (previous === undefined) delete process.env.MARKVSPEC_PDF_BROWSER;
    else process.env.MARKVSPEC_PDF_BROWSER = previous;
  }
  assert.equal(readFileSync(pdf,"utf8"),"original");
  assert.deepEqual(readdirSync(out).sort(),["source.handoff.html","source.handoff.pdf","source.vspec.md"]);
});

test("the bare project index is not skipped when exporting it alongside its screen", async t => {
  const root = mkdtempSync(join(tmpdir(),"markvspec-index-"));
  t.after(() => rmSync(root,{recursive:true,force:true}));
  const file = join(root,"vspec.project.md");
  writeFileSync(file,[
    "---","id: PRJ-TEST","type: project","title: Test","screens:",
    "  - id: SCR-HELLO","    path: hello.vspec.md","---","","# PRJ-TEST Test"
  ].join("\n"));
  writeFileSync(join(root,"hello.vspec.md"), readFileSync("../../examples/01-basics/hello-screen.vspec.md","utf8"));
  assert.equal(await main(["export","html",root,"--out",root,"--format","handoff"]),0);
  assert.match(readFileSync(join(root,"vspec.project.handoff.html"),"utf8"),/SCR-HELLO/u);
  assert.ok(readdirSync(root).includes("hello.handoff.html"));
});

test("handoff resolves sibling sources when the CLI input uses a workspace alias", async t => {
  const original = process.cwd();
  const root = mkdtempSync(join(tmpdir(), "markvspec-root-"));
  t.after(() => {
    process.chdir(original);
    rmSync(root, { recursive: true, force: true });
  });
  const work = join(root, "work");
  const alias = join(root, "alias");
  mkdirSync(join(work, "index"), { recursive: true });
  symlinkSync(work, alias, "junction");
  writeFileSync(join(work, "hello.vspec.md"), readFileSync("../../examples/01-basics/hello-screen.vspec.md"));
  const file = join(alias, "index", "vspec.project.md");
  writeFileSync(file, [
    "---","id: PRJ-TEST","type: project","title: Test","screens:",
    "  - id: SCR-HELLO","    path: ../hello.vspec.md","---","","# PRJ-TEST Test"
  ].join("\n"));
  process.chdir(work);
  assert.equal(await main(["export", "html", file, "--out", root, "--format", "handoff"]), 0);
  assert.match(readFileSync(join(root, "vspec.project.handoff.html"), "utf8"), /Hello MarkVSpec/u);
});

test("related handoff matches complete publications without following navigation or scanning siblings", async t => {
  const root = mkdtempSync(join(tmpdir(), "markvspec-related-"));
  t.after(() => rmSync(root,{recursive:true,force:true}));
  const fixture = (name: string) => readFileSync("../../examples/08-contracts/" + name + ".vspec.md","utf8");
  const screen = (name: string, text = fixture(name)) => {
    const path = join(root,name + ".vspec.md");
    writeFileSync(path,text);
    return path;
  };
  const enroll = screen("enroll"), review = screen("review"), receipt = screen("receipt");
  screen("private",fixture("enroll").replaceAll("SCR-ENROLL","SCR-PRIVATE"));
  const target = join(root,"enroll.handoff.html");
  const read = () => readFileSync(target,"utf8");
  const args = ["export","html",enroll,"--out",root,"--format=handoff"];
  const run = (...others:string[]) => main([...args,...others.flatMap(path => ["--related",path])]);
  assert.equal(await run(),0);
  assert.match(read(),/outside the scope of this document/u);
  assert.doesNotMatch(read(),/id="transfers"/u);
  assert.equal(await run(receipt),0);
  assert.match(read(),/Publishing screen not supplied/u);
  assert.doesNotMatch(read(),/review\.vspec\.md/u);
  assert.equal(await run(review,receipt),0);
  const output = read();
  assert.equal(output.match(/id="transfer-\d+-\d+"/gu)?.length,8);
  assert.match(output,/href="#transfer-1-42">Restore · SCR-REVIEW.A-Go.P1.read/u);
  assert.match(output,/href="#transfer-1-51">Discard · SCR-REVIEW.A-Go.P1.accepted/u);
  assert.match(output,/Restore and consume · SCR-RECEIPT/u);
  assert.match(output,/Transfer order in case 2/u);
  assert.match(output,/href="#model-2-55">model.receipt · object/u);
  assert.match(output,/id="model-2-55">SCR-RECEIPT/u);
  assert.match(output,/model.receipt.number<.{0,120}string\?.{0,120}receipt.vspec.md · L59/u);
  assert.match(output,/Required when .*model.receipt.number/u);
  assert.doesNotMatch(output,/PRIVATE|private\.vspec|Publishing screen not supplied/u);
  assert.ok(!output.includes(root));
  const index = join(root,"vspec.project.md");
  writeFileSync(index,"# Index");
  const alias = screen("duplicate",fixture("enroll"));
  for (const paths of [[review,enroll],[review,review],[root],[index],[alias],["*.vspec.md"]]) {
    assert.equal(await run(...paths),1);
  }
  assert.equal(await main([...args,review,"--related",receipt]),1);
  assert.equal(await main([...args.slice(0,-1),"--related",review]),1);
  for (const invalid of [
    fixture("review").replace("P1.next.draft","P1.other.draft"),
    fixture("review").replace("name: string","name: boolean"),
    fixture("review").replace("draft: object","draft: string"),
    fixture("review").replace("  - save: attempt","  - save: attempt = ${model.draft}\n  - save: attempt")
  ]) {
    screen("review",invalid);
    assert.equal(await run(review),1);
    assert.equal(read(),output);
  }
  // A second publication with the same last component and a distinct scope.
  screen("review",fixture("review").replace("save: completion","save: draft").replace("Through confirmation","Other scope"));
  assert.equal(await run(review),0);
  assert.match(read(),/Other scope/u);
  assert.match(read(),/SCR-REVIEW.A-Go.P1.accepted.draft/u);
  assert.match(read(),/No use declared in supplied screens/u);
});

test("related diagnostics use the owning screen even for colliding relative file names", async t => {
  const root = mkdtempSync(join(tmpdir(),"markvspec-sources-"));
  t.after(() => rmSync(root,{recursive:true,force:true}));
  const sub = join(root,"other");
  mkdirSync(sub);
  const fixture = (name:string) => readFileSync("../../examples/" + name + ".vspec.md","utf8");
  const source = join(root,"enroll.vspec.md");
  writeFileSync(source,fixture("08-contracts/enroll"));
  const args = ["export","html",source,"--format","handoff","--out",root,"--related"];
  const output = () => readFileSync(join(root,"enroll.handoff.html"),"utf8");
  for (const name of ["review.vspec.md","enroll.vspec.md"]) {
    const target = join(sub,name);
    writeFileSync(target,fixture("08-contracts/review").replace("name: string","name: string\n    - extra: string"));
    assert.equal(await main([...args,target]),0);
    assert.ok(output().includes('href="#transfer-1-42">SCR-REVIEW · ' + name + ' · L42</a>'));
    assert.ok(!output().includes(root));
  }
  const host = join(sub,"profile.vspec.md");
  writeFileSync(host,fixture("05-reuse/profile-page-with-template"));
  writeFileSync(join(sub,"template-shell.vspec.md"),fixture("05-reuse/template-shell"));
  writeFileSync(join(sub,"enroll.vspec.md"),fixture("05-reuse/profile-summary.partial")
    .replace("locale: en","locale: en\ncustom: value"));
  writeFileSync(host,readFileSync(host,"utf8").replace("profile-summary.partial.vspec.md","enroll.vspec.md"));
  assert.equal(await main([...args,host]),0);
  const diagnostics = output().split('id="diagnostics"')[1].split('id="transfers"')[0];
  assert.match(diagnostics,/SCR-[^ ]+ · enroll\.vspec\.md · L6/u);
  assert.doesNotMatch(diagnostics,/href="#d1-l6"/u);
  assert.ok(!output().includes(root));
});

test("related exports reject parent paths that resolve through a different symlink target", async t => {
  if (process.platform === "win32") return t.skip("POSIX symlink traversal");
  const root = mkdtempSync(join(tmpdir(),"markvspec-alias-"));
  t.after(() => rmSync(root,{recursive:true,force:true}));
  mkdirSync(join(root,"foo","bar"),{recursive:true});
  symlinkSync(join(root,"foo","bar"),join(root,"alias"));
  const selected = root + "/alias/../review.vspec.md";
  const review = readFileSync("../../examples/08-contracts/review.vspec.md","utf8");
  const source = join(root,"enroll.vspec.md");
  writeFileSync(source,readFileSync("../../examples/08-contracts/enroll.vspec.md","utf8"));
  writeFileSync(join(root,"foo","review.vspec.md"),review);
  writeFileSync(join(root,"review.vspec.md"),review.replace("Through confirmation","PRIVATE_SCOPE"));
  for (const [entry,related] of [[source,selected],[selected,source]]) {
    assert.equal(await main(["export","html",entry,"--format","handoff","--related",related,"--out",root]),1);
  }
  assert.ok(!readdirSync(root).some(file => file.endsWith(".html")));
});
