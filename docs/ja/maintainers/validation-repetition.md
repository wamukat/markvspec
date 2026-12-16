# 複数項目の検証仕様を変更する費用

**推奨** ボタン名は操作の説明に一度だけ書き、共通の処理方針は Business Rule にまとめる。各検証には対象、条件、コード、埋字、個別の動作を残す。検証行だけで完結する帳票が必要なら、全文を維持して範囲を限定した一括編集を使う。

## 比較した小さなフォーム

既存の `## Validations` を使った匿名例。Name と Region のそれぞれに必須と長さのチェックを置いた。4件とも `check` は Press Confirm、最初の3件の `description` は Keep input and stop。Region の桁数超過だけ Show picker and stop とした。

| ID | 対象と条件 | コード | メッセージと埋字 |
| --- | --- | --- | --- |
| V-Check1 | Name が空 | ERR-Required | Enter {0}、{0}=Name |
| V-Check2 | Name が12文字超 | ERR-Length | Limit {0} to {1}、{0}=Name、{1}=12 |
| V-Check3 | Region が空 | ERR-Required | Enter {0}、{0}=Region |
| V-Check4 | Region が4文字超 | ERR-Length | Limit {0} to {1}、{0}=Region、{1}=4 |

集約案では4件の check と最初の3件の description に `See R-Valid` と書いた。R-Valid の説明は `Press Confirm. Keep input and stop on failure except V-Check4.` とし、例外は検証行に残した。これは文章による参照で、DSL の継承機能ではない。

## 比較結果

変更箇所はソースの記述数。編集操作の回数とは区別する。

| 方法 | ボタン改名 | 共通失敗動作の変更 | 1行で読める範囲 | 診断と生成設計書 |
| --- | ---: | ---: | --- | --- |
| 各検証に全文 | 4 | 3 | 全条件と動作 | 各行で確認できるが、同じ動作の表記ずれは別途比較する |
| R-Valid に集約 | 1 | 1 | 条件と例外 | 共通動作はルールへ移って読む。文章参照の解決は作者が確認する |
| 全文と範囲限定の一括編集 | 4 | 3 | 全条件と動作 | 出力と診断は全文案と同一。変更前後の差分で例外の保持を確認する |

v0.7.1 で全文案と集約案を `validate --fail-on-warnings` に通し、両方ともエラーと警告は0件。静的 HTML の検証表で両案に ERR-Length、Region の {1}=4 と例外動作が残った。集約案では See R-Valid が表示され、共通動作は Business Rules で確認できた。表のプロパティと明細に同じ文が出るため、HTML の文字列出現数はソースの修正箇所数に使えない。

この比較で実証したのは4件の編集範囲と表示内容まで。大きなフォームでの確認時間や参照の読み落としは未測定。新しい共通化記法を導入する前に、例外が多いフォームでもルールを辿れるかを確かめる。
