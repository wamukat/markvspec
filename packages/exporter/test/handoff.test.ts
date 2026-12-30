import assert from "node:assert/strict";
import { readFileSync, readdirSync } from "node:fs";
import test from "node:test";
import { load } from "cheerio";
import { exportHandoff } from "../src/index.js";

const examples = new Map(readdirSync("../../examples", { recursive: true, encoding: "utf8" })
  .filter(f => /vspec(?:\.project)?\.md$/u.test(f))
  .map(f => [f.replaceAll("\\","/"),readFileSync("../../examples/"+f,"utf8")]));

function sourceLine(source: string, declaration: string): number {
  const lines = source.split("\n");
  const index = lines.indexOf(declaration);
  assert.notEqual(index, -1, declaration);
  assert.equal(lines.lastIndexOf(declaration), index, declaration + " must identify a unique source line");
  return index + 1;
}

async function render(entry: string, sources = examples) {
  const result = await exportHandoff({entry,sources},"html");
  assert.ok(result.ok,entry + " " + JSON.stringify(result.diagnostics));
  return load(new TextDecoder().decode(result.bytes));
}

test("every example and project has unique offline targets and no live content", async () => {
  for (const entry of examples.keys()) {
    const $ = await render(entry);
    const ids = $("[id]").toArray().map(node => $(node).attr("id"));
    const targets = new Set(ids);
    assert.equal(targets.size,ids.length,entry);
    for (const node of $("[href]")) {
      const href = $(node).attr("href")!;
      assert.ok(href.startsWith("#") && targets.has(href.slice(1)),entry + " " + href);
    }
    assert.equal($("script, [src], iframe, [onclick], [onerror], object, form").length,0);
    assert.ok($("main figure").length,entry);
  }
});

test("login errors are local to the corresponding mobile and desktop examples (#2505)", async () => {
  const $ = await render("04-real-world-screens/login-basic.vspec.md");
  const views = $("figure");
  assert.equal(views.length,12);
  for (const [id, example] of [["E-AuthErrorBanner","idle-auth-error"],["E-RequestErrorBanner","idle-request-error"],
    ["E-ValidationMessage","idle-validation-error"]]) {
    const found = views.filter((_,node) => $(node).find('[data-mm-id="L-MessageArea"] [data-mm-id="'+id+'"]').length > 0);
    assert.equal(found.length,2,id);
    for (const node of found) assert.ok($(node).find("figcaption").text().includes(example));
  }
  assert.match(views.eq(3).text(),/The email address or password is incorrect/u);
  for (const offset of [0,6]) {
    const standard = views.eq(offset).prev();
    assert.match(standard.text(), /invalid.*no transition specified/u);
    const targets = views.eq(offset+3).prev().find("a").filter((_,a) => $(a).text() === "L-MessageArea");
    assert.equal(targets.length,1);
    assert.equal(targets.attr("href"),offset ? "#d1-l109" : "#d1-l55");
    for (const result of ["failure", "unavailable"]) {
      const back = $("a").filter((_, node) => $(node).text() === "A-HandleLoginResponse P1 " + result);
      assert.ok(back.length);
      assert.ok($(back.attr("href")!).text().includes(result));
    }
  }
});

test("Japanese outcome links reach the branch, its definition and the return figure", async () => {
  const text = readFileSync("../../design/2512/automatic/transfer.vspec.md.txt","utf8");
  const $ = await render("sample.vspec.md", new Map([["sample.vspec.md",text]]));
  assert.equal($("html").attr("lang"),"ja");
  const summary = $("table").first();
  for (const [label, name] of [["invalid","invalid"],["send-failed","send-failed"],["409","business-rule-violation"],["503","failure"]]) {
    const a = summary.find("td:nth-child(3) a").filter((_,node) => $(node).text().includes(label));
    assert.equal(a.length,1,label);
    assert.ok($(a.attr("href")!).is("h5"));
    assert.ok($(a.attr("href")!).text().includes(name));
  }
  assert.equal($("#d1-open").length,1);
  assert.ok($("#d1-l100").closest("tr").find('a[href="#d1-f2"]').length);
  assert.match($("#d1-f2").next().text(),/標準図には未適用.*V-Member.messages/u);
  assert.match($("#d1-l113").closest("tr").text(),/入力値を指定していません/u);
  assert.equal($("h4").filter((_,node) => $(node).text().includes("E-Member Input")).length,1);
});

test("multi-paragraph explanations survive; source markup is never live (#2366)", async () => {
  const input = examples.get("01-basics/hello-screen.vspec.md")!
    .replace("### 1:E-Title Heading","### 1:E-Title Heading\n\nFirst explanation.\n\nSecond explanation.")
    .replace("Hello MarkVSpec",'<img src="file:///tmp/x" onerror="alert(1)">')
    .replace("title: Hello Screen",'title: "</title><script>alert(1)</script>"');
  const $ = await render("sample",new Map([["sample",input]]));
  assert.match($("main").text(),/First explanation\.[\s\S]*Second explanation\./u);
  assert.match($("main").text(),/<img src=/u);
  assert.equal($("img,script,[onerror],[src]").length,0);
  assert.match($('meta[http-equiv="Content-Security-Policy"]').attr("content")!,/default-src 'none'/u);
});

