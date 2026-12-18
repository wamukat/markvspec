# VS Code で続きを書く

VS Code 1.100 以降の 1.x と [申込フォームの原文](https://github.com/wamukat/MarkVSpec/blob/main/examples/03-actions/form-submit-flow.vspec.md)を用意します。[ブラウザーで保存したファイル](try.md)も使えます。原文と画面を並べ、変更が反映されることと、誤った参照を見つけて直せることを確認しましょう。

手元の画面を使う場合は名前を変えずに開きます。以下の `idle` は自分の画面の初期状態、`E-SubmitButton` は確認したい項目の ID に読み替えてください。わざと誤りを作る練習には見本のコピーを使います。

## 原文とプレビューを並べる

1. VS Code の「拡張機能」で `@id:wamukat.markvspec` を検索し、発行元が `wamukat` の **MarkVSpec** をインストールします。特定の版を使うときは [GitHub Releases](https://github.com/wamukat/MarkVSpec/releases) の該当版から `markvspec-<版番号>.vsix` を取得し、「拡張機能」の「…」から **Install from VSIX...** を選んでそのファイルを開きます。
2. 原文を `form-submit-flow.vspec.md` という名前で保存し、VS Code で開きます。画面右下の言語モードが **MarkVSpec** になっていることを確かめます。Markdown と出るときは、ファイル名の末尾に余分な `.md` や `.txt` が付いていないか調べます。
3. 原文にカーソルを置き、Ctrl+Shift+P（Mac では ⌘⇧P）でコマンドパレットを開いて **MarkVSpec: Open Preview** を実行します。プレビューの目次から **State Views** を開き、`idle` のフォームを探します。
4. 原文の `### 4:E-SubmitButton Button` の下で `- label: Submit` を `- label: 申し込む` に変更します。すでに「申し込む」なら「このプランで申し込む」に変えてみます。Plan の下のボタンが変わったら原文を保存します。

## 違う画面や古い文言が見えるとき

別の画面の原文を選ぶと、自動更新がオフでもプレビューはその画面に切り替わります。プロジェクト索引を選んだだけでは切り替わりません。目的の原文や索引で **Open Preview** を実行し、タイトルと ID を確かめます。

同じ画面で文言が変わらない場合は上部の **Auto update**（自動更新）を確認します。オフのまま作業する場合は **Refresh preview**（プレビューを更新）を押すか、コマンドパレットから **MarkVSpec: Refresh Preview** を実行します。更新する対象はプレビューに表示中の仕様です。

## プレビューから原文を探す

原文の位置が対応付けられている項目や表の行をダブルクリックするか、フォーカスして Enter を押します。改行の追加などで古い図が指す行と原文がずれたら、プレビューを更新してからもう一度移動します。移動できないときは、項目の ID（例では `E-SubmitButton`）を原文で検索します。配置先を調べるときは `#### Items`、文言や操作を直すときは `## Elements` の中を見ます。

制限モードでもプレビューと診断は使えます。プレビューから参照先のローカルファイルを開ける範囲は、信頼済みのワークスペース内に限られます。

## 一つの書き間違いで診断が二つ出たら

手元の見本で、ボタンの `- action: A-SubmitRequest` を一度だけ `- action: A-SubmitTypo` に変えてみます。

1. 「表示」から「問題」を開き、対象ファイルの MarkVSpec の診断を選びます。`references missing action A-SubmitTypo` は、ボタンが存在しない操作を指しているというエラーです。
2. `Action A-SubmitRequest has no trigger` という警告も出ます。定義済みの送信操作を呼び出すきっかけがなくなったためです。
3. `## Actions` の見出しにある `A-SubmitRequest` を確認し、ボタンの行を `- action: A-SubmitRequest` に戻します。両方の診断が消えたら保存します。

### クイックフィックスを選ぶ前に

診断の付いた行で Ctrl+.（Mac では ⌘.）を押すと、条件に合う場合に修正候補が出ます。上の例で `page.load` を追加するとページ読み込みが送信のきっかけになってしまいます。ボタンからの参照を直してください。

| 候補の表示例 | 変更内容と確認点 |
| --- | --- |
| `Add page.load event for A-Load` | きっかけのない操作に対し、末尾に `## Events` と読み込み時の指定を追加します。既存の Events 節や実行タイミングを確認します。 |
| `Change to ## Layout: desktop` | `## Layout` に画面幅の名前を補います。他の Layout 見出しに指定された名前が一種類のときに候補が出ます。意図した名前か確認します。 |
| `Move E-Title under #### Items` | レイアウト直下の単独の項目や子レイアウトを Items の先頭に移します。Items がなければ作成します。移動後の並び順を確認します。 |

プロジェクト用の `.vspec.project.md` では、この三つの修正候補は出ません。手で直すときは[診断から原因を探す](fix.md)も参照してください。

## 読みやすく整えて渡す

配布前に、原文と参照先の変更を確認します。渡す変更は保存し、下書きは別の場所に保全してから、配布する版だけを開きます。プレビューの自動更新を止めても、出力には編集中の内容が使われます。

対象の原文を選び、コマンドパレットから目的に合うコマンドを実行します。

- **MarkVSpec: Format Structure** は、Elements や Actions などの見出し前後の空行や行末の空白を整えます。変更を確認して保存します。未知の節は原文に残ります。整形しても未知の記法が仕様として解釈されるとは限りません。参照先の誤りがあれば別途直します。[コマンドの対象と制約](../reference/vscode.md)も確認できます。
- **MarkVSpec: Export Static HTML** で保存先を選び、**Export** を押します。保存した HTML をブラウザーで開き、ボタンに最後の文言が出ているか確認します。
- **MarkVSpec: Export PDF** は、未保存の編集を含めるか聞かれたら内容を確認して **Export** を選び、保存先を指定します。Google Chrome、Microsoft Edge、Brave、Chromium のいずれかが必要です。利用できない場合は HTML を出力し、ブラウザーの印刷から PDF に保存します。

## 複数の画面をまとめて渡す

[会員ページの実習](project.md)で作った `account/site.vspec.project.md` を開き、**MarkVSpec: Open Preview** を実行します。画面一覧に Basic Slot Page と Profile Home があることを確認します。

**索引を保存しても、参照先の編集中の文言が PDF に入ることがあります。** 例えば Basic Slot Page だけに未保存の下書きがあると、確認なしでその下書きが入ります。保存した版だけを出力したい場合は、配布用の原文一式を別フォルダーにそろえ、[CLI で出力](project.md)します。

- 一覧や遷移を共有するには、索引を開いたまま **Export Static HTML** を実行します。この HTML に各画面の本文は入りません。
- 概要と各画面の本文を一冊にまとめるには **Export PDF** を選びます。冒頭の一覧に続いて二画面の本文が索引の順で並ぶことを確認します。
- 各画面の本文をブラウザーで読んでもらう場合は、[CLI で索引を HTML にする](project.md)と、二画面分の仕様を一つのファイルで渡せます。

PDF の作成時には、拡張機能の[保存領域に中間 HTML が残ります](../reference/vscode.md#export-files)。仕様書の取り扱いに制限がある場合は、出力前に保存場所を確認してください。

別の画面を作るときは[白紙から一画面を作る](screen.md)、配布前に警告も含めて検査するときは[一画面を検証して HTML・PDF を渡す](share.md)に進みます。
