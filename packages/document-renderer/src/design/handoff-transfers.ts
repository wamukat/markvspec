import type { ReaderDocument } from "@markvspec/core";
import { esc, link, table, type HandoffContext } from "./handoff-common.js";

export function transferAppendix(root: HandoffContext, screens: ReaderDocument[]) {
  const { t } = root;
  const labels = new Map([
    ["save", t("保存", "Save")], ["restore", t("復元", "Restore")],
    ["consume", t("復元して消費", "Restore and consume")], ["discard", t("破棄", "Discard")]
  ]);
  const entries = screens.flatMap((doc, i) => {
    const order = new Map<string,number>();
    return (doc.definition.transfers ?? []).map(op => {
      const position = (order.get(op.branch) ?? 0) + 1;
      order.set(op.branch, position);
      const id = "transfer-" + i + "-" + op.line;
      const model = doc.definition.screenData?.find(data => data.name === op.model);
      const modelId = "model-" + i + "-" + model?.line;
      const name = labels.get(op.operation) + " · " + op.branch;
      return {op, doc, position, id, model, modelId, name};
    });
  });
  const endpoints = [...new Set(entries.map(e => e.op.endpoint))];
  const index = endpoints.map((endpoint, i) => {
    const group = entries.filter(e => e.op.endpoint === endpoint);
    function refs(save: boolean) {
      return group.filter(e => (e.op.operation === "save") === save).map(e => link(e.id,e.name)).join("<br>");
    }
    return ['<span id="endpoint-' + i + '">' + esc(endpoint) + "</span>",
      refs(true) || t("公開元の画面は未提供","Publishing screen not supplied"),
      refs(false) || t("指定範囲内に利用の記載なし","No use declared in supplied screens")];
  });
  const details = entries.map(({op,doc,position,id,model,modelId}) => {
    const line = doc.file + " · L" + op.line;
    const evidence = doc.source.lines[op.line-1].raw;
    return ['<b id="' + id + '">' + labels.get(op.operation) + " · " + op.operation + "</b><br>" +
      esc(op.branch) + "<br>" + t("分岐内の受渡し順 ","Transfer order in case ") + position,
      link("endpoint-" + endpoints.indexOf(op.endpoint),op.endpoint) +
        (model ? "<br>" + link(modelId,"model." + model.name + " · " + model.type) +
          (model.scope ? "<br>" + t("範囲 ","Scope ") + esc(model.scope) : "") : ""),
      (doc === root.doc ? link(root.line(op.line),line) : esc(line)) + "<br>" + esc(evidence)];
  });
  const types: string[][] = [];
  const seen = new Set<string>();
  for (const {model,modelId,doc} of entries) {
    if (!model || seen.has(modelId)) continue;
    seen.add(modelId);
    const source = (n: number) => doc === root.doc ? link(root.line(n),doc.file + " · L" + n) : esc(doc.file) + " · L" + n;
    const name = esc(doc.definition.screen.id) + "<br>model." + esc(model.name);
    types.push(['<b id="' + modelId + '">' + name + '</b>',esc(model.type) + "<br>" + esc(model.source),source(model.line)]);
    for (const field of model.fields) {
      types.push([name + "." + esc(field.name),esc(field.type) + (field.nullable ? "?" : "") +
        (field.requiredWhen ? "<br>" + t("必須条件 ","Required when ") + esc(field.requiredWhen) : ""), source(field.line)]);
    }
  }
  return '<h2 id="transfers">' + t("6　関連画面の受渡し","6　Transfers across screens") + "</h2>" +
    "<p>" + screens.map(doc => esc(doc.definition.screen.id) + " · " + esc(doc.file)).join("<br>") + "</p>" +
    "<p>" + t("指定した画面の宣言だけを照合しています。一致は実行時の型互換性や到達性を保証しません。記載順は画面間の実行順を示しません。",
      "Only declarations in the supplied screens were compared. Matches do not guarantee runtime type compatibility or reachability. Listing order does not imply execution order across screens.") + "</p>" +
    (table([t("公開名","Publication"),t("保存","Save"),t("利用","Use")],index) ||
      "<p>" + t("指定範囲内に受渡しの記載なし","No transfers declared in supplied screens") + "</p>") +
    table([t("操作・実行分岐","Operation and case"),t("公開名・モデル","Publication and model"),
      t("出典・原文","Source and declaration")],details) +
    (types.length ? "<h3>" + t("受渡しに使うモデルの型","Declared transfer types") + "</h3>" +
      table([t("画面・モデル・フィールド","Screen, model and field"), t("型・供給元・必須条件","Type, source and requirement"),
        t("宣言箇所","Declaration")],types) : "") +
    '<p class="back">' + link("transfers",t("公開名に戻る","Back to publications")) + " · " + link("top",t("先頭へ","Back to top")) + "</p>";
}
