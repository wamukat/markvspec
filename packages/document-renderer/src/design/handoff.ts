import { projectEntries } from "./handoff-entries.js";
import { indexFigureUses } from "./handoff-keys.js";
import { mapTitle, projectMap, mapStyle } from "./handoff-map.js";
import { projectRoutes, navigationTable, navigationLinks } from "./handoff-navigation.js";
import { comparison } from "./handoff-comparison.js";
import { stateFlow, stateFlowStyle, flowTitle } from "./handoff-flow.js";
import { transferAppendix } from "./handoff-transfers.js";
import {
  renderDiagnosticMessageForLocale, renderDefaultStyles, primaryDisplayState, type MarkVSpecDiagnostic, type ReaderDocument, type ReaderModel, type ReaderResult
} from "@markvspec/core";
import { actionDetails, actionSummary } from "./handoff-actions.js";
import { contexts, esc, figureId, figureName, link, table, type HandoffContext } from "./handoff-common.js";
import { definitionDetails } from "./handoff-details.js";
import { renderFigures } from "./handoff-figures.js";
import { handoffStyle } from "./handoff-style.js";

type Accepted = Extract<ReaderResult, { ok: true }>;

// A reader file name is local to one screen's source set. The same
// relative name in another set is not a reference to the root document.
export interface RelatedScreens {
  screens: ReaderDocument[];
  additionalModels: ReaderModel[];
  owners: Map<MarkVSpecDiagnostic, ReaderDocument>;
}

interface Sections {
  matrix: ReturnType<typeof comparison>;
  flow: string;
  actions: string;
  summary: string;
}

function overview(c: HandoffContext, mapped: boolean, navigation: string, {matrix,flow,actions,summary}: Sections) {
  const { doc, t, prefix, model } = c;
  const { screen, states } = doc.composed;
  const first = primaryDisplayState(doc.composed);
  const questions = doc.source.lines.some(row => row.depth === 2 && ["Open Questions","未決事項"].includes(row.value ?? ""));
  const type = screen.type === "template" ? t("テンプレート","Template") : screen.type === "partial" ?
    t("部分画面","Partial") : t("画面","Screen");
  const before = states.filter(x => x.preInitial);
  const relation = model.uses.filter(u => u.from.file === doc.file || u.to === doc.file);
  const unknown = doc.views.reduce((sum, {documentPreview:v}) => sum + v.placements.filter(p =>
    [...p.conditions,...p.path.flatMap(a => a.conditions)].some(test => test.unevaluated)).length,0);
  return `<header id="${prefix}"><div class="kicker">1　${t("概要","Overview")} · ${prefix.toUpperCase()} · ${esc(type)} · ${esc(screen.id)} · ${esc(doc.file)}</div>
    <h1>${esc(screen.title ?? screen.heading ?? screen.id ?? doc.file)}</h1></header>` +
    (screen.description ? '<p>' + esc(screen.description) + '</p>' : "") +
    '<p>' + [
      screen.route && esc(screen.route), first && t("初期表示 ","Initial view ") + c.ref(first,first.name),
      before.length && t("表示前 ","Before display ") + before.map(x => c.ref(x,x.name)).join(", "),
      !flow && (doc.actions.length
        ? t("開始状態と遷移先を明記した画面内遷移なし","No explicit in-screen transitions with both endpoints")
        : t("この文書に操作の定義・画面内遷移なし","No actions or in-screen transitions defined here")),
      unknown && t("未評価の条件を含む配置 ","Placements with unevaluated conditions ") + unknown
    ].filter(Boolean).join(" · ") + '</p>' +
    '<nav>' + [
      ...(model.index ? [link("entry-" + prefix,t("文書一覧に戻る","Back to contents"))] : []),
      flow && link(prefix+"-flow",flowTitle(c)),
      link(prefix+"-views",t("2　状態と操作","2　Views and controls")),
      matrix.link,
      ...(mapped ? [link("node-" + prefix,mapTitle(t))] : []),
      ...(model.index && screen.type === "screen" ? [navigation] : []),
      actions && link(prefix+"-actions",t("3　処理と分岐","3　Actions and cases")),
      link(prefix+"-definitions",t("4　詳細仕様","4　Definitions")),
      questions ? link(prefix+"-open",t("未決事項","Open questions")) : "",
      link("diagnostics",t("5　診断","5　Diagnostics"))
    ].filter(Boolean).join(" ") + "</nav>" +
    (relation.length ? '<p class="meta">' + t("文書の参照 ","Document references ") +
      relation.map(u => esc(u.kind) + " · " + esc(u.from.file) + " → " + esc(u.to)).join("<br>") + "</p>" : "") +
    summary;
}

