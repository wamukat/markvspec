import { primaryDisplayState } from "@markvspec/core";
import { collectStaticStateFlowNodes } from "../state-flow.js";
import { esc, link, type HandoffContext } from "./handoff-common.js";

export function flowTitle({t}: HandoffContext) {
  return t("1A　状態遷移図", "1A　State transition diagram");
}

// An edge occupies its own print unit. Repeating the source node lets a
// branch continue on a new page without depending on a spanning connector.
export const stateFlowStyle = `
.flow-scope{break-after:avoid}
.flow-chart{break-inside:avoid}
.flow-edge{display:grid;grid-template-columns:1fr 2.3fr 1fr;align-items:center;break-inside:avoid;margin:.45em 0;font-size:.95em;text-align:center}
.flow-edge>*{min-width:0}
.flow-node{border:1px solid #40788a;border-radius:1.2em;padding:.35em .65em;background:#f0f6fa;font-weight:600}
.flow-initial{border:2px solid #087668;background:#e1f5ef}
.flow-route{position:relative;padding:.1em 1em;line-height:1.35}
.flow-route i{display:block;border-top:2px solid #35716e;margin:.35em -1em;position:relative}
.flow-route i:after{content:"";position:absolute;right:0;top:-.39em;border-left:.65em solid #35716e;border-block:.32em solid transparent}
.flow-group + .flow-group{border-top:1px solid #bdd0d9}
.flow-end{display:flex;gap:1em;align-items:center;margin:.45em 0;break-inside:avoid}
.flow-end .flow-node{width:23%;font-size:.95em}
@media screen and (max-width:620px){
.flow-edge{grid-template-columns:1fr;justify-items:center;padding:.5em 0}
.flow-node{width:85%}
.flow-route i{border-top:none;border-left:2px solid #35716e;height:1.4em;width:0;margin:.35em auto}
.flow-route i:after{top:auto;bottom:0;right:-.34em;border-inline:.4em solid transparent;border-top:.65em solid #35716e;border-bottom:none}
}
`;

export function stateFlow(c: HandoffContext, returns: Map<string, string[]>) {
  const { prefix, t, doc } = c;
  const spec = doc.composed;
  const heading = '<h2 id="' + prefix + '-flow">' + flowTitle(c) + " · " + esc(spec.screen.id) + "</h2>";
  const details = link(prefix + "-actions", t("3　処理と分岐", "3　Actions and cases"));
  const scope = '<p class="flow-scope">' + t(
    "開始状態と遷移先が明記された画面内の遷移を示します。↻ は同じ状態に戻る分岐です。遷移先から次の操作をたどれます。実行条件や図外の処理（別画面への移動、表示の変更など）は第3節で確認してください。",
    "Only explicit transitions within this screen are shown. ↻ returns to the same state. Follow a destination to see its outgoing transitions. For conditions and omitted operations such as navigation and display changes, see"
  ) + " " + details + "</p>";
  try {
    const names = collectStaticStateFlowNodes(spec);
    const first = primaryDisplayState(spec);
    const states = new Map(spec.states.map(s => [s.name, s]));
    const rank = (name: string) => states.get(name)?.preInitial ? 0 : name === first?.name ? 1 : 2;
    const ordered = names.filter(name => states.has(name)).sort((a,b) => rank(a) - rank(b));
    const groups = new Map(ordered.map((name,i) => [name, { id: prefix + "-state-" + i, routes: [] as string[] }]));
    const pending: [string,string][] = [];
    const node = (name: string, target?: string) => {
      const state = states.get(name);
      const initial = state && state === first;
      const label = (initial ? t("★ 初期 ", "★ Initial ") : state?.preInitial ? t("表示前 ", "Before display ") : "") + name;
      return '<div class="flow-node' + (initial ? ' flow-initial' : '') + '">' +
        (target ? link(target,label) : esc(label)) + '</div>';
    };
    // Match by property occurrence, not the spelling of the destination.
    // A declared local state may have a name resembling a screen ID.
    const edges = doc.actions.flatMap(action => {
      const owners = [
        ...action.steps.flatMap(step => [
          { step, outcome: undefined, transitions: step.direct.transitions },
          ...step.branches.map(branch => ({step, ...branch}))
        ]),
        ...action.otherwise.map(branch => ({step: undefined, ...branch}))
      ];
      return owners.flatMap(({step,outcome,transitions}) => transitions
        .filter(edge => (outcome ?? step?.step)?.propertyLocations.state?.some(loc => loc.line === edge.location.line))
        .map(edge => ({action,edge,step:step?.step,outcome})));
    });
    let number = 0;
    for (const [from, group] of groups) {
      for (const {action,edge,step,outcome} of edges) {
        if (edge.from !== from || !groups.has(edge.to)) continue;
        const n = edge.location.line;
        const result = [edge.result, outcome?.response?.definition].filter(Boolean).join(" · ");
        const id = prefix + "-route-" + (++number);
        const label = "T" + prefix.slice(1) + "." + number;
        const destination = groups.get(edge.to)!;
        const anchor = c.id(action.location).replace(/-l\d+$/u, "-l" + n);
        const operation = [...action.events.map(e => e.event), action.id, step?.marker, action.name].filter(Boolean).join(" · ");
        pending.push([anchor,link(id,t("遷移図 ", "Diagram ") + label)]);
        group.routes.push('<div class="flow-edge" id="' + id + '">' + node(from) +
          '<div class="flow-route">' + link(anchor,label + " · " + operation) +
          '<i aria-hidden="true"></i><b>' + (edge.to === from ? "↻ " : "") +
          esc(result || t("直接遷移","Direct transition")) + '</b></div>' +
          node(edge.to,destination.id) + '</div>');
      }
    }
    const rows = [...groups].map(([name,group]) => {
      const html = group.routes.join("") ||
        '<div class="flow-end">' + node(name) + t("画面内の遷移先なし","No outgoing in-screen transition") + '</div>';
      return '<div class="flow-group" id="' + group.id + '">' + html + '</div>';
    }).join("");
    for (const [key,back] of pending) {
      const links = returns.get(key) ?? [];
      links.push(back);
      returns.set(key,links);
    }
    const empty = number ? "" : "<p>" + t("開始状態と遷移先の両方を指定した画面内の遷移はありません。",
      "No explicit in-screen transitions with both endpoints.") + "</p>";
    // Keep compact diagrams together. Large diagrams can break between routes.
    const layout = number + groups.size <= 14 ? "flow-chart" : "flow-series";
    return heading + scope + empty + '<div class="' + layout + '">' + rows + '</div>';
  } catch {
    return heading + '<p class="warn">' + t("図を生成できませんでした。遷移先は処理ごとに確認してください。",
      "Could not render the diagram. Check each action for its destinations.") + " " + details + "</p>";
  }
}