test("missing dependencies fail before printing and do not return a partial file", async () => {
  const entry = "05-reuse/profile-page-with-template.vspec.md";
  const r = await exportHandoff({entry,sources:new Map([[entry,examples.get(entry)!]])},"pdf");
  assert.ok(!r.ok && r.diagnostics.length);
  assert.ok(!("bytes" in r));
});

test("embedded partials retain their own item markers inside the host", async () => {
  const $ = await render("05-reuse/profile-page-with-template.vspec.md");
  const drawing = $("figure").first();
  for (const [id, marker] of [["L-TopBar", "T·L4"], ["E-SectionTitle", "T·6"], ["E-LanguageSelect", "T·7"]]) {
    const item = drawing.find('[data-mm-id="' + id + '"]').first();
    assert.equal(item.closest(".mm-layout, .mm-element-wrap").find(".mm-marker").first().text(), marker);
    const target = $("td a").filter((_, node) => $(node).text() === marker + " " + id).first();
    assert.ok($(target.attr("href")!).text().includes(id));
  }
  const partial = $("figure .mm-partial-preview").first();
  assert.deepEqual(partial.find(".mm-marker").map((_, node) => $(node).text()).get(), ["P1·L1", "P1·1", "P1·2", "P1·3"]);
});

test("form submissions link each declaring group to the action and back, separately from preview events", async () => {
  let count = 0;
  for (const [entry, text] of examples) {
    const lines = text.split("\n");
    if (!lines.some(line => line.startsWith("- submit: "))) continue;
    const $ = await render(entry);
    let form = "", heading = 0;
    for (const [n,line] of lines.entries()) {
      const group = /^### (F-\S+)/u.exec(line);
      if (group) { form = group[1]; heading = n + 1; }
      const action = /^- submit: (A-\S+)/u.exec(line)?.[1];
      if (!action) continue;
      const start = $('h3[data-action="' + action + '"]');
      const declaration = start.nextUntil("h3,h4").filter(".form-submit").has('a[href="#d1-l' + heading + '"]');
      assert.equal(declaration.length,1,entry);
      assert.equal(declaration.find("a").text(), form + ".submit");
      assert.ok(declaration.text().includes(" · L" + (n + 1)));
      assert.ok($("#d1-l" + (n+1)).closest("tr").find('a[href="#' + start.attr("id") + '"]').length);
      assert.equal(declaration.closest("table").length,0);
      count++;
    }
  }
  assert.ok(count >= 6);
});

test("a form-only action lists all submit declarations without inventing a preview trigger", async () => {
  const entry = "account.vspec.md";
  const text = examples.get("06-structured-sections/history-and-errors.vspec.md")!
    .replace("locale: en","locale: ja").replace("- action: A-SaveAccount","")
    .replace("## Actions", "### F-Other Other\n\n- marker: F2\n- fields: E-DisplayNameInput\n- submit: A-SaveAccount\n\n## Actions");
  const $ = await render(entry,new Map([[entry,text]]));
  const origin = $('h3[data-action="A-SaveAccount"]').nextUntil("h3,h4");
  assert.deepEqual(origin.filter(".form-submit").find("a").toArray().map(node => $(node).text()),
    ["F-AccountSettings.submit","F-Other.submit"]);
  assert.match(origin.text(),/フォーム送信の指定/u);
  assert.doesNotMatch(origin.text(),/起点指定なし|click|Enter/u);
});

test("history field continuation rows identify the declaring key across page breaks", async () => {
  const entry = "06-structured-sections/history-and-errors.vspec.md";
  const original = examples.get(entry)!;
  for (const text of [original, original.replaceAll(/^  (label|required|type):/gmu,"  - $1:")]) {
    const $ = await render(entry,new Map([[entry,text]]));
    const lines = text.split("\n");
    for (const key of ["date", "author", "ticket", "approvedBy"]) {
      const n = sourceLine(text, "- " + key);
      for (const child of [n+1,n+2,n+3]) {
        const cells = $("#d1-l" + child).closest("tr").children();
        assert.equal(cells.first().find("a").attr("href"),"#d1-l" + n);
        assert.equal(cells.first().text(),key);
        assert.equal(cells.eq(1).text(),lines[child-1].trim());
        assert.equal(cells.last().text(),String(child));
      }
    }
  }
});

