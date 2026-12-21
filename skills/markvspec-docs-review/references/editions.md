# 独立した日本語版の点検

全体点検・再構築・章の移動では、目次を見せる前に[章の欠落と独立試験](chapters.md)を始める。作業の前提を逆にたどり、旧版との比較、欠落と統合の対照試験を別々に記録する。

現行日本語版の全体点検は `node skills/markvspec-docs-review/scripts/headings.mjs extract --current-ja HEAD` で対象版の公開目次に載る原稿だけを抽出し、回答記録を `node skills/markvspec-docs-review/scripts/headings.mjs check --current-ja candidate.json` で照合する。旧稿の混入と提出漏れは失敗。ページ集合が異なる版は版ごとに全件を確認し、移動前後の比較を別に行う。サイトの入口と README はこのオプションの対象外なので別途確認する。

## 対象を決める

日本語版は `docs-site/src/manual.json` の順で読む。`index` と短い名前は `docs/ja/manual`、スラッシュを含む名前は `docs/ja` からの相対パス。公開 URL は manual/index が /ja/、concepts/index と reference/index は末尾の index を除いたディレクトリ。旧ページの転送は本文の代わりにならない。公開した版と候補のメニュー、配信された本文、検索、添付ファイルを照合する。英語版は独立して扱う。

[読者と課題の表](current-ja.tsv)を版とともに保存する。各行で第1問は目的に対する操作、第2～5問は準備、照合、誤認、次の判断を問う。列 action、start、check、trap、next がそれぞれの解答基準。案内先を直接開いたとき、書かれている例や操作が本当に目的に合うかも確かめる。設問と基準は読解評価用で、初見実習の担当には渡さない。

図書館の3章は `tutorial` として扱う。一つの題材を段階的に育て、各段階で変更の理由と結果を確かめて次の判断に使うため、目的と具体例をガイドと同じ配点で評価する。5問の解答基準は各章の行を使う。

## 資料を作る

リポジトリのルートから実行する。WORK は今回専用のディレクトリ、BASE と CANDIDATE は変更前後のコミット。新設・再公開ページは CANDIDATE のみを渡す。例は両版で公開された一ページ。全ページが同一構成なら --page の指定を外す。

```sh
S=skills/markvspec-docs-review
npm run build -w @markvspec/core
python3 -B "$S/scripts/workflows.py"
python3 -B "$S/scripts/prepare.py" "$S/references/current-ja.tsv" ja "$WORK/ja" "$BASE" "$CANDIDATE" --page manual/screen
python3 -B "$S/scripts/users.py" prepare "$WORK/users" "$BASE" "$CANDIDATE" --current-ja --page manual/screen
python3 -B "$S/scripts/order.py" prepare "$WORK/sequence" "$BASE" "$CANDIDATE" --current-ja --page manual/screen
```

当該版に存在しないページがあれば準備を止める。旧版のソースが残っていても、当時の目次にないページには初回評価を使う。本文と目的を比較する際は新旧双方の入口から同じ課題を実行し、移動先の実際の回答を記録する。

## 初見実習を独立させる

執筆に参加していない未読者に目的、環境、入口だけを渡す。再試行時も未読者を用意する。操作の代行、進行役が後で実行した検査、推測で補った手順は分けて残す。

- ブラウザーだけでボタン名を変え、保存した仕様を別セッションで開く。画面と原文で処理の不変を確かめる。
- 白紙から入力欄・送信を作り、未入力の表示と送信中の二重操作防止を自分の画面で確認する。エラー数と図だけでは条件分岐の確認は済まない。
- 受領した資料だけで、未入力と登録済みの処理を見分ける。別の事例で仕様の曖昧さを指摘できるか試す。
- 編集済みの版を引き継いで配布資料を作り、再出力の失敗、前回版の混入を見分ける。
- 見た目が同じ変更案を判別する。ステージ済みの差分や新規ファイルがある場合も含める。
- 実装から未知の照会条件を先に選び、リファレンスだけで指定場所、意味、既定値、競合時の優先順、出力と診断を説明できるか調べる。名前の掲載だけで合格にしない。

## 記録を検査する

読解4役の結果を固定したら日本語の作業先だけに context.py を適用し、構成評価の後で次を実行する。実習・追加検査の資料の形式は [作業別の評価](workflows.md) と [追加課題](probes.md) に従う。

```sh
python3 -B "$S/scripts/score.py" "$WORK/ja" "$WORK/ja-report"
python3 -B "$S/scripts/users.py" report "$WORK/users"
python3 -B "$S/scripts/order.py" report "$WORK/sequence"
python3 -B "$S/scripts/workflows.py" "$WORK/initial.json" "$WORK/final.json"
python3 -B "$S/scripts/probes.py" "$WORK/plan.json" "$WORK/first.json" "$WORK/last.json"
```

対象が日本語版のみなら compare.py による対訳比較は行わず、他言語は未評価と明記する。単独版の結果は日英の受入証跡とは区別する。旧版の採点や当時の日英ペアの再現には従来の full データを使う。
