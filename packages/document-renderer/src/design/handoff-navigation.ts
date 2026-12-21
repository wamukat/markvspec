import type { ReaderModel } from "@markvspec/core";
import { esc, link, table, type HandoffContext } from "./handoff-common.js";

type Index = NonNullable<ReaderModel["index"]>;

export function projectRoutes(index: Index, all: HandoffContext[]) {
  const byFile = new Map(all.map(c => [c.doc.file,c]));
  const screens = new Map(index.graph.nodes.map(node => [node.id,byFile.get(node.path!)!]));
  const navigation = index.graph.edges.flatMap(edge => {
    const source = screens.get(edge.sourceScreenId)!;
    const action = source.doc.composed.actions.find(a => a.id === edge.actionId)!;
    const occurrence = action.transitions.find(item => item.location.line === edge.location.line)!;
    // Core also recognizes targets by their spelling. A state can have
    // the same name as a registered screen without navigating to it.
    return occurrence.raw.startsWith("navigate:") ? [{ edge, source, occurrence }] : [];
  });
  const routes = navigation.map(({ edge, source, occurrence },i) => {
    const target = edge.targetType === "screen" ? screens.get(edge.target) : undefined;
    const candidates = index.routeCandidates(edge.originalTarget ?? edge.target);
    const kind = target ? "screen" : candidates.length > 1 ? "ambiguous" :
      edge.targetType === "missing-screen" || /^\/(?!\/)/u.test(edge.target) ? "unregistered" : "external";
    return { edge, source, occurrence, target, kind, candidates, anchor: "project-route-" + (i+1), number: "T" + (i+1) };
  });
  return { screens, routes };
}

export function navigationTitle(t: HandoffContext["t"]) {
  return t("画面間遷移表","Screen transition table");
}

export function navigationLinks(t: HandoffContext["t"], first?: ReturnType<typeof projectRoutes>["routes"][number]) {
  const heading = link("project-transitions",navigationTitle(t));
  return first ? heading + " · " + link(first.anchor,t("先頭行 · ","First row · ") + first.number) : heading;
}

function screenName(c: HandoffContext) {
  const { id, title } = c.doc.definition.screen;
  return link(c.prefix,id!) + (title ? "<br>" + esc(title) : "");
}

export function navigationTable({ routes }: ReturnType<typeof projectRoutes>, t: HandoffContext["t"], returns: Map<string,string[]>, mapped: boolean) {
  const heading = '<h2 id="project-transitions">' + navigationTitle(t) + '</h2>';
  const rows = routes.map(({ edge, source, occurrence, target, kind, candidates, anchor, number }) => {
    const line = edge.location.line;
    const action = source.doc.actions.find(a => a.id === edge.actionId)!;
    // Result names can repeat. Use the occurrence in the defining source,
    // including template-owned actions inherited by several screens.
    const atLine = (item: { location: { line: number } }) => item.location.line === line;
    const step = action.steps.find(p => p.direct.transitions.some(atLine) ||
      p.branches.some(b => b.transitions.some(atLine)));
    const key = source.id(occurrence.location);
    const back = returns.get(key) ?? [];
    back.push(link(anchor,navigationTitle(t) + " " + number));
    returns.set(key,back);
    const destination = target ? [
      target === source ? t("自己宛","Self") : t("登録画面","Registered screen"),
      screenName(target), esc(edge.originalTarget)
    ] : kind === "ambiguous" ? [
      t("候補が複数・未確定","Ambiguous route"), esc(edge.target), candidates.map(esc).join(" / ")
    ] : [kind === "external" ? t("外部","External") : t("未登録","Unregistered"), esc(edge.target)];
    return [
      '<b id="' + anchor + '">' + number + '</b>' + (mapped ? ' ' + link('map-' + anchor,t('図','Diagram')) : '') + '<br>' + screenName(source),
      esc(edge.fromState),
      [source.ref(action.location,action.id), esc(action.name),
        step && source.ref(step.step,[step.step.marker,step.step.name].filter(Boolean).join(" "))].filter(Boolean).join("<br>"),
      [esc(edge.result) || t("分岐なし","No case"),link(key,"L" + line)].join("<br>"),
      destination.filter(Boolean).join("<br>")
    ];
  });
  return heading + '<p>' + t(
    "登録画面の操作で指定した移動を開始状態・工程・分岐別に示します。固定リンクと画面内の状態変化は含みません。実行条件の成立は保証しません。",
    "Explicit navigation by starting state, step and case. Fixed links and in-screen state changes are excluded. Execution conditions may apply."
  ) + '</p>' + (table([t("出発画面","From screen"),t("開始状態","Start state"),t("操作・工程","Action and step"),
    t("結果・原文","Case and line"),t("遷移先・指定値","Destination and value")],rows,[22,13,25,14,26]) ||
    '<p>' + t("該当する遷移はありません。","No explicit navigation.") + '</p>') +
    '<p class="back">' + link("top",t("先頭へ","Back to top")) + '</p>';
}
