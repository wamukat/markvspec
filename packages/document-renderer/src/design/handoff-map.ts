import { esc, link, type HandoffContext } from "./handoff-common.js";
import { navigationLinks, type projectRoutes } from "./handoff-navigation.js";

type Project = ReturnType<typeof projectRoutes>;
type Route = Project["routes"][number];
type Translate = HandoffContext["t"];

export function mapTitle(t: Translate) {
  return t("画面間遷移図","Screen transition diagram");
}

// Partition by undirected, resolved connections. Preserve direction separately
// and never connect candidates of an ambiguous route to the source.
function topology({ screens, routes }: Project) {
  const nodes = Array.from(screens.values(), screen => ({
    screen, adjacent: new Set<HandoffContext>(), outgoing: new Map<string, Route[]>(), exits: false
  }));
  const byScreen = new Map(nodes.map(node => [node.screen,node]));
  for (const route of routes) {
    const { source, target, kind, edge } = route;
    const node = byScreen.get(source)!;
    if (target && source !== target) {
      node.adjacent.add(target);
      byScreen.get(target)!.adjacent.add(source);
      node.exits = true;
    }
    const key = target?.prefix ?? kind + ":" + edge.target;
    const paths = node.outgoing.get(key) ?? [];
    paths.push(route);
    node.outgoing.set(key,paths);
  }
  const isolated = nodes.filter(node => !node.adjacent.size);
  const seen = new Set<HandoffContext>();
  const groups = [];
  for (const node of nodes) {
    if (!node.adjacent.size || seen.has(node.screen)) continue;
    const members = [node];
    seen.add(node.screen);
    for (const member of members) for (const next of member.adjacent) {
      if (seen.has(next)) continue;
      seen.add(next);
      members.push(byScreen.get(next)!);
    }
    groups.push(members);
  }
  return { groups, isolated };
}

// Long titles and literal URLs remain available via the linked screen and
// transition row. Keep even repeated branch labels within a print fragment.
function compact(value: string, limit: number) {
  const chars = Array.from(value);
  return esc(chars.length > limit ? chars.slice(0,limit).join("") + "…" : value);
}

function branches(paths: Route[], t: Translate, continued: boolean) {
  const { source, target, kind, edge } = paths[0];
  const destination = target
    ? (target === source ? t("自己宛 ","Self ") : "") + link("node-" + target.prefix,t("図内 · ","Diagram · ") + target.doc.definition.screen.id!) + " " + compact(target.doc.definition.screen.title ?? "",24)
    : (kind === "ambiguous" ? t("候補が複数","Ambiguous") : kind === "external" ?
      t("外部","External") : t("未登録","Unregistered")) + " · " + compact(edge.target,80);
  const refs = paths.map(({ anchor, number }) =>
    '<span id="map-' + anchor + '">' + link(anchor,number) + '</span>').join(" ");
  const arrow = continued ? "" : '<span class="arrow">→</span>';
  const more = continued ? "<b>" + t("同じ発着の続き","Same connection (continued)") + "</b><br>" : "";
  return '<div class="branch">' + arrow + '<div class="' +
    (target ? "endpoint" : "endpoint outside") + '">' + more + destination + '<br>' + t("表の行 ","Rows ") + refs + '</div></div>';
}

function component(nodes: ReturnType<typeof topology>["isolated"], title: string, t: Translate) {
  const rows: string[] = [];
  for (const { screen, adjacent, exits, outgoing } of nodes) {
    const { id, title } = screen.doc.definition.screen;
    const terminal = adjacent.size && !exits ? '<b> · ' + t("終点","End") + '</b>' : "";
    const label = link(screen.prefix,t("詳細 · ","Details · ") + id!) + terminal + (title ? "<br>" + compact(title,64) : "");
    // Bound each print fragment in both dimensions. A large fan-out or
    // many cases on one edge repeat the source and destination together.
    const edges: string[] = [];
    for (const paths of outgoing.values()) {
      for (let i = 0; i < paths.length; i += 8) edges.push(branches(paths.slice(i,i+8),t,i > 0));
    }
    for (let i = 0; i < Math.max(1,edges.length); i += 4) {
      const anchor = i ? "" : ' id="node-' + screen.prefix + '"';
      const more = i ? t("（続き）"," (continued)") : "";
      rows.push('<tr><td><div class="tree"><div class="origin"' + anchor + '>' + label + more +
        '</div><div class="branches">' + edges.slice(i,i+4).join("") + '</div></div></td></tr>');
    }
  }
  return '<h3>' + title + '</h3><table class="spec project-map" role="presentation"><tbody>' + rows.join("") + '</tbody></table>';
}