function views(c: HandoffContext, {matrix,actions}: Sections) {
  const { t, doc, prefix } = c;
  const rows = doc.composed.states.map(state => {
    const figures = doc.views.flatMap(({view},i) => state.name !== view.stateName ? [] :
      [link(figureId(c,i), figureName(c,i) + " · " + [view.viewport,view.scenario ? view.title : t("標準","Standard")].filter(Boolean).join(" "))]);
    const starts = doc.composed.actions.filter(a => a.fromStates.includes(state.name));
    return [c.ref(state,state.name) + (state.preInitial ? t("（表示前）"," (before display)") : ""),
      figures.join("<br>") || t("なし","None"),
      ...(doc.actions.length ? [starts.map(a => c.ref(a,a.id)).join(" / ") || t("なし","None")] : [])];
  });
  return '<h2 id="' + prefix + '-views">' + t("2　状態と操作","2　Views and controls") + '</h2>' +
    '<p>' + (doc.actions.length ? t("操作が有効でも、処理の開始状態や実行条件を満たすとは限りません。開始状態の図に起点があるかは幅ごとに配置表で確認してください。",
      "An enabled control does not guarantee that a process can start. Check each viewport’s placement table for the trigger. ") : "") +
      t("表示例の値は、入力規則や実際の取得値を示すものではありません。","Example values are not input rules or runtime data.") + '</p>' +
    '<p>' + (matrix.link || t("比較対象なし（同じ幅の標準状態が2つ未満）",
      "No comparison available (fewer than two standard states at the same width)")) + '</p>' +
    table([t("状態","State"), t("画面幅と表示例","Viewport and examples"),
      ...(doc.actions.length ? [t("開始状態を指定した処理","Actions listing this state")] : [])],rows) +
    matrix.html + renderFigures(c,matrix.link,actions && link(prefix+"-actions",t("処理・分岐","Actions and outcomes")));
}

function checkAnchors(html: string, all: HandoffContext[]) {
  const ids = new Set<string>();
  for (const [,id] of html.matchAll(/\sid="([^"]+)"/gu)) {
    if (ids.has(id)) throw new Error("Duplicate handoff anchor: " + id);
    ids.add(id);
  }
  for (const [,id] of html.matchAll(/ href="#([^"]+)"/gu)) {
    if (!ids.has(id)) throw new Error("Missing handoff destination: " + id);
  }
  for (const c of all) for (const line of c.doc.source.lines) {
    if (!["comment","blank"].includes(line.kind) && !ids.has(c.line(line.line))) {
      throw new Error("Missing handoff source: " + c.doc.file + " L" + line.line);
    }
  }
}