test("only the parser assigns history property owners, including compact, unknown and interrupted declarations", async () => {
  const entry = "06-structured-sections/history-and-errors.vspec.md";
  const original = examples.get(entry)!;
  for (const [separator,attached] of [["",true],["  x-note: unexpected\n",true],["  <!-- test -->\n",false]] as const) {
    const text = original.replace("  label: Date\n  required: true\n  type: date",
      "  - label:Date\n" + separator + "  - required: true\n  - type: date");
    const $ = await render(entry,new Map([[entry,text]]));
    const date = sourceLine(text, "- date");
    const owner = (line: number) => $("#d1-l" + line).closest("tr").find('a[href="#d1-l' + date + '"]').text();
    assert.equal(owner(sourceLine(text, "  - label:Date")), "date");
    const firstProperty = date + (separator ? 3 : 2);
    for (const line of [firstProperty, firstProperty + 1]) {
      assert.equal($("#d1-l" + line).length, 1);
      assert.equal(owner(line), attached ? "date" : "");
    }
  }
});

test("outcome index separates inherited conditions, trigger events, checks and inserted copy", async () => {
  const $ = await render("03-actions/event-triggers.vspec.md");
  const row = $("table").first().find("tr").filter((_, node) =>
    $(node).text().includes("A-SubmitPreferences") && $(node).text().includes("invalid"));
  assert.equal(row.length, 1);
  const cells = row.find("td");
  assert.match(cells.eq(0).text(), /idle.*E-PreferencesForm \[L122\]submit \[L123\].*Disable when initializing \[L54\].*E-SubmitButton.*Unspecified.*preview click.*F-PreferencesForm.submit/u);
  assert.match(cells.eq(1).text(), /V-PreferencesForm/u);
  assert.match($("#d1-l309").closest("tr").text(), /V-PreferencesForm.*E-EmailInput.*present and uses a valid email format/u);
  assert.match(cells.eq(3).text(), /Stop.*L5 L-ValidationArea.*4 E-ValidationBanner.*Enter a valid notification email before saving\./u);
  assert.doesNotMatch(row.text(), /Notification email is required/u);
  assert.ok(row.find('a[href="#d1-l105"]').length);
  const back = $("#d1-l313").closest("tr").find('a[href^="#display-"]');
  assert.ok(cells.eq(3).find(back.attr("href")!).length);
});

test("outcome index links to long text in full and separately to both required inputs", async () => {
  const name = "06-structured-sections/history-and-errors.vspec.md";
  const text = "begin " + "an <example> & a word ".repeat(260) + "end";
  const source = examples.get(name)!.replace("text: Display name and notification email are required.", "text: " + text);
  const $ = await render(name, new Map([[name, source]]));
  const index = $("table").first();
  const row = index.find('a[href="#d1-l103"]').closest("tr");
  const messageLine = sourceLine(source, "- text: " + text);
  for (const n of [108, 109, messageLine]) assert.equal(row.find('a[href="#d1-l' + n + '"]').length, 1);
  const firstInput = sourceLine(source, "- inputs:") + 1;
  assert.deepEqual(source.split("\n").slice(firstInput - 1, firstInput + 1), ["  - E-DisplayNameInput", "  - E-EmailInput"]);
  for (const n of [firstInput, firstInput + 1, sourceLine(source, "- check: display name and notification email are both present")]) {
    assert.equal($("#d1-l102").closest("tr").find('a[href="#d1-l' + n + '"]').length, 1);
  }
  assert.match(row.text(), /See definition for full text/u);
  assert.ok($("#d1-l" + messageLine).closest("tr").text().includes(text));
  assert.ok(!row.text().includes("begin "));
  assert.equal(row.find("example").length,0);
  assert.doesNotMatch(row.text(), /could not be saved/u);
  assert.match(index.text(), /send-failed.*Account settings could not be saved/u);
});

test("a template link and an unbound button stay distinct in the composed placement table", async () => {
  const $ = await render("05-reuse/responsive-slot-page.vspec.md");
  const rows = $("#d1-f2").nextUntil("h2,h3").filter("table").find("tr");
  const link = rows.filter((_, node) => $(node).text().includes("E-SettingsLink"));
  assert.match(link.text(), /Link to \/account\/settings .*No action specified/u);
  assert.equal(link.find('a[href="#d2-l80"]').length,1);
  const button = rows.filter((_, node) => $(node).text().includes("Open settings"));
  assert.match(button.text(), /No action specified/u);
  assert.doesNotMatch(button.text(), /Link to/u);
});

test("step execution and validation applicability cite their own guards", async () => {
  const entry = "06-structured-sections/rule-results.vspec.md";
  const text = examples.get(entry)!.replace("- case: checked", "- receive:\n  - validation: V-Name.result\n$&");
  const $ = await render(entry, new Map([[entry, text]]));
  const checks = $("#d1-l61").closest("table");
  assert.match(checks.text(), /Run when.*確認可能.*L61.*Validate when .*会員名区分.*required \[L81\].*E-Name.value is present/u);
  assert.equal(checks.find('a[href="#d1-l81"]').length,1);
});

