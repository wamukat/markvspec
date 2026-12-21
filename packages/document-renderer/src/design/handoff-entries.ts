import type { ReaderModel } from "@markvspec/core";
import { esc, link, table, type HandoffContext } from "./handoff-common.js";

export function projectEntries({uses}: ReaderModel, index: NonNullable<ReaderModel["index"]>, all: HandoffContext[], t: HandoffContext["t"]) {
  const byFile = new Map(all.map(c => [c.doc.file,c]));
  const entries = new Map([...index.project.screens,...index.project.templates].map(item => [item.id,item]));
  const registered = new Set<string>();
  const screens: string[][] = [];
  const templates: string[][] = [];
  const missing = t("未指定","Not specified");
  const loaded = t("読み込み済み","loaded");
  function identity(c: HandoffContext, registrationId?: string) {
    const { id, title, heading } = c.doc.definition.screen;
    const entry = registrationId && entries.get(registrationId);
    let name = esc(title ?? heading ?? missing);
    if (entry && entry.title && entry.title !== title) {
      const line = entry.propertyLocations.title?.[0]?.line ?? entry.location.line;
      name += "<br>" + link("index-l" + line,t("登録名 ","Registered as ") + entry.title);
    }
    return ['<b id="entry-' + c.prefix + '">' + link(c.prefix,id ?? missing) + '</b>',
      name];
  }

  // Registration edges retain project order. Traversing documents instead
  // would place a dependency at its first use and could count it twice.
  for (const use of uses) {
    if (use.kind !== "registration") continue;
    const c = byFile.get(use.to);
    if (!c) throw new Error("Missing registered document: " + use.to);
    registered.add(use.to);
    const line = use.from.occurrence.line;
    const path = esc(use.to) + "<br>" + link("index-l" + line,"L" + line);
    const screen = c.doc.definition.screen;
    if (screen.type === "template") {
      // Only a successfully read definition reaches this renderer.
      templates.push([...identity(c,use.id),loaded,path]);
    } else {
      screens.push([...identity(c,use.id),esc(screen.route ?? missing),path]);
    }
  }
  const references = all.filter(c => !registered.has(c.doc.file)).map(c => {
    const type = c.doc.definition.screen.type;
    return [type === "partial" ? t("部分画面","Partial") : type === "template" ?
      t("テンプレート","Template") + "<br>" + loaded : t("画面","Screen"), ...identity(c),esc(c.doc.file)];
  });
  function group(title: string, headers: string[], rows: string[][], widths: number[]) {
    return '<h3>' + title + t("（" + rows.length + "件）"," (" + rows.length + ")") + '</h3>' +
      table(headers,rows,widths);
  }
  const name = t("名称","Name");
  const source = t("パス・登録行","Path and entry line");
  return '<h2 id="index">' + t("文書一覧","Project contents") + '</h2>' +
    group(t("登録画面","Registered screens"),["ID", name, t("ルート（route）","Route"),source],screens,[26,23,18,33]) +
    group(t("登録テンプレート","Registered templates"),["ID", name, t("読込状態","Load status"),source],templates,[26,23,18,33]) +
    group(t("参照のみ","References only"),[t("種類","Type"),"ID",name,t("パス","Path")],references,[15,27,23,35]);
}
