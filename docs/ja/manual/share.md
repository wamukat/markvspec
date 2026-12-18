# 一画面の HTML・PDF を作って渡す

申込フォームの仕様を、ブラウザーで読める HTML と、紙面を固定した PDF にします。受け手は MarkVSpec をインストールせずに、申込時のエラー表示まで確認できます。

**VS Code で開いている一画面を渡す**場合は、[拡張機能から HTML・PDF を出力](editor.md#読みやすく整えて渡す)できます。CLI の導入は不要です。PDF には Chrome などの対応ブラウザーが必要です。

**保存した原文を警告も含めて検査してから渡す**場合は、以下の CLI の手順を使います。導入済みなら[一画面の検査](#一画面だけ検査する)から始めます。

## CLI を用意する

作成する人は Node.js 22 以上と npm が使える端末を用意します。PDF も作る場合は Google Chrome などを入れてください。次は npm でコマンドをインストールする方法です。

```bash
node --version
npm --version
npm install --global @markvspec/cli
markvspec --version
```

最後にバージョン番号が出れば準備完了です。端末全体にインストールできないときは、原文を置くプロジェクトのフォルダーで `npm install --save-dev @markvspec/cli` を実行し、`npx markvspec --version` で確認します。以降の `markvspec` は `npx markvspec` に読み替えます。

他の人の出力を再現する場合は、共有された版番号を使います。例えば 0.9.0 なら、空の作業フォルダーで `npm install --save-dev @markvspec/cli@0.9.0` を実行し、`npx markvspec --version` を照合します。以降のコマンドにも `npx` を付けます。

## 一画面だけ検査する

編集を始めている場合は、見本を取り直さずに作業中の原文を保存します。

- **[見本の編集画面](try.md)**　ページを離れる前に **Download** で保存します。
- **[原文の入力欄](screen.md#原文を確認する)**　この欄には **Download** がありません。ページを閉じる前に欄の全文をコピーし、テキストエディターで新しいファイルに貼り付け、`apply.vspec.md` や `contact.vspec.md` として保存します。
- **手元で編集中のファイル**　上書き保存した最新版を使います。
- **まだ原文を持っていない場合**　[申込フォームの原文](https://github.com/wamukat/MarkVSpec/blob/main/examples/03-actions/form-submit-flow.vspec.md)を GitHub の「Download raw file」で保存します。

どの方法でも、保存したファイルをテキストエディターで開き直し、冒頭の画面 ID と変更した行を照合してください。

**作業フォルダーに CLI を入れた場合**は、そのフォルダーか配下のフォルダーに原文を置きます。見本用の空のフォルダーもその中に作ってください。

同じ見本を何度か保存すると、ブラウザーがファイル名に `(1)` などを付けることがあります。見本の申込フォームを使う場合は、新しい空のフォルダーに今回のファイルだけを `form-submit-flow.vspec.md` として置きます。元のファイルは上書きしません。

保存した原文のあるフォルダーで端末を開きます。`npx` を使う場合は、ここで `npx markvspec --version` が先ほどと同じ版を示すことを確認します。インストールを求められたら中止し、端末を開いた場所を確認してください。

ファイル名に空白や括弧がある場合は `"申込 (1).vspec.md"` のように二重引用符で囲んでください。以下は申込フォームの例です。自分の原文は改名せず、各コマンドの `form-submit-flow.vspec.md` を手元のファイル名に置き換えてください。[問い合わせ画面](screen.md)なら `markvspec validate contact.vspec.md --fail-on-warnings` です。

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

初版から、注記、見本の値、画像、ファイルパスに相手へ渡せない情報がないかを調べてください。

### 申込フォームの確認箇所

- `r1/form-submit-flow.html` をブラウザーで開き、`State Views` の `idle` で見出し `Submit request`、Email、Plan を探します。
- `r1/form-submit-flow.pdf` を PDF ビューアーで開き、目次から `State Views` の `idle-duplicate-email` を探します。メール欄を確認します。未編集なら `This email address is already registered.`、[チームで試す](decide.md)ために変更した原文なら `This address is in use. Try another.` が出ます。文字や表の端が切れていないことも確かめます。`Action Details` の `409 duplicate email` からも結果を追えます。

### 自作の画面の確認箇所

例えば `contact.vspec.md` から作った `r1/contact.html` や `r1/contact.pdf` では、画面 ID が `SCR-CONTACT` であることを確認します。`idle` では連絡先と送信ボタン、`submitting` では両方の無効化を見ます。空欄時の案内は PDF の `empty-contact` で確認します。HTML で図に案内が見えないときは `A-Send` の P1 の `invalid` で表示先 `E-Contact.error` を、検証 `V-Contact` で文言を照合します。

### 配布するファイルを選ぶ

PDF を出力すると、同じフォルダーに `form-submit-flow.pdf-source.html` などの中間ファイルが残ります。仕様の本文や画像を含み、印刷に失敗した場合にも残ることがあります。出力先をそのまま共有せず、確認した HTML や PDF だけを配布先にコピーします。

編集版を配布するときは、変更した部分を原文と照合してください。ボタンの変更なら `idle` の Plan の下を見ます。

説明文に `![申込手順](steps.png)` や `[補足](docs/rules.pdf)` がある場合、CLI の HTML では画面の説明にこの記法が文字で残ります。画像や資料も必要なら別途同梱し、開くファイル名を伝えます。VS Code の **Export Static HTML** で画像やリンクになる場合は、配布する HTML の隣に `steps.png`、その下の `docs` に `rules.pdf` を置きます。配布用フォルダーだけを別の場所にコピーし、画像と資料を開けるか確かめます。[出力形式ごとの確認箇所](../reference/output.md)も参照してください。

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

問い合わせ画面なら、`V-Contact` の案内を変更し、出力先を `r2` に替えて検査と出力を繰り返します。受け手には画面 ID と空欄時の文言を尋ね、変更後の原文と比べてください。

以下は申込フォームの見出しを直す例です。原文の `### 1:E-Title Heading` の下で `- label: Submit request` を `- label: Confirm application` に変更して保存します。操作名はそのまま残します。検査でエラーや警告が出たら、出力に進む前に修正して再検査します。

```bash
markvspec validate form-submit-flow.vspec.md --fail-on-warnings
```

検査が成功したら、必要な形式だけ出力します。

```bash
markvspec export html form-submit-flow.vspec.md --out r2
markvspec export pdf form-submit-flow.vspec.md --out r2
```

出力したファイルを開き直して `idle` の新しい見出しを確認します。作例を実際の仕様に置き換えた場合は、サンプル値、注記、ファイルパスに共有範囲外の情報が含まれないかも確認してください。

共有先に `r2` フォルダーを作り、今回確認したファイルだけを置きます。共有リンクを自分でも開き、受け手に対象と確認事項を伝えます。

> 申込フォームの r2 を確認してください。開いたファイルの形式、冒頭の画面 ID、初期状態のフォーム見出し、メール重複時にメッセージが出る欄を教えてください。

`PDF、SCR-FORM-SUBMIT-FLOW、Confirm application、Email 欄` と返ってくれば、相手が修正版を開いて該当箇所を読めたと分かります。旧見出しのままなら、`Action Details` の操作名と見間違えていないか、リンクが `r2` を指しているかを順に確認します。

相手も出力し直す場合は、保存した原文と参照先、画像、ラベル辞書を相対位置を保って渡します。CLI の版番号、実行したフォルダーとコマンドも伝えます。受け手は新しい出力先で検査と出力を繰り返し、同じ画面 ID と変更文言を照合します。

受け手には[仕様書から操作の結果を読み取る](read.md)も案内できます。配布先に合わせて文書の見出しを変えるには[ラベルの設定](labels.md)を使います。