test("business rule messages cite each plural message line, separately from a field validation", async () => {
  const entry = "03-actions/display-effects.vspec.md";
  const text = examples.get(entry)!.replace("This email address is already registered.", "$&\n  - Try a different address.");
  const $ = await render(entry, new Map([[entry, text]]));
  const index = $("table").first();
  const first = sourceLine(text, "  - This email address is already registered.");
  const second = sourceLine(text, "  - Try a different address.");
  const fieldMessage = sourceLine(text, "    - message: Email is required.");
  const duplicate = index.find('a[href="#d1-l' + first + '"]').closest("tr");
  assert.match(duplicate.text(), /duplicate.*registered\..*Try a different address\./u);
  assert.equal(duplicate.find('a[href="#d1-l' + first + '"]').text(), "[L" + first + "]");
  assert.equal(duplicate.find('a[href="#d1-l' + second + '"]').text(), "[L" + second + "]");
  assert.equal(duplicate.find('a[href="#d1-l' + fieldMessage + '"]').length, 0);
  assert.equal(index.find('a[href="#d1-l' + fieldMessage + '"]').length, 1);
});

test("template actions and displays have separate indexes per composition and cite the declaring file", async () => {
  const template = "05-reuse/responsive-template-shell.vspec.md";
  const entry = "05-reuse/responsive-slot-page.vspec.md";
  const text = examples.get(template)!.replace("- href: /account/settings", "$&\n- action: A-Settings\n- action event: click\n- disabled when: idle") +
    "\n## Actions\n\n### A1:A-Settings Show\n\n#### From\n- idle\n\n#### P1: Process Show\n- case: shown\n  - state: idle\n  - display:\n    - target: L-DesktopShell\n    - element: E-ResponsiveDefaultMessage\n  - stop\n";
  const $ = await render(entry, new Map([[entry, examples.get(entry)!], [template, text]]));
  for (const prefix of ["d1","d2"]) {
    const row = $('[id^="outcomes-' + prefix + '-"]').closest("tr");
    assert.equal(row.length, 1);
    assert.ok(row.find('a[href="#d2-l83"]').length);
    assert.ok(row.find('[id^="display-' + prefix + '-"]').length);
    assert.match(row.text(), /Responsive shell default content/u);
    const detail = $(row.find("td:nth-child(3) a").attr("href")!);
    const back = detail.find('a[href^="#outcome-' + prefix + '-"]');
    assert.equal($(back.attr("href")!).closest("tr")[0],row[0]);
  }
  assert.ok($('a[href^="#display-d2-"]').length);
});

test("static display quotations respect text fallbacks, dialog content and toast captions", async () => {
  const history = "06-structured-sections/history-and-errors.vspec.md";
  const $ = await render(history, new Map([[history, examples.get(history)!.replaceAll("- text:", "- label:")]]));
  assert.match($("table").first().text(), /Display name and notification email are required\. \[L74\].*Account settings could not be saved\. \[L79\]/u);
  const entry = "03-actions/display-effects.vspec.md";
  const text = examples.get(entry)!.replace("- message: This targetless", "- content: This targetless")
    .replace("- message: Draft saved.", "$&\n- label: Undo\n- action: A-CloseDeleteDialog");
  const index = (await render(entry, new Map([[entry, text]])))("table").first();
  assert.match(index.text(), /Delete draft\?.*This targetless dialog.*\[L92\]/u);
  const toast = index.find('a[href="#d1-l111"]').closest("tr");
  assert.match(toast.text(), /Draft saved\./u);
  assert.doesNotMatch(toast.text(), /Undo/u);
});

test("unplaced bindings retain own conditions and scalar references point to the effective occurrence", async () => {
  const entry = "06-structured-sections/history-and-errors.vspec.md";
  const text = examples.get(entry)!.replace("- E-SaveButton\n", "\n")
    .replace("- action: A-SaveAccount", "$&\n- action event: click\n- visible when: idle")
    .replace("- text: Display name", "- text: Older text\n- text: Display name");
  const $ = await render(entry, new Map([[entry, text]]));
  const index = $("table").first();
  assert.match(index.text(), /E-SaveButton \[L70\]click \[L71\]No placement in these figures.*Show when idle \[L72\]/u);
  assert.match(index.text(), /Display name and notification email are required\. \[L77\]/u);
  assert.doesNotMatch(index.text(), /Older text/u);
});

test("a replaced href cites the final declaration in the template", async () => {
  const entry = "05-reuse/responsive-slot-page.vspec.md";
  const template = "05-reuse/responsive-template-shell.vspec.md";
  const text = examples.get(template)!.replace("- href: /account/settings","$&\n- href: /revised");
  const $ = await render(entry, new Map([[entry,examples.get(entry)!], [template,text]]));
  const row = $("#d1-f2").nextUntil("h2,h3").filter("table").find('a[href="#d2-l81"]').closest("tr");
  assert.match(row.text(), /Link to \/revised \[L81\]/u);
});

