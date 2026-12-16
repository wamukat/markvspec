# MarkVSpec 0.8.0 リリースノート案

2026-12-17 のローカル検証。候補は `dd474b0195e66aa958ecef4db3c68ef644ed8511`。ルート、core、document-renderer、exporter、CLI、VS Code 拡張、docs-site はすべて 0.8.0。未公開でタグなし。

## 0.7.1 からの変更

- 共有 Template、Slot、Partial の配置と状態対応をプレビューと出力に反映。祖先条件、評価できない条件、フィールドエラーの表示と印刷時の折り返しを改善。
- プロジェクト単位の要約、ルート解決、参照先の診断位置と重複排除を改善。日英の短い入力で確定済みの操作や API を認識する。自由文の要件充足は引き続き原文と照合する。
- 作成スキルと例の監査を追加。旧 Action は[移行手順](../guide/migration.md)を参照。スキルの更新は別途必要。

## 配布物の確認

macOS、Node 22.22.2、npm 12.2.1、VS Code 1.147.0。npm ci 後に npm pack と package:vsix で作成。ハッシュは今回試験したローカルファイルの SHA-256。

| 配布物 | SHA-256 |
| --- | --- |
| markvspec-cli-0.8.0.tgz | 5880268c8dd0157c8f2a71b6677ae1b61e87846bfb736f6ed6f7ce2e203d8380 |
| markvspec-0.8.0.vsix | 64160a07ccc27e753af250cd83160622130c3392c2fff5b9c4c5d9ea726f221e |

- CLI は空の npm プロジェクトと [npm 版 0.7.1](https://registry.npmjs.org/@markvspec/cli/-/cli-0.7.1.tgz) からの更新で 0.8.0 を確認。設定ファイルと入力のハッシュを維持し、カスタム見出しも反映。厳格検証は正常例で警告なし、id 欠落で1行目を指摘し終了1。
- VSIX は個別の user-data-dir と extensions-dir で新規導入と [GitHub 版 0.7.1](https://github.com/wamukat/MarkVSpec/releases/download/v0.7.1/markvspec-0.7.1.vsix) からの更新を確認。両方で wamukat.markvspec@0.8.0、5コマンド、プレビュータブ、正常例で診断なし、type 欠落と未定義要素の診断を確認。更新時の settings.json は同一で折返し on、タブ幅3を維持。初回の45秒タイムアウト後、検証ドライバーを起動時に有効化し上限130秒で再実行。
- 共通例は examples/02-states/async-loading.vspec.md。初期、取得中のみ Refresh 無効、取得後2行、空、エラーの出し分けを両経路の CLI 出力とインストール済み拡張の描画結果で照合。CLI の PDF は両方15頁で抽出文が一致。拡張は実ホストで起動を確認し、別途 VS Code API を模した環境で配布バンドルからプレビューと単体 HTML を生成。後者を候補の PDF 出力処理に通し17頁、3頁目の遷移図を確認。実ウィンドウの目視と保存ダイアログ経由の出力は未確認。

## 判断

CLI の単独導入では HTML と PDF の状態遷移図が原文になる。前版でも再現し、同じ npm プロジェクトに mermaid@11.15.0 を追加すると PDF 3頁目に図が戻った。拡張は描画資材を同梱する。CLI の依存関係または同梱方法を決め、単独導入で再検証するまで一括配布は保留する。

### リリース検査と残作業

`npm run check:release` 初回は PDF テストで Chrome が出力後に終了せず失敗。再実行で613テスト、スキル監査、文書・サイト、33例の厳格検証と HTML、README 検査が通過し終了0。ただし印刷検査は既定で PDF 失敗を許容し、先頭例で中断していた。`MARKVSPEC_REQUIRE_PDF=1 bash scripts/markvspec-print-regression.sh <出力先>` では2件目 responsive-profile で書き出し後に Chrome が終了処理のタイムアウトを報告し、終了1となった。

VSIX の導入・更新は合格。PDF の一括生成を安定して完走できるまで、拡張も含めて配布を保留する。全例での PDF 検査、別 OS、公開先での確認、公開ワークフロー、タグ作成は未実施。候補を変更した場合は新しい成果物で再検証する。

代表6例を CLI で個別に再出力したところ、5件が終了0、responsive-profile のみ終了1。PDF は6件とも pdfinfo で読み取れ、順に5、6、18、18、17、11頁だった。ファイルの存在だけで検査を合格にしない。

また hello-screen、account-dashboard、profile-page-with-template の末尾1頁は本文がなく、縮小画像でも背景以外を確認できなかった。公開前に改ページを再確認する。