export function projectMap(project: Project, t: Translate) {
  const heading = '<h2 id="project-map">' + mapTitle(t) + '</h2>';
  const table = navigationLinks(t,project.routes[0]);
  try {
    const { groups, isolated } = topology(project);
    const summary = t(
      "登録画面間の明示的な移動を、向きを問わずつながる群に分けます。ほかの登録画面との出入りがない画面は孤立、入るだけの画面は終点です。孤立は不具合とは限りません。入口は推定せず、条件の成立や到達を保証しません。",
      "Groups connect registered screens by explicit navigation in either direction. Isolated screens have no links to or from other registered screens and may be intentional. Ends only have incoming links from other screens. No entry is assumed or runtime reachability guaranteed."
    );
    const guide = t("左から矢印をたどります。「詳細」は画面の説明へ、「図内」は遷移先の画面がある左欄へ移動します。T番号は表の各行を示します。","Follow arrows from the left. Details opens the screen description. Diagram points to the destination in the left column. T numbers identify table rows.");
    const count = t("孤立画面","Isolated screens") + " · " + isolated.length;
    const html = heading + '<p>' + summary + '</p><p>' + guide + "<br>" + table + '</p>' +
      groups.map((members,i) => component(members,mapTitle(t) + t(" · 群 "," · Group ") + (i+1) +
        " · " + members.length + t("画面"," screens"),t)).join("") +
      (isolated.length ? component(isolated,mapTitle(t) + " · " + count,t) : '<p>' + count + '</p>');
    return { html, mapped: true };
  } catch {
    const html = heading + '<p class="warn">' + t("画面と矢印の配置に失敗しました。","Could not lay out screens and arrows. See ") +
      link("index",t("文書一覧","Project contents")) + t("と"," and the ") + table + t("を参照してください。",".") + '</p>';
    return { html, mapped: false };
  }
}

export const mapStyle = `
.project-map [id^="map-project-route-"]{display:inline-block;white-space:nowrap}
nav:has(a[href^="#node-"],a[data-print-target^="#node-"]) a{display:inline-block;max-width:100%}
.project-map .tree{display:grid;grid-template-columns:36% 64%;align-items:center;line-height:1.35}
.project-map .origin,.project-map .endpoint{border:1px solid #47827f;border-radius:5px;padding:.28em .5em;background:#e6f5f2}
.project-map .endpoint{background:white;flex:1;min-width:0}
.project-map .outside{border:dashed 1px #985515;background:#fff6e4}
.project-map .branches,.project-map .branch{position:relative}
.project-map .branch{display:flex;align-items:center;padding:.12em 0 .12em 1em}
.project-map .branches:not(:empty):before,.project-map .branch:before{content:"";position:absolute;left:0;top:50%;width:1em;border-top:2px solid #176866}
.project-map .branch:before{left:1em;width:0;top:0;bottom:0;border-top:none;border-left:2px solid #176866}
.project-map .branch:first-child:before{top:50%}
.project-map .branch:last-child:before{bottom:50%}
.project-map .arrow{color:#176866;font:bold 1.45em/1 sans-serif}
@media screen and (max-width:760px){
.project-map td:before{display:none}
.project-map td{padding:.2em 0}
.project-map .tree{font-size:.96em}
}
`;