test("a guard following constraints does not replace the constraint's own when", async () => {
  const entry = "03-actions/single-field-validation.vspec.md";
  const text = examples.get(entry)!.trimEnd() + "\n- when: idle\n";
  const $ = await render(entry, new Map([[entry, text]]));
  const index = $("#d1-l118").closest("table");
  const validationGuard = sourceLine(text, "- when: idle");
  const constraintGuard = sourceLine(text, "    - when: E-AgeInput.value is present");
  assert.match(index.text(), /Validate when idle.*Apply constraint when E-AgeInput.value is present/u);
  assert.equal(index.find('a[href="#d1-l' + validationGuard + '"]').text(), "[L" + validationGuard + "]");
  assert.equal(index.find('a[href="#d1-l' + constraintGuard + '"]').text(), "[L" + constraintGuard + "]");
  assert.doesNotMatch(index.text(), /Apply constraint when idle/u);
});

test("standard state matrices keep parent restrictions and figure references local to each width", async () => {
  const $ = await render("04-real-world-screens/login-basic.vspec.md");
  const area = $("#d1-comparison").nextUntil("h3");
  const matrices = area.filter("table");
  assert.equal(matrices.length,2);
  assert.deepEqual(area.filter("p").find("a").map((_,a) => $(a).attr("href")).get(),
    ["#d1-f1","#d1-f6","#d1-f7","#d1-f12"]);
  matrices.each((i,node) => {
    const rows = $(node).find("tbody tr").filter((_,row) => $(row).text().includes("parent L-LoginForm"));
    assert.equal(rows.length,i ? 5 : 4);
    assert.equal(rows.text().includes("Forgot password?"),!!i);
    assert.match($(node).find("thead").text(),/★ idle.*authenticating/u);
    rows.each((_,row) => {
      assert.equal($(row).find("td").eq(1).contents().first().text(),"Visible · enabled");
      assert.equal($(row).find("td").eq(2).contents().first().text(),"Visible · disabled · parent L-LoginForm");
    });
  });
  const forgot = $('[data-action="A-ForgotPassword"]').nextUntil("h3").text();
  assert.match(forgot,/mobile · Trigger not placed.*desktop · Visible trigger present/u);
  assert.match(matrices.eq(1).text(),/Forgot password.*A-ForgotPassword.*Start state matches.*Link to .*Outside start states/u);
  assert.match(matrices.eq(1).text(),/Sign in.*L-DesktopActions/u);
  assert.ok($('#d1-l41').next().find('a[href="#d1-comparison-0"]').length);
  assert.ok($("#d1-f12").nextUntil("h2").find('a[href="#d1-comparison"]').length);
});

test("the matrix follows composed slot paths, partial states and expanding panels", async () => {
  const $ = await render("05-reuse/profile-page-with-template.vspec.md");
  const text = $("#d1-comparison").nextUntil("h3").text();
  assert.match(text,/L-ProfileSummaryHost.*PRT-PROFILE-SUMMARY → loaded.*→ fetching.*→ fetch-error/u);
  assert.match(text,/E-ProfileError.*L-ProfileSummaryHost.*Hidden.*Visible/u);
  const panels = await render("04-real-world-screens/accordion-disclosure.vspec.md");
  assert.match(panels("#d1-comparison").nextUntil("h3").text(),/expanded Advanced filters.*expanded Saved filters/u);
});

test("repeated uses retain separate restrictions, unknowns and the initial column across groups", async () => {
  const entry = "sample.vspec.md";
  const text = `---
id: SCR-SAMPLE
type: screen
title: Sample
locale: ja
---

# SCR-SAMPLE Sample

## States

- sending
- ready
- idle*
- closed

## Layout: desktop

### L-Root Root

- stack

#### Items

- L-First
- L-Other

### L-First First

- stack
- disabled when: sending

#### Items

- E-Confirm

### L-Other Other

- stack
- selected when: ready
- hidden when: closed

#### Items

- E-Confirm

## Elements

### E-Confirm Button

- label: Confirm
- disabled when: permission missing
`;
  async function matrix(source: string) {
    const $ = await render(entry,new Map([[entry,source]]));
    return $("#d1-comparison").nextUntil("h3");
  }
  const groups = (await matrix(text)).filter("table");
  assert.equal(groups.length,2);
  assert.match(groups.eq(1).text(),/★ idle.*closed/u);
  assert.match(groups.first().text(),/選択/u);
  assert.match(groups.first().text(),/E-Confirm.*無効 · 親 L-First · 未評価あり/u);
  assert.match(groups.eq(1).text(),/E-Confirm.*L-Other.*非表示/u);
  const twice = await matrix(text.replace("- E-Confirm\n","- E-Confirm\n- E-Confirm\n"));
  assert.match(twice.text(),/E-Confirm·1.*L-First.*E-Confirm·2.*L-First.*E-Confirm·3.*L-Other/u);
  const firstHidden = await render(entry,new Map([[entry,text.replace("disabled when: sending","hidden when: sending")]]));
  const sending = firstHidden("figure").filter((_,f) => firstHidden(f).find("figcaption").text().includes("sending")).first();
  assert.equal(sending.find(".mm-marker-element").text(),"E-Confirm·2");
  const unknown = await matrix(text.replace(/^- (?:disabled when: sending|selected when: ready|hidden when: closed)$/gmu,""));
  assert.match(unknown.text(),/未評価の条件があります/u);
  const fixed = text.replace(/^- (?:disabled|selected|hidden) when: .*$/gmu,"");
  assert.match((await matrix(fixed)).text(),/差はありません/u);
  assert.equal((await matrix(fixed.replace(/^- (?:sending|ready|closed)$/gmu,""))).filter("table").length,0);
});

