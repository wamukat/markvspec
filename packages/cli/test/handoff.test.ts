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