/** Generate a self-contained document from an already validated, bounded input set. */
export function renderHandoffHtml({ model, diagnostics }: Accepted, related?: RelatedScreens) {
  const screens = related?.screens;
  const index = model.index;
  const root = index?.project.project ?? model.documents.get(model.entry)?.definition.screen;
  const ja = /^ja(?:[-_]|$)/iu.test(root?.frontMatter.locale ?? "");
  const lang = ja ? "ja" : "en";
  const all = contexts(model,ja);
  // Each explicitly selected screen has its own relative paths and source identities.
  for (const extra of related?.additionalModels ?? []) all.push(...contexts(extra,ja,all.length));
  const returns = new Map<string, string[]>();
  all.forEach(indexFigureUses);
  const backlinks = new Map<string, string[]>();
  const summaries = all.map(c => actionSummary(c, backlinks));
  const matrices = all.map(comparison);
  const flows = all.map(c => stateFlow(c, returns));
  const title = root?.title ?? root?.id ?? model.entry;
  const t = (jp: string,en: string) => ja ? jp : en;
  const styles = renderDefaultStyles();
  const project = index && projectRoutes(index,all);
  const navigation = navigationLinks(t,project?.routes[0]);
  const diagram = project && projectMap(project,t);
  const parts = [
    '<div id="top" class="meta">MarkVSpec · ' + t("画面設計書","Screen specification") +
      "　" + link("diagnostics", t("診断 ","Diagnostics ") + diagnostics.length) + (screens ? " · " + link("transfers",t("関連画面の受渡し","Transfers across screens")) : "") + '</div>',
    index ? '<h1>' + esc(title) + '</h1>' : "",
    ...(index ? [link("project-map",mapTitle(t)) + " · " + navigation +
      " · " + link("index-source",t("プロジェクト原文","Project source"))] : []),
    index ? projectEntries(model,index,all,t) : all.length > 1 ? '<nav>' + all.map(c => link(c.prefix,c.doc.definition.screen.title ?? c.doc.file)).join(" ") + '</nav>' : ""
  ];
  if (index && project && diagram) {
    parts.push(diagram.html,navigationTable(project,t,returns,diagram.mapped));
    parts.push('<h2 id="index-source">' + t("プロジェクト原文","Project source") + "</h2>",
      table([t("登録元","Source"),t("原文","Entry"),t("参照先","Document")],
        index.source.lines.filter(row => !["blank","comment"].includes(row.kind)).map(row => [
          '<span id="index-l' + row.line + '">L' + row.line + '</span>',esc(row.raw),
          model.uses.filter(u => u.from.file === model.entry && u.from.occurrence.line === row.line)
            .map(u => link(all.find(c => c.doc.file === u.to)!.prefix,u.to)).join(" ")
        ])));
  }
  for (const [i,c] of all.entries()) {
    const actions = actionDetails(c, returns, backlinks, screens) || (c.doc.actions.length ?
      '<p>' + t("テンプレートの操作 ","Template actions ") +
        c.doc.actions.map(a => c.ref(a.location,a.id)).join(" / ") + '</p>' : "");
    const sections = { summary: summaries[i], matrix: matrices[i], flow: flows[i], actions };
    parts.push(overview(c,!!diagram?.mapped && project?.screens.get(c.doc.definition.screen.id!) === c,navigation,sections),
      sections.flow, views(c,sections),
      actions && '<h2 id="' + c.prefix + '-actions">' + t("3　処理と分岐","3　Actions and cases") + '</h2>' + actions,
      '<h2 id="' + c.prefix + '-definitions">' + t("4　詳細仕様","4　Definitions") + '</h2>',
      definitionDetails(c), '<p class="back">' + link(c.prefix,t("概要に戻る","Overview")) + " · " + link("top",t("先頭","Top")) + '</p>');
  }
  parts.push('<h2 id="diagnostics">' + t("5　診断","5　Diagnostics") + '</h2>',
    table([t("種類","Severity"), t("原文","Source"),t("内容","Message")],diagnostics.map(d => {
      const file = d.sourcePath ?? model.entry;
      const owner = related?.owners.get(d);
      const c = owner ? undefined : all.find(item => item.doc.file === file);
      const label = (owner ? owner.definition.screen.id + " · " : "") + file + (d.line ? " · L" + d.line : "");
      if (owner && owner.file === file && owner.definition.transfers?.some(op => op.line === d.line)) {
        const target = "transfer-" + related!.screens.indexOf(owner) + "-" + d.line;
        return [esc(d.severity) + " " + esc(d.code), link(target,label), esc(renderDiagnosticMessageForLocale(d,lang))];
      }
      const row = c?.doc.source.lines[(d.line ?? 0)-1];
      return [esc(d.severity) + " " + esc(d.code), c && row && !["blank","comment"].includes(row.kind)
        ? link(c.line(row.line),label) : esc(label), esc(renderDiagnosticMessageForLocale(d,lang))];
    })) || '<p>' + t("診断なし。仕様の記載漏れは別途確認してください。",
      "No diagnostics. Check completeness separately.") + '</p>',
    '<p class="back">' + link("top",t("先頭へ","Back to top")) + '</p>');
  if (screens) parts.push(transferAppendix(all[0],screens));
  const body = parts.join("\n");
  checkAnchors(body,all);
  return `<!doctype html><html lang="${lang}"><head><meta charset="utf-8">
<meta http-equiv="Content-Security-Policy" content="default-src 'none'; style-src 'unsafe-inline'; base-uri 'none'; form-action 'none'">
<meta name="viewport" content="width=device-width, initial-scale=1"><title>${esc(title)}</title>
${styles ?? ""}<style>${handoffStyle}${stateFlowStyle}${index ? mapStyle : ""}</style></head><body><main>${body}</main></body></html>`;
}