test("the comparison identifies same-label menu items, tabs and accordion choices by occurrence", async () => {
  async function compare(name: string, change: (text: string) => string) {
    const entry = "04-real-world-screens/" + name + ".vspec.md";
    const $ = await render(entry,new Map([[entry,change(examples.get(entry)!)]]));
    return $("#d1-comparison").nextUntil("h3").filter("table").text();
  }
  const menu = await compare("action-menu",s => s.replace("  - Lock row\n","  - Disable\n")
    .replace("    - action: A-LockRow\n","    - action: A-LockRow\n    - disabled when: menu-open\n"));
  assert.match(menu,/Disable \(item 2 · A-LockRow\) disabled.*Disable \(item 3 · A-DisableAccount\) disabled/u);
  const tabs = await compare("tabs-settings",s => s.replace("  - Billing\n","  - Profile\n"));
  assert.match(tabs,/Profile \(item 1 · A-SelectProfileTab\).*Profile \(item 2 · A-SelectBillingTab\)/u);
  const accordion = await compare("accordion-disclosure",s => s.replace("  - Saved filters\n","  - Advanced filters\n"));
  assert.match(accordion,/item 1 · A-ToggleAdvancedFilters.*also highlighted.*item 2 · A-OpenSavedFilters/u);
});

test("a change in start state alone keeps each enabled trigger in the comparison (#2528)", async () => {
  const $ = await render("07-project-documents/screens/account-dashboard.vspec.md");
  const matrix = $("#d1-comparison").nextUntil("h3").filter("table");
  for (const id of ["A-OpenSettings","A-RefreshSummary"]) {
    const row = matrix.find("tbody tr").filter((_,tr) => $(tr).text().includes(id));
    assert.equal(row.length,1,id);
    assert.match(row.find("td").eq(1).text(),/Visible · enabled.*Start state matches/u);
    assert.match(row.find("td").eq(2).text(),/Visible · enabled.*Outside start states/u);
  }
});

test("Japanese placement tables distinguish shared actions, static links and missing declarations (#2528)", async () => {
  const entry = "sample.vspec.md";
  const source = `---
id: SCR-SAMPLE
type: screen
title: Sample
locale: ja
---

# SCR-SAMPLE Sample

## States

- idle*
- busy

## Layout: desktop

### L-Root Root

- stack

#### Items

- E-One
- E-Two
- E-Help
- E-Other
- E-Free

## Elements

### E-One Button

- label: One
- action: A-Open

### E-Two Button

- label: Two
- action: A-Open
- hidden when: busy

### E-Help Link

- label: Help
- href: /help
- disabled when: busy

### E-Other Button

- label: Other
- action: A-Other
- disabled when: busy

### E-Free Button

- label: Free

## Actions

### A-Open Open

#### From

- idle

#### P1: Process Open

- case: done
  - state: busy

### A-Other Other

#### P1: Process Other

- case: done
  - state: idle
`;
  const $ = await render(entry,new Map([[entry,source]]));
  const matrix = $("#d1-comparison").nextUntil("h3").filter("table");
  const row = (id: string) => matrix.find("tbody tr").filter((_,tr) => $(tr).text().includes(id)).text();
  assert.match(row("E-One"),/有効.*A-Open.*開始状態に一致.*有効.*開始状態外/u);
  assert.match(row("E-Two"),/開始状態に一致.*非表示.*開始状態外/u);
  assert.match(row("E-Help"),/リンク先 \/help.*操作の指定なし/u);
  assert.match(row("E-Other"),/A-Other.*開始状態の指定なし/u);
  assert.equal(row("E-Free"),"");
  const free = $("tr").filter((_,tr) => $(tr).text().includes("E-Free") && $(tr).text().includes("操作の指定なし"));
  assert.equal(free.length,2);
  assert.match(free.text(),/表示・有効/u);
});

