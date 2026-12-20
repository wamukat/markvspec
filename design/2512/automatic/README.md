# #2512　自動生成で比較する実験

製品には組み込まない設計検証用の差分。基準は auto-ce/generator.zip（SHA-256 6669659f71ee63bd6d5d6312d98288877cd05a418911472122535a01ea25ef76）。先行版のエンジン・依存関係・撮影・生成コードを変更せず、同一の出力HTMLから両版を作成する。横並びボタンの注釈がある図だけ今回案で再撮影する。配布用 generator.zip には両版を同梱した。

[実装へ渡す仕様と自由抽出試験](implementation.md)に改修版の結果を記載した。以下の表は改修前の記録。

## 再現

リポジトリのルートで、空の展開先を指定する。Node.js 22.22.2 と Chrome 160 で確認した。

```sh
base="$HOME/.codex/visualizations/2026/12/20/auto-ce/generator.zip"
dest=$(mktemp -d)
unzip -q "$base" -d "$dest"
cp design/2512/automatic/src/* "$dest/kit/src/"
mkdir "$dest/kit/input"
cp design/2512/ja/application.vspec.md.txt "$dest/kit/input/application.vspec.md"
cp examples/01-basics/book.vspec.md "$dest/kit/input/"
cp design/2512/new.vspec.md.txt "$dest/kit/input/new.vspec.md"
cp design/2512/automatic/transfer.vspec.md.txt "$dest/kit/input/transfer.vspec.md"
cd "$dest/kit"
npm ci --ignore-scripts --no-audit --no-fund
node src/run.cjs input/*.vspec.md
node src/check.cjs generated/candidate
node src/compare.cjs generated
(cd generated && python3 ../src/compare.py)
```

最後の2行は左右比較用で、最後の行には pypdf 6.21.4 が必要。通常の生成は run.cjs まで。新しい出力先は OUT 環境変数、今回案だけの生成は MODE=candidate で指定する。入力は信頼できる .vspec.md のファイル名を列挙し、同名の別ファイルは実行を分ける。実験用の再生モードは入力全体の変更を検出しないため、比較には毎回新しい出力先で既定の両版生成を使う。

## 確認した範囲

|日本語原文|先行版|今回案|
|---|---:|---:|
|プランの申込み|9頁|7頁|
|本の予約|4頁|4頁|
|梱包台の確保|6頁|4頁|

- 両版の HTML、A4 PDF、出典一覧、比較冊子の全てをプログラムで生成。前回と同じ3入力で先行版の HTML もバイト一致。図の掲載位置と章の対応から24見開きを選び、両案の全頁を収録。同じ頁が複数回現れる。章が分かれると見開きの内容が部分的に異なる。
- 先行版の図17件を今回案は14枚に集約。申込みの送信失敗と応答失敗は同じバナーを表示し、個々の分岐への参照を残す。梱包台は操作ごとに標準図で確認できた状態を併記。申込みで空枠だった過去の静的試作は古いビルドによるもの。今回の比較にその試作を使わない。
- 初版の独立点検でログインの端末別の配置を処理開始条件と誤認し得る問題と、ラベル内のチェックボックス漏れを検出。両方を修正し再確認。日本語3件では両版とも抽出対象51値、PDF内リンク先の頁を照合。今回案で既存45作例と ID 変更・長文・多数状態の追加3件を生成し、頁数、390px幅、全図の参照、内部リンク、原文の非空行の対応を検査。
- 画面図の外側にはみ出す小さい識別子は共通の撮影範囲で欠けることがある。表示の有無は静的な図の観測。条件の評価不能と実行可否を網羅的に検証する製品モデルは未実装。原文は先行版の章分割に依存する。行の存在だけでは意味の保存を証明できない。１頁を超える表示単位はエラーになり得る。正常終了しない場合は途中結果を配布しない。
- 頁数と単独レビューで採否は決めない。手書き見本の読解成績を自動生成版に適用しない。[独立比較試験](../evaluation.md)は別途必要。

実行ログと配布資料は ~/.codex/visualizations/2026/12/20/2512-ja/automatic/ に保存した。
