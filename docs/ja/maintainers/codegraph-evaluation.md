# CodeGraph の導入判断（#1419）

現時点では常設も試験導入も見送る。下記の4例中3例は既存検索の結果が11行未満で、候補の絞り込みよりも、仕様書、テスト、生成結果を確認する作業が残る。課題が広い検索結果の読み取りにある場合は、まず定義や対象パッケージに検索を限定する。複数パッケージをまたぐ呼び出し元の調査で見落としや大量の出力が繰り返される場合に再検討する。

候補は [colbymchenry/codegraph](https://github.com/colbymchenry/codegraph)（[npm パッケージ定義](https://github.com/colbymchenry/codegraph/blob/main/package.json) の `@colbymchenry/codegraph` 1.6.7、[MIT](https://github.com/colbymchenry/codegraph/blob/main/LICENSE)）。公式 README によると TypeScript、JavaScript、Python、Go などの定義・呼び出し・import を解析し、プロジェクトの `.codegraph/codegraph.db` に SQLite のグラフと全文索引を保存する。MCP はローカルの標準入出力で接続できる。利用統計の送信設定は別にある。

## 既存検索の実測

各行で `git grep -n -w SYMBOL 82e4cc6 -- 'packages/*/src/*.ts'` を実行した。時間は同一端末で初回を除く3回の中央値。ファイル数はヒットしたファイル数で、時間は検索のみ。バイト数は標準出力の大きさで、トークン数や作業全体のコストを示さない。CodeGraph は実行しておらず削減効果は未測定。

| SYMBOL | 行 | ファイル | バイト | ms |
| --- | ---: | ---: | ---: | ---: |
| parseMarkVSpec | 256 | 8 | 34221 | 168.5 |
| validateMarkVSpec | 5 | 4 | 473 | 187.0 |
| stateScreenElementsForModel | 9 | 5 | 1013 | 140.2 |
| renderDesignDocumentHtml | 4 | 2 | 671 | 153.0 |

## 再検討時の手順と運用案

1. 同一コミットの隔離作業コピーを用意し、案件資料を含めない。版を固定した CLI を一時環境に用意し、`CODEGRAPH_TELEMETRY=0` を設定して `codegraph init` を実行する。試験用 MCP クライアントだけに `codegraph serve --mcp --no-telemetry` を stdio で登録する。常用設定は変更しない。
2. 上の4つの関数について、定義から呼び出し元と対応テストを特定する。既存検索とグラフ併用で順序を交替し、同一モデルの新規セッションで比較する。#1419 のコメントに各試行の版、索引作成・同期時間、ツール呼び出し数、実際に開いたファイル数、入力トークン、所要時間、誤検出と見落としを残す。
3. グラフは候補探索に使い、変更後は `codegraph sync` で更新する。結論は実ソース、テスト、DSL 文書と出力、チケットの受入条件で確認する。試験後は専用サーバーを停止し索引と試験環境を片付ける。見落としが増えず、索引費用を含めて時間と入力トークンが減る場合に限り導入を再検討する。