test("nested partials and repeated hosts keep distinct keys even with identical IDs (#2530)", async () => {
  const entry = "05-reuse/profile-page-with-template.vspec.md";
  const partial = "05-reuse/profile-summary.partial.vspec.md";
  const sources = new Map(examples);
  sources.set(entry,examples.get(entry)!.replace("- L-ProfileSummaryHost","- L-ProfileSummaryHost\n- L-ProfileSummaryHost"));
  sources.set(partial,examples.get(partial)!
    .replace("locale: en","locale: en\nreferences:\n  partials:\n    PRT-INNER: ./inner.partial.vspec.md")
    .replaceAll("E-ProfileName","E-ProfileTitle")
    .replace("- E-ProfileTitle","- E-ProfileTitle\n- E-ProfileTitle\n- L-Inner")
    .replace("## Elements","### L2:L-Inner Inner\n\n- stack\n- partial:\n  - id: PRT-INNER\n\n## Elements"));
  sources.set("05-reuse/inner.partial.vspec.md",examples.get(partial)!
    .replaceAll("PRT-PROFILE-SUMMARY","PRT-INNER").replaceAll("E-ProfileName","E-ProfileTitle"));
  const $ = await render(entry,sources);
  const figure = $("figure").first();
  const table = figure.nextAll("table").first();
  const links = new Set<string>();
  for (const key of ["1","P1·1·1","P1·1·2","P2·1","P3·1·1","P3·1·2","P4·1"]) {
    assert.equal(figure.find(".mm-marker-element").filter((_,n) => $(n).text() === key).length,1,key);
    const a = table.find("a").filter((_,n) => $(n).text() === key + " E-ProfileTitle");
    assert.equal(a.length,1,key);
    if (key.startsWith("P")) {
      assert.match(a.closest("td").text(),/Sample Jane Doe/u);
      assert.doesNotMatch(a.closest("td").text(),/E-ProfileTitleProfile/u);
      assert.ok($('a[href="#d1-f1"]').filter((_,node) => $(node).text() === "Fig. 1.1 " + key).length);
    }
    links.add(a.attr("href")!);
    assert.ok($(a.attr("href")!).text().includes("E-ProfileTitle"));
  }
  assert.equal(links.size,3);
  const matrix = $("#d1-comparison").nextUntil("h3").text();
  for (const key of ["P1·4","P3·4"]) assert.ok(matrix.includes(key + " E-ProfileError"));
});

test("handoff omits empty sections and their links across widths, pre-display states and scenarios (#2533)", async () => {
  const entry = "01-basics/book-start.vspec.md";
  const book = examples.get(entry)!;
  for (const text of [book, book.replace("## States\n\n- ready*",""),
    book.replace("- ready*", "- start+\n- ready*") + "\n## Preview Scenarios\n\n### alternate\n\n- state: ready\n"]) {
    const $ = await render(entry,new Map([[entry,text]]));
    assert.equal($('#d1-comparison, #d1-flow, #d1-actions, [href="#d1-comparison"], [href="#d1-flow"], [href="#d1-actions"]').length,0);
    assert.match($("main").text(),/比較対象なし.*操作の指定なし/su);
    assert.doesNotMatch($("main").text(),/目的の記載なし|未評価の条件を含む配置 0|差はありません/u);
    if (text.includes("alternate")) assert.ok($("figure").length >= 2);
  }
  const shell = await render("05-reuse/responsive-template-shell.vspec.md");
  assert.equal(shell("#d1-comparison").length,0);
  assert.match(shell("main").text(),/Example values are not input rules.*No comparison available/su);
});

test("no transitions still allows comparison, with unknown conditions distinguished from no differences (#2533)", async () => {
  const entry = "01-basics/book-start.vspec.md";
  const text = examples.get(entry)!.replace("- ready*","- ready*\n- done");
  const $ = await render(entry,new Map([[entry,text]]));
  assert.equal($("#d1-flow").length,0);
  assert.match($("#d1-comparison").nextUntil("h3").text(),/差はありません/u);
  const unknown = await render(entry,new Map([[entry,text + "\n- disabled when: permission missing\n"]]));
  const result = unknown("#d1-comparison").nextUntil("h3").text();
  assert.match(result,/未評価の条件があります/u);
  assert.doesNotMatch(result,/差はありません/u);
  assert.match(unknown("main").text(),/未評価.*permission missing/su);
  assert.equal(unknown("#d1-comparison").nextUntil("h3").find('a[href^="#d1-f"]').length,2);
  const en = await render(entry,new Map([[entry,text.replace("locale: ja","locale: en")]]));
  assert.match(en("#d1-comparison").nextUntil("h3").text(),/No differences.*ready.*done/u);
  assert.match(en("main").text(),/No diagnostics. Check completeness separately/u);
});

test("empty Actions headings keep a source anchor without introducing action guidance (#2533)", async () => {
  const entry = "01-basics/book-start.vspec.md";
  const source = examples.get(entry)! + "\n## Actions\n";
  for (const suffix of ["","\n<!-- draft -->\n"]) {
    const $ = await render(entry,new Map([[entry,source + suffix]]));
    assert.equal($('#d1-actions, [href="#d1-actions"]').length,0);
    assert.doesNotMatch($("main").text(),/工程は記載順です/u);
    assert.equal($("#d1-l" + source.trimEnd().split("\n").length).length,1);
  }
  const defined = await render(entry,new Map([[entry,source + "\n### A-Go Go\n"]]));
  assert.match(defined("#d1-actions").nextUntil("h2").text(),/A-Go.*開始状態の指定なし.*起点指定なし/su);
});

