# 状態遷移の到達性と異常系を確認する

#2248 の試作。0.8.0 候補 dd474b0 の匿名例 `examples/02-states/async-loading.vspec.md`（SCR-ASYNC-LOADING）を基に、リポジトリ直下で実行する。

```sh
npm run build -w @markvspec/core
node scripts/probe-state-recovery.mjs
```

変更はメモリ上だけで行う。各行に期待値、実測、根拠を JSON で出力し、不一致で停止する。行番号は加工後の入力に対応する。9入力は CLI の `validate --fail-on-warnings` でもエラー・警告ともに0件だった。

## 照合条件

この画面では初期状態 idle だけを入口とする。既存パーサーが展開した Action の transitions と actionTransitionCaseReference を使い、初期状態から到達できる状態を順に辿る。画面外への navigate はこの画面の出口として扱う。

要求を別に与え、再試行は fetch-error から A-RefreshItems.P1.sent で fetching へ、失敗は fetching から A-HandleItemsResponse.P1.failure で fetch-error へ進む直接の経路を探す。送信失敗 send-failed は応答失敗の代用にならない。以下では特記しない限り両経路を必須とする。要求は実験用の入力であり、DSL には追加しない。

| 条件 | 期待・実測 | 根拠 |
| --- | --- | --- |
| 無変更 | 正常 | 5状態すべてに到達 |
| orphan を追加 | 指摘 | 19行目の宣言に到達する case がない |
| 再試行を From から削除 | 指摘 | failure の到達先から sent に進めない |
| failure を削除 | 指摘 | success と empty はあるが必須の応答失敗がない |
| 同じ削除で失敗要件なし | 保留 | API 契約で必要な結果を確認する |
| empty を From から外し終端に指定 | 正常 | A-HandleItemsResponse.P1.empty の到達先で終了 |
| leave を追加 | 画面外 | A-HandleItemsResponse.P1.leave から SCR-DETAIL に遷移。遷移先の存在は別途確認する |
| 送信に自由文 when を追加 | 保留 | A-RefreshItems.P1.sent が許可される条件を確認する |
| 再試行を外し要件なし | 保留 | 復帰手段が必要か確認する |

9件すべて期待と一致した。指摘3件の見逃しは0/3、正常・画面外3件の誤検出は0/3、保留は3/9。保留は精度の分母から除いた。

## 採否

現段階で標準の警告・エラーには採用しない。入口が確定した単一画面の到達不能は任意の情報表示、明文化された必須経路の欠落は個別レビューの警告候補とする。終端や画面外は通知せず、根拠のない欠落は質問に留める。

試作はこの例の単一変更で最初の判定だけを返す。Process の条件があれば画面全体を保留する。実際のボタンの表示・操作可否、別の入口、複数 Process で同名の case、間接的な復帰経路は評価していない。一般化の前にこれらを含む別入力で確認する。
