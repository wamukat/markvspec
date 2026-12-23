# VS Code に拡張を入れて編集する

VS Code 1.100 以降の 1.x で原文と画面を並べ、ボタン名の変更を確かめます。見本では、誤った参照を見つけて直す練習もできます。

## 見本を開いて原文を保存する

手元にファイルがあれば、[拡張をインストールしてプレビューを開く](#拡張をインストールしてプレビューを開く)へ進めます。見本を使うときは、次のいずれかの方法で原文を用意します。

- **見本を初めて使う場合**は、[申込フォームの原文](https://github.com/wamukat/MarkVSpec/blob/main/examples/03-actions/form-submit-flow.vspec.md)で **Raw** を押します。表示されたテキスト全体をコピーし、VS Code の新規ファイルに貼り付けて `form-submit-flow.vspec.md` として保存します。GitHub の閲覧ページをそのまま保存すると、ページの HTML が混ざります。
- **[ブラウザーで保存したファイル](try.md)がある場合**は、そのファイルを使えば編集した文言から続けられます。
- **手元の画面を使う場合**は、ボタンのある `.vspec.md` を選びます。以下の `idle` は自分の画面の初期状態、`E-SubmitButton` は確認したいボタンの ID に読み替えます。

見本は先頭の3行が次のとおりか確かめてください。

```text
---
id: SCR-FORM-SUBMIT-FLOW
type: screen
```

原文を保存できたら、[拡張のインストール](#拡張をインストールしてプレビューを開く)へ進みます。

<details>
<summary>作例の一覧からブラウザーで編集して保存する場合</summary>

作例の一覧から[申込フォーム](../../../examples/showcase/form-submit-flow.html)を開くと、**Dynamic Preview** で設計書を読めます。ここから編集するには **Open editor** を押します。以下の図は英語の見本です。図を押すと拡大できます。

![閲覧画面。Form Submit Flow の右に Open editor、下に原文と設計書の目次がある。](../../assets/manual-editing/showcaseform-submit-flow.png)

**Online Live Editor** では、左の原文で `E-SubmitButton` を探します。右の **Live Preview** で Plan の下にある Submit がこのボタンです。**Download** で全文を保存してから、設計書に戻るときは **Showcase** を押します。

![編集画面。左のボタン定義に label: Submit、右の図に Submit があり、上部に Download がある。](../../assets/manual-editing/editorform-submit-flow.png)

</details>

<div id="原文とプレビューを並べる"></div>

## 拡張をインストールしてプレビューを開く

1. VS Code の「拡張機能」で `@id:wamukat.markvspec` を検索し、発行元が `wamukat` の **MarkVSpec** をインストールします。特定の版を使うときは [GitHub Releases](https://github.com/wamukat/MarkVSpec/releases) の該当版から `markvspec-<版番号>.vsix` を取得し、「拡張機能」の「…」から **Install from VSIX...** を選んでそのファイルを開きます。
2. **原本を閉じ、作業用のコピーを開きます。** 元のフォルダーの外に新しいフォルダーを作り、ファイル名を変えずに複製します。別ファイルを参照する画面なら、参照先を含むフォルダーごと複製します。VS Code でコピーを開き、タブにポインターを置いて作業用のパスを確認します。
3. 画面右下の言語モードが **MarkVSpec** になっていることを確かめます。Markdown と出るときは、ファイル名の末尾に余分な `.md` や `.txt` が付いていないか調べます。
4. コピーの原文にカーソルを置き、Ctrl+Shift+P（Mac では ⌘⇧P）でコマンドパレットを開いて **MarkVSpec: Open Preview** を実行します。プレビューの目次から **State Views**（状態ビュー）を開き、初期状態の図を探します。見本では `idle` です。

コピーの `## Elements` で対象のボタンを探し、`label` だけを変えて保存します。**Auto update** がオンなら、編集中の変更は保存前でもプレビューに反映されます。見本では `### 4:E-SubmitButton Button` の下の `- label: Submit` を `- label: 申し込む` にします。すでに「申し込む」なら「このプランで申し込む」に変えます。

プレビューで同じ ID のボタン（見本では Plan の下）に新しい文言が出たら、VS Code の別ウィンドウで原本を開き、元の文言が残っていることを確かめてから原本を閉じます。原本とコピーは画面 ID が同じなので、続ける前にもう一度 VS Code のタブでパスを確認してください。

![VS Code の左側で E-SubmitButton の label を「申し込む」に変更。右側の idle でも Plan の下が「申し込む」に変わる。](../../assets/manual-editing/edited.png)

**一列で読みたいとき**は、原文のタブを選び、右上の目のボタン（**Preview in Current Editor Group**）を押します。保存前の編集も同じ列に表示されます。右上の鉛筆（**Edit Source**）で元の編集位置に戻れます。原文を見ながら変更を確かめるときは、先ほどの **Open Preview** で左右に並べます。

## 違う画面や古い文言が見えるとき

左右に並べているときに別の画面の原文を選ぶと、自動更新がオフでもプレビューはその画面に切り替わります。プロジェクト索引を選んだだけでは切り替わりません。目的の原文や索引で **Open Preview** を実行し、タイトルと ID を確かめます。

同じ画面で文言が変わらない場合は上部の **Auto update**（自動更新）を確認します。オフのまま作業する場合は **Refresh preview**（プレビューを更新）を押すか、コマンドパレットから **MarkVSpec: Refresh Preview** を実行します。更新する対象はプレビューに表示中の仕様です。

## プレビューから原文を探す

原文の位置が対応付けられている項目や表の行をダブルクリックするか、フォーカスして Enter を押します。改行の追加などで古い図が指す行と原文がずれたら、プレビューを更新してからもう一度移動します。移動できないときは、項目の ID（例では `E-SubmitButton`）を原文で検索します。配置先を調べるときは `#### Items`、文言や操作を直すときは `## Elements` の中を見ます。

見本では、図の下の **Element Summary**（要素概要）で番号 4 の `E-SubmitButton` をダブルクリックします。原文で `### 4:E-SubmitButton Button` が選択され、その下に `label` と `action` があれば、ボタンの定義に戻れています。

![右の表で E-SubmitButton に青い枠が付き、左の定義の見出しが選択されている。](../../assets/manual-editing/jump.png)

制限モードでもプレビューと診断は使えます。プレビューから参照先のローカルファイルを開ける範囲は、信頼済みのワークスペース内に限られます。

## 一つの書き間違いで診断が二つ出たら

この練習には見本のコピーを使います。ボタンの `- action: A-SubmitRequest` を一度だけ `- action: A-SubmitTypo` に変えてみます。

1. 「表示」から「問題」を開き、対象ファイルの MarkVSpec の診断を選びます。`references missing action A-SubmitTypo` は、ボタンが存在しない操作を指しているというエラーです。
2. `Action A-SubmitRequest has no trigger` という警告も出ます。定義済みの送信操作を呼び出すきっかけがなくなったためです。
![ボタンの action 行に下線が付き、問題パネルに参照先がないエラーと操作の起点がない警告が並ぶ。](../../assets/manual-editing/bad.png)

`## Actions` の見出しにある `A-SubmitRequest` を確認し、ボタンの行を `- action: A-SubmitRequest` に戻します。両方の診断が消えたら保存します。

![参照先を A-SubmitRequest に戻すと、問題パネルの診断が消え、図には「申し込む」が残る。](../../assets/manual-editing/fixed.png)

### クイックフィックスを選ぶ前に

診断の付いた行で Ctrl+.（Mac では ⌘.）を押すと、条件に合う場合に修正候補が出ます。上の例で `page.load` を追加するとページ読み込みが送信のきっかけになってしまいます。ボタンからの参照を直してください。

| 候補の表示例 | 変更内容と確認点 |
| --- | --- |
| `Add page.load event for A-Load` | きっかけのない操作に対し、末尾に `## Events` と読み込み時の指定を追加します。既存の Events 節や実行タイミングを確認します。 |
| `Change to ## Layout: desktop` | `## Layout` に画面幅の名前を補います。他の Layout 見出しに指定された名前が一種類のときに候補が出ます。意図した名前か確認します。 |
| `Move E-Title under #### Items` | レイアウト直下の単独の項目や子レイアウトを Items の先頭に移します。Items がなければ作成します。移動後の並び順を確認します。 |

プロジェクト用の `.vspec.project.md` では、この三つの修正候補は出ません。手で直すときは[診断から原因を探す](fix.md)も参照してください。

<div id="読みやすく整えて渡す"></div>

## 原文を整え、一画面を通常形式の HTML・PDF に出力する

配布前に、原文と参照先の変更を確認します。渡す変更は保存し、下書きは別の場所に保全してから、配布する版だけを開きます。プレビューの自動更新を止めても、出力には編集中の内容が使われます。

ここでは既定の通常形式（`classic`）を使います。設定を変えていない場合や、形式を選べない版ではそのまま進みます。`markvspec.exportFormat` を `handoff` に変えた場合は、`classic` に戻すか、[画面設計書形式の手順](share.md#vs-code-で画面設計書を出力する)に進みます。

**PDF を作る前に**　通常形式では拡張機能の[保存領域に中間 HTML が残ります](../reference/vscode.md#export-files)。本文や画像を含むので、保存場所と取り扱いを確認してください。

対象の原文を選び、コマンドパレットから目的に合うコマンドを実行します。

- **MarkVSpec: Format Structure** は、Elements や Actions などの見出し前後の空行や行末の空白を整えます。変更を確認して保存します。未知の節は原文に残ります。整形しても未知の記法が仕様として解釈されるとは限りません。参照先の誤りがあれば別途直します。[コマンドの対象と制約](../reference/vscode.md)も確認できます。
- **MarkVSpec: Export Static HTML** で保存先を選び、**Export** を押します。保存した HTML をブラウザーで開き、ボタンに最後の文言が出ているか確認します。
- **MarkVSpec: Export PDF** は、未保存の編集を含めるか聞かれたら内容を確認して **Export** を選び、保存先を指定します。保存した PDF を開き、対象の画面 ID と変更した文言を原文と照合します。Google Chrome、Microsoft Edge、Brave、Chromium のいずれかが必要です。利用できない場合は HTML を出力し、ブラウザーの印刷から PDF に保存します。

## 複数の画面をまとめて渡す

[会員ページの実習](project.md)で作った `account/site.vspec.project.md` を開き、**MarkVSpec: Open Preview** を実行します。画面一覧に Basic Slot Page と Profile Home があることを確認します。

以下は通常形式での手順です。[画面設計書形式では索引から出力した HTML に各画面の本文も入ります](../reference/vscode.md#project-outputs)。

通常形式では複数画面の PDF でも[中間 HTML が残ります](../reference/vscode.md#export-files)。**索引を保存しても、参照先の編集中の文言が PDF に入ることがあります。** 例えば Basic Slot Page だけに未保存の下書きがあると、確認なしでその下書きが入ります。保存した版だけを出力したい場合は、配布用の原文一式を別フォルダーにそろえ、[CLI で出力](project.md)します。

- 一覧や遷移を共有するには、索引を開いたまま **Export Static HTML** を実行します。この HTML に各画面の本文は入りません。
- 概要と各画面の本文を一冊にまとめるには **Export PDF** を選びます。冒頭の一覧に続いて二画面の本文が索引の順で並ぶことを確認します。
- 各画面の本文をブラウザーで読んでもらう場合は、[CLI で索引を HTML にする](project.md)と、二画面分の仕様を一つのファイルで渡せます。

チームで使う前には、[利用条件と原文の取り扱い](adoption.md)を確認できます。

このまま作成を続けるときは[白紙から一画面を作る](screen.md)、配布前に警告も含めて検査するときは[一画面を検証して HTML・PDF を渡す](share.md)に進みます。
