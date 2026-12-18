# 一画面を検証して HTML・PDF を渡す

申込フォームの仕様を、ブラウザーで読める HTML と、紙面を固定した PDF にします。受け手は MarkVSpec をインストールせずに、申込時のエラー表示まで確認できます。

## CLI を用意する

作成する人は Node.js 22 以上と npm が使える端末を用意します。PDF も作る場合は Google Chrome などを入れてください。次は npm でコマンドをインストールする方法です。

```bash
node --version
npm --version
npm install --global @markvspec/cli
markvspec --version
```

最後にバージョン番号が出れば準備完了です。端末全体にインストールできないときは、作業フォルダーで `npm install --save-dev @markvspec/cli` を実行し、以降の `markvspec` を `npx markvspec` に読み替えます。

## 一画面だけ検査する

- **編集した原文がある場合**　そのファイルを使います。ブラウザーで作業中なら **Download** で保存し、変更した文言が残っているか確かめます。以下の見本を取り直す必要はありません。
- **初めて出力する場合**　[申込フォームの原文](https://github.com/wamukat/MarkVSpec/blob/main/examples/03-actions/form-submit-flow.vspec.md)を GitHub の「Download raw file」で保存します。

どちらの場合もファイル名は `form-submit-flow.vspec.md` のままにし、保存先のフォルダーで端末を開きます。

```bash
markvspec validate form-submit-flow.vspec.md --fail-on-warnings
```

`Validated 1 file(s): 0 error(s), 0 warning(s).` と出たら次に進みます。診断が出たら、ファイル名の後ろの行番号を開いて修正し、同じコマンドを繰り返します。参照先のファイルが示されたら、そちらを開きます。画面間のつながりも調べる場合は[複数画面を集計](project.md)します。

## 配布用のファイルを作る

必要な形式の行だけ実行できます。`r1` は今回の出力先です。

```bash
markvspec export html form-submit-flow.vspec.md --out r1
markvspec export pdf form-submit-flow.vspec.md --out r1
```

端末で出力先と `Exported 1 HTML file(s).` または `Exported 1 PDF file(s).` を確認します。エラーが出たときは、フォルダーにファイルが残っていても配布を保留します。

- `r1/form-submit-flow.html` をブラウザーで開き、`State Views` の `idle` で見出し `Submit request`、Email、Plan を探します。
- `r1/form-submit-flow.pdf` を PDF ビューアーで開き、目次から `State Views` の `idle-duplicate-email` を探します。メール欄を確認します。未編集なら `This email address is already registered.`、[チームで試す](decide.md)ために変更した原文なら `This address is in use. Try another.` が出ます。文字や表の端が切れていないことも確かめます。`Action Details` の `409 duplicate email` からも結果を追えます。
- `form-submit-flow.pdf-source.html` は印刷処理に使った中間ファイルです。配布対象から外します。

編集版を配布するときは、変更した部分を原文と照合してください。ボタンの変更なら `idle` の Plan の下を見ます。今回の出力が目的なら、ここで確認した HTML または PDF だけを渡せます。[出力形式ごとの確認箇所](../reference/output.md)も参照してください。

### PDF を作れないとき

macOS では「アプリケーション」、Windows では標準のインストール先にある Chrome、Edge、Brave、Chromium が候補です。Linux では `google-chrome` や `chromium` などのコマンドを探します。別の場所にある場合は、実行ファイルの絶対パスを指定できます。次は macOS の Bash でこの一回だけ Chrome を指定する例です。

```bash
MARKVSPEC_PDF_BROWSER="/Applications/Google Chrome.app/Contents/MacOS/Google Chrome" markvspec export pdf form-submit-flow.vspec.md --out r1
```

`Invalid MARKVSPEC_PDF_BROWSER` が出たら、指定が実行ファイルまで届いているか確かめます。自動選択に戻すには Bash で `unset MARKVSPEC_PDF_BROWSER` を実行します。日本語が四角で表示されるときは、PDF を作る端末で日本語フォントが使えるかも確認します。

### PDF で図がファイル名に変わったら

説明文に `![申込手順](steps.png)` と書いたときは、原文と同じフォルダーに `steps.png` を置いて出力し直します。配布用の `r1` だけに置いても読み込めません。VS Code では信頼済みのワークスペースでフォルダーを開きます。ファイルだけを開いた場合や制限モードでは、画像の場所が正しくても「申込手順 (steps.png)」と印字されます。

説明文の相対リンクは印字されたパスを読んで参照します。PDF から直接開いてほしい資料には、受け手もアクセスできる HTTPS のリンクを使ってください。最後に A4 横の紙面で、長い表が次のページに続くところを確認します。

## 修正版を渡し、受け取りを確認する

同じファイルをもう一度更新する場合の例です。フォームの見出しを直します。原文の `### 1:E-Title Heading` の下で `- label: Submit request` を `- label: Confirm application` に変更して保存します。操作名はそのまま残します。

```bash
markvspec validate form-submit-flow.vspec.md --fail-on-warnings
markvspec export html form-submit-flow.vspec.md --out r2
markvspec export pdf form-submit-flow.vspec.md --out r2
```

再検査が成功したら、必要な形式だけ出力します。出力したファイルを開き直して `idle` の新しい見出しを確認します。作例を実際の仕様に置き換えた場合は、サンプル値、注記、ファイルパスに共有範囲外の情報が含まれないかも確認してください。

共有先に `r2` フォルダーを作り、今回確認したファイルだけを置きます。共有リンクを自分でも開き、受け手に対象と確認事項を伝えます。

> 申込フォームの r2 を確認してください。開いたファイルの形式、冒頭の画面 ID、初期状態のフォーム見出し、メール重複時にメッセージが出る欄を教えてください。

`PDF、SCR-FORM-SUBMIT-FLOW、Confirm application、Email 欄` と返ってくれば、相手が修正版を開いて該当箇所を読めたと分かります。旧見出しのままなら、`Action Details` の操作名と見間違えていないか、リンクが `r2` を指しているかを順に確認します。

受け手には[仕様書から操作の結果を読み取る](read.md)も案内できます。配布先に合わせて文書の見出しを変えるには[ラベルの設定](labels.md)を使います。
