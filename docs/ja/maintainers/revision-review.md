# 二つの版で表示の変更を追う #2247

候補 dd474b0 の CLI 0.8.0 と examples/05-reuse を固定。各版は共有2文書と各60項目を追加した2画面が基礎で、変更前1,060行、変更後1,055行。初期状態だけの比較ではエラー時の変更を見逃す。

## 再現

未使用のディレクトリ名を指定する。差分があれば git diff は終了1を返す。

~~~sh
node scripts/revision-review-fixture.mjs trial
git diff --no-index -- trial/before trial/after
for v in before after
do
  markvspec validate "trial/$v" --fail-on-warnings
  markvspec export html "trial/$v" --out "trial/html-$v"
done
~~~

Git 差分の前後から定義と配置を探す。消えた ID は旧版から調べる。親の表示条件が変わったら子を列挙し、共有ファイルなら両版の参照元と親子の状態対応まで検索する。各画面の HTML の State Views で同じ状態のワイヤーを版間比較する。影響は表示文言または表示有無が変わった画面・状態・要素 ID の組で数える。

| 事前に定めた確認箇所 | 画面 | 状態 | 件数 |
| --- | --- | --- | --- |
| E-Field18 文言と E-Field37 削除 | SCR-ALPHA | idle、fetching、fetch-error | 6 |
| L-Details 配下の E-Indicator | SCR-ALPHA | idle で消失、fetching で出現 | 2 |
| Template の E-HomeLink | 両画面 | 全3状態 | 6 |
| Partial の E-ProfileError | 両画面 | fetch-error のみ | 2 |

## 結果

2026-12-17、両版の厳格検証に合格。独立したエージェント2名が各1回、片方は8文書全文、もう片方は Git 差分と関連箇所から調査した。両者に HTML から状態ごとに抽出したワイヤー本文を渡した。全文は20秒、絞り込みは23秒。どちらも16/16件を特定し、見落とし0件、過剰抽出0件。初回の資料読込み開始から確認箇所の保存までを秒単位で測定し、準備と出力生成は除外した。

今回は全6画面状態に共有変更が及び、時間短縮は確認できない。人のレビュー速度や視覚的な崩れは未評価。小規模な局所変更は上記手順を使い、多数の参照元で追跡漏れが再発したら旧新版の参照元と状態対応の一覧出力を検討する。条件を評価できない場合は絞り込みから除外せず全文確認に戻す。