test("empty local Actions keeps inherited action links and self-transitions (#2533)", async () => {
  const entry = "05-reuse/basic-slot-page.vspec.md";
  const template = "05-reuse/template-shell.vspec.md";
  const $ = await render(entry,new Map([
    [entry,examples.get(entry)! + "\n## Actions\n"],
    [template,examples.get(template)! + "\n## Actions\n\n### A-Go Go\n\n#### From\n- idle\n\n#### P1: Process Stay\n- state: idle\n"]
  ]));
  const inherited = $("#d1-actions").nextUntil("h2");
  assert.doesNotMatch(inherited.text(),/Steps follow declaration order/u);
  assert.equal(inherited.find('a[href^="#d2-l"]').text(),"A-Go");
  assert.match($("#d1-flow").nextUntil("h2").text(),/A-Go.*↻/su);
});

test("handoff preserves prose table cells and source lines across sections (#2535)", async () => {
  const grid = "| Key | Value | Extra |\n| :--- | ---: | --- |\n| A\\|B | | <script>x</script> |\n| C | ![image](https://example.org/a) | 42 |";
  const input = examples.get("01-basics/hello-screen.vspec.md")!
    .replace(/^(## Elements|### 1:E-Title Heading|### A1:A-Continue Continue)$/gmu, "$1\n\n" + grid) +
    "\n## Notes\n\nBefore\n" + grid + "\nAfter\n\nKey | Value\n--- | ---\nName | Price\n\n" +
    "~~~\n" + grid + "\n~~~\n\nLeft | Right\n\n| A | B |\n| --- | --- |\n| X | Y | Z |\n";
  const $ = await render("sample",new Map([["sample",input]]));
  const tables = $("table.prose-table");
  assert.equal(tables.length,5);
  assert.equal($("img,script,[src]").length,0);
  assert.equal($("pre").text().includes(grid),true);
  assert.ok($("main").text().includes("Left | Right"));
  assert.ok($("main").text().includes("| X | Y | Z |"));
  const lines = input.split("\n");
  for (const first of lines.flatMap((line,j) => line.startsWith("| Key") ? [j+1] : []).slice(0,4)) {
    const node = $("#d1-l" + first).closest("table.prose-table");
    assert.equal(node.length,1);
    for (let n = first; n < first+4; n++) assert.equal($(node).find("#d1-l"+n).length,1);
    const row = $(node).find("tbody tr").first();
    assert.deepEqual(row.find("td").toArray().slice(0,3).map(td => $(td).text()),["A|B","","<script>x</script>"]);
    assert.equal(row.find("td").eq(1).attr("data-label"),"Value");
    assert.match($(node).text(),/!\[image\]/u);
  }
  assert.match($("main").text(),/Before[\s\S]*After[\s\S]*Price/u);
});

test("wide prose tables repeat the key and line without duplicating targets (#2535)", async () => {
  const value = "値".repeat(1200);
  const input = examples.get("01-basics/hello-screen.vspec.md")!.replace("locale: en","locale: ja") +
    "\n## Notes\n\n| Key | A | B | C | D | E | F |\n|---|---|---|---|---|---|---|\n| One | a | b | c | d | e | " + value + " |";
  const $ = await render("sample",new Map([["sample",input]]));
  const tables = $("table.prose-table");
  assert.equal(tables.length,2);
  const n = input.split("\n").length;
  assert.equal($("#d1-l"+n).length,1);
  for (const node of tables) {
    assert.equal($(node).find("td").first().text(),"One");
    assert.equal($(node).find("td").last().text(),String(n));
    assert.equal($(node).find("th").last().text(),"原文行");
  }
  assert.equal(tables.last().find('td[data-label="F"]').text(),value);
});

test("dash-only data rows never replace a prose table header, even in malformed input (#2535)", async () => {
  const grid = "| Key | Value |\n|---|---|\n| Spring | 39 |\n| - | - |\n| Autumn | 21 |";
  const malformed = grid.replace("| Spring", "| extra | cell | here |\n| Spring");
  const input = examples.get("01-basics/hello-screen.vspec.md")! +
    "\n## Notes\n\n" + grid + "\n\n" + malformed;
  const $ = await render("sample",new Map([["sample",input]]));
  const table = $("table.prose-table");
  assert.equal(table.length,1);
  assert.equal(table.find("th").first().text(),"Key");
  assert.deepEqual(table.find("tbody tr").toArray().map(tr =>
    $(tr).find("td").toArray().slice(0,2).map(td => $(td).text())),
    [["Spring","39"],["-","-"],["Autumn","21"]]);
  assert.ok($("main").text().includes(malformed));
});
