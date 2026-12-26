# 一画面の HTML・PDF を作って渡す

申込フォームの仕様を、ブラウザーで読める HTML と、紙面を固定した PDF にします。受け手は MarkVSpec をインストールせずに、申込時のエラー表示まで確認できます。

<div id="確認したい内容で出力形式を選ぶ"></div>

## 確認したい内容に合わせて通常形式か画面設計書形式を選ぶ

- **画面の文言や配置を確認する**場合は[通常形式（classic）](#通常形式で配布用のファイルを作る)を使います。これが既定です。
- **図からエラーの原因をたどる**場合は[画面設計書（handoff）](#画面設計書形式で配布用のファイルを作る)を選びます。すでに受け取った方は[図から失敗時の処理を読む](#受け取った画面設計書の図から失敗時の処理を読む)に進んでください。

VS Code だけで出力する場合は、[通常形式の手順](editor.md#読みやすく整えて渡す)または[画面設計書の手順](#画面設計書形式で配布用のファイルを作る)に進みます。PDF には Chrome などの対応ブラウザーが必要です。

<div id="cli-で原文を検査する両形式共通"></div>

## 出力前に CLI で原文を検査する（任意）

保存した原文を警告も含めて検査してから渡す場合は、以下の手順を使います。導入済みなら[一画面の検査](#一画面だけ検査する)から始めます。

### CLI を用意する

作成する人は Node.js 22 以上と npm が使える端末を用意します。PDF も作る場合は Google Chrome などを入れてください。次は npm でコマンドをインストールする方法です。

```bash
node --version
npm --version
npm install --global @markvspec/cli
markvspec --version
```

最後にバージョン番号が出れば準備完了です。端末全体にインストールできないときは、出力コマンドを実行するフォルダーで `npm install --save-dev @markvspec/cli` を実行します。複数のフォルダーを含む画面を共通の親から出力する場合は、その親に入れます。導入したフォルダーで `npx markvspec --version` を実行し、版を確認します。以降の `markvspec` は `npx markvspec` に読み替えます。

他の人の出力を再現する場合は、共有された版番号を使います。例えば 0.9.0 なら、空の作業フォルダーで `npm install --save-dev @markvspec/cli@0.9.0` を実行し、`npx markvspec --version` を照合します。その作業フォルダーから出力し、以降のコマンドにも `npx` を付けます。

### 一画面だけ検査する

編集を始めている場合は、見本を取り直さずに作業中の原文を保存します。

- **[見本の編集画面](try.md)**　ページを離れる前に **Download** で保存します。
- **[原文の入力欄](screen.md#原文を確認する)**　この欄には **Download** がありません。ページを閉じる前に欄の全文をコピーし、テキストエディターで新しいファイルに貼り付け、`apply.vspec.md` や `contact.vspec.md` として保存します。
- **手元で編集中のファイル**　上書き保存した最新版を使います。
- **まだ原文を持っていない場合**　[申込フォームの原文](https://github.com/wamukat/MarkVSpec/blob/main/examples/03-actions/form-submit-flow.vspec.md)を GitHub の「Download raw file」で保存します。

どの方法でも、保存したファイルをテキストエディターで開き直し、冒頭の画面 ID と変更した行を照合してください。

**作業フォルダーに CLI を入れた場合**は、そのフォルダーか配下のフォルダーに原文を置きます。見本用の空のフォルダーもその中に作ってください。

同じ見本を何度か保存すると、ブラウザーがファイル名に `(1)` などを付けることがあります。見本の申込フォームを使う場合は、新しい空のフォルダーに今回のファイルだけを `form-submit-flow.vspec.md` として置きます。元のファイルは上書きしません。

原文が一つなら、保存したフォルダーで端末を開きます。別フォルダーのファイルを参照する画面設計書では、[共通の親フォルダーから検査と出力](#別フォルダーを参照する画面を-cli-で出力する)を行います。`npx` を使う場合は、ここで `npx markvspec --version` が先ほどと同じ版を示すことを確認します。インストールを求められたら中止し、端末を開いた場所を確認してください。

ファイル名に空白や括弧がある場合は `"申込 (1).vspec.md"` のように二重引用符で囲んでください。以下は申込フォームの例です。自分の原文は改名せず、各コマンドの `form-submit-flow.vspec.md` を手元のファイル名に置き換えてください。[問い合わせ画面](screen.md)なら `markvspec validate contact.vspec.md --fail-on-warnings` です。

```bash
markvspec validate form-submit-flow.vspec.md --fail-on-warnings
```

`Validated 1 file(s): 0 error(s), 0 warning(s).` と出たら次に進みます。診断が出たら、ファイル名の後ろの行番号を開いて修正し、同じコマンドを繰り返します。参照先のファイルが示されたら、そちらを開きます。画面間のつながりも調べる場合は[複数画面を集計](project.md)します。

検査を終えたら、[通常形式](#通常形式で配布用のファイルを作る)か[画面設計書形式](#画面設計書形式で配布用のファイルを作る)のどちらかに進みます。

<div id="配布用のファイルを作る"></div>

## 通常形式で配布用のファイルを作る

[VS Code から出力](editor.md#読みやすく整えて渡す)するか、CLI で以下のコマンドを実行します。出力前の[原文の検査](#一画面だけ検査する)は任意です。

### CLI で HTML または PDF を出力する

未導入なら、先に[CLI を用意](#cli-を用意する)します。[原文の保存手順](#一画面だけ検査する)に沿って保存し、そのフォルダーで端末を開きます。原文の検査は任意です。

必要な形式の行だけ実行できます。`r1` は今回の出力先です。

手元の原文を使う場合は `form-submit-flow.vspec.md` をそのファイル名に、プロジェクト内に CLI を入れた場合は `markvspec` を `npx markvspec` に置き換えます。

```bash
markvspec export html form-submit-flow.vspec.md --out r1
markvspec export pdf form-submit-flow.vspec.md --out r1
```

端末で出力先と `Exported 1 HTML file(s).` または `Exported 1 PDF file(s).` を確認します。エラーが出たときは、フォルダーにファイルが残っていても配布を保留します。

初版から、注記、見本の値、画像、ファイルパスに相手へ渡せない情報がないかを調べてください。

<div id="申込フォームの確認箇所"></div>

### 申込フォームの図とエラー表示を確認する

- `r1/form-submit-flow.html` をブラウザーで開き、`State Views` の `idle` で見出し `Submit request`、Email、Plan を探します。
- `r1/form-submit-flow.pdf` を PDF ビューアーで開き、目次から `State Views` の `idle-duplicate-email` を探します。メール欄を確認します。未編集なら `This email address is already registered.`、[チームで試す](decide.md)ために変更した原文なら `This address is in use. Try another.` が出ます。文字や表の端が切れていないことも確かめます。`Action Details` の `409 duplicate email` からも結果を追えます。

<div id="自作の画面の確認箇所"></div>

### 自作の画面の ID と状態を確認する

例えば `contact.vspec.md` から作った `r1/contact.html` や `r1/contact.pdf` では、画面 ID が `SCR-CONTACT` であることを確認します。`idle` では連絡先と送信ボタン、`submitting` では両方の無効化を見ます。空欄時の案内は PDF の `empty-contact` で確認します。HTML で図に案内が見えないときは `A-Send` の P1 の `invalid` で表示先 `E-Contact.error` を、検証 `V-Contact` で文言を照合します。

### 配布するファイルを選ぶ

受け手がブラウザーで読む場合は HTML を、印刷したり同じページ番号で指摘を伝え合ったりする場合は PDF を渡します。

PDF を出力すると、同じフォルダーに `form-submit-flow.pdf-source.html` などの中間ファイルが残ります。仕様の本文や画像を含み、印刷に失敗した場合にも残ることがあります。出力先をそのまま共有せず、確認した HTML や PDF だけを配布先にコピーします。

編集版を配布するときは、変更した部分を原文と照合してください。ボタンの変更なら `idle` の Plan の下を見ます。

説明文に `![申込手順](steps.png)` や `[補足](docs/rules.pdf)` がある場合、CLI の HTML では画面の説明にこの記法が文字で残ります。画像や資料も必要なら別途同梱し、開くファイル名を伝えます。VS Code の **Export Static HTML** で画像やリンクになる場合は、配布する HTML の隣に `steps.png`、その下の `docs` に `rules.pdf` を置きます。配布用フォルダーだけを別の場所にコピーし、画像と資料を開けるか確かめます。[出力形式ごとの確認箇所](../reference/output.md)も参照してください。

<div id="pdf-を作れないとき"></div>

### PDF の生成に失敗したらブラウザーを確認する

macOS では「アプリケーション」、Windows では標準のインストール先にある Chrome、Edge、Brave、Chromium が候補です。Linux では `google-chrome` や `chromium` などのコマンドを探します。別の場所にある場合は、実行ファイルの絶対パスを指定できます。次は macOS の Bash でこの一回だけ Chrome を指定する例です。

```bash
MARKVSPEC_PDF_BROWSER="/Applications/Google Chrome.app/Contents/MacOS/Google Chrome" markvspec export pdf form-submit-flow.vspec.md --out r1
```

`Invalid MARKVSPEC_PDF_BROWSER` が出たら、指定が実行ファイルまで届いているか確かめます。自動選択に戻すには Bash で `unset MARKVSPEC_PDF_BROWSER` を実行します。日本語が四角で表示されるときは、PDF を作る端末で日本語フォントが使えるかも確認します。

<div id="pdf-で図がファイル名に変わったら"></div>

<div id="pdf-に図が出ないときは画像の場所と権限を確認する"></div>

<div id="pdf-に説明文の画像が出ないときは場所と権限を確認する"></div>

### PDF に説明文の画像が出ないときは画像の場所とワークスペースの信頼設定を確認する

説明文に `![申込手順](steps.png)` と書いたときは、原文と同じフォルダーに `steps.png` を置いて出力し直します。配布用の `r1` だけに置いても読み込めません。VS Code では信頼済みのワークスペースでフォルダーを開きます。ファイルだけを開いた場合や制限モードでは、画像の場所が正しくても「申込手順 (steps.png)」と印字されます。

説明文の相対リンクは印字されたパスを読んで参照します。PDF から直接開いてほしい資料には、受け手もアクセスできる HTTPS のリンクを使ってください。最後に A4 横の紙面で、長い表が次のページに続くところを確認します。

<div id="画面設計書を作る"></div>

## 画面設計書形式で配布用のファイルを作る

申込フォームのメール欄にエラーが出たときに、入力漏れと登録済みのどちらが原因かを調べられる資料にします。ここまで編集した人は保存済みのコピーを使います。まだ手元にない場合だけ[申込フォームの原文](https://github.com/wamukat/MarkVSpec/blob/main/examples/03-actions/form-submit-flow.vspec.md)を `form-submit-flow.vspec.md` として保存します。PDF には Chrome などの対応ブラウザーを用意します。別ファイルを参照する場合は、両方を含むフォルダーを VS Code または端末で開きます。

プロジェクトに CLI を入れた場合は、導入したフォルダーかその配下で端末を開き、`npx markvspec --version` で導入時と同じ版が出ることを確認します。以降は使い方の確認も出力も `markvspec` を `npx markvspec` に読み替えます。

CLI の使い方（引数なしのコマンド）に `--format classic|handoff` があるか、拡張機能の設定に `handoff` があるか、使う方で確認してください。選べない版では上の既定形式の手順を使ってください。

### VS Code で画面設計書を出力する

設定で `markvspec.exportFormat` を検索し、`handoff` を選びます。原文を開いてコマンドパレットから **MarkVSpec: Export Static HTML** または **MarkVSpec: Export PDF** を実行します。未保存の変更を含めるか聞かれたら、一覧を確認します。保存済みの版を渡す場合は取り消して内容をそろえます。保存先は原文の隣が候補です。新しい場所を選び、次から通常の形式に戻すには設定を `classic` に戻します。

### CLI で画面設計書を出力する

[CLI](#cli-を用意する) では保存済みの原文を使います。申込フォームのあるフォルダーで、次のうち必要な行だけ実行します。プロジェクトに CLI を入れた場合は、そこで `npx markvspec --version` で導入時と同じ版を確認し、`npx markvspec` で出力します。`--format` を省くか `--format classic` にすると既定の形式に戻ります。辞書を指定する `--messages` は `classic` 専用です。

```bash
markvspec export html form-submit-flow.vspec.md --format handoff --out review-1
markvspec export pdf form-submit-flow.vspec.md --format handoff --out review-1
```

### 別フォルダーを参照する画面を CLI で出力する

画面設計書形式では、CLI を実行したフォルダーの外にあるファイルを参照できません。[アカウント画面の作例一式](https://github.com/wamukat/MarkVSpec/tree/main/examples/07-project-documents)では、`screens` の中で `account-dashboard.vspec.md` の検査に通っても、出力時に `Reference must be relative and within the supplied source set.` と出ます。原文の `../templates` と `../partials` がこの範囲を外れるためです。

三つのフォルダーを含む `07-project-documents` で端末を開きます。原文の参照はそのままにし、ここから画面までの相対パスを指定します。プロジェクトに CLI を入れた場合は、ここで `npx markvspec --version` で導入時と同じ版を確認し、検査と出力の両方に `npx markvspec` を使います。

```bash
markvspec validate screens/account-dashboard.vspec.md --fail-on-warnings
```

エラーも警告もなければ、同じ場所で新しい出力先を指定します。

```bash
markvspec export pdf screens/account-dashboard.vspec.md --format handoff --out review-2
```

成功したら `07-project-documents` 直下の `review-2/account-dashboard.handoff.pdf` を開き、`SCR-ACCOUNT-DASHBOARD`、`idle` の「Acme Workspace」、末尾の **5 Diagnostics** を確認します。失敗したら以前の PDF は渡さず、原因を直して別の出力先でやり直します。

### 配布前に版と診断を確認する

1. CLI では入力と出力のパスを、VS Code では完了通知を確認します。エラーで出力に失敗しても前回のファイルが残ることがあります。診断に示された原文と行を直し、新しい出力先でやり直します。
2. 申込フォームなら今回の `form-submit-flow.handoff.html` または `form-submit-flow.handoff.pdf` を開き、画面 ID `SCR-FORM-SUBMIT-FLOW` と変更した文言を照合します。警告があっても出力できるため、末尾の **5 Diagnostics**（診断）も確認します。警告で出力を止めるには上のコマンドに `--fail-on-warnings` を加えます。
3. 見本は確認した HTML または PDF だけで読めます。この形式の PDF に中間 HTML は残りません。自分の仕様では、原文のファイル名や見本の値を共有してよいか確認し、別途必要な参考資料だけを添えます。

## VS Code と CLI の PDF を見比べる

VS Code は未保存の変更も使えます。CLI と比べる前に、画面と参照先のファイルをすべて保存します。通常形式で辞書を使う場合は辞書も保存してください。

出力形式、言語、読み込めるファイルの範囲、ブラウザーの版とフォントをそろえ、別々のフォルダーに出力します。[リンクのパス、画像、改ページ](../reference/output.md#print)を見比べます。図が欠けていたら、[遷移表](../reference/output.md#transitions)で起点と行き先を確認できます。

## 修正版を渡し、受け取りを確認する

文言を直したときは、同じ形式で出力し直します。画面設計書形式なら[配布前の確認](#配布前に版と診断を確認する)を新しい保存先で繰り返し、受け手に画面 ID と図で変わった文言を尋ねます。

### 通常形式で変更した文言を確かめる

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

### 通常形式の修正版を受け手と照合する

共有先に `r2` フォルダーを作り、今回確認したファイルだけを置きます。共有リンクを自分でも開き、受け手に対象と確認事項を伝えます。

> 申込フォームの r2 を確認してください。開いたファイルの形式、冒頭の画面 ID、初期状態のフォーム見出し、メール重複時にメッセージが出る欄を教えてください。

`PDF、SCR-FORM-SUBMIT-FLOW、Confirm application、Email 欄` と返ってくれば、相手が修正版を開いて該当箇所を読めたと分かります。旧見出しのままなら、`Action Details` の操作名と見間違えていないか、リンクが `r2` を指しているかを順に確認します。

相手も出力し直す場合は、保存した原文と参照先、画像、ラベル辞書を相対位置を保って渡します。CLI の版番号、実行したフォルダーとコマンドも伝えます。受け手は新しい出力先で検査と出力を繰り返し、同じ画面 ID と変更文言を照合します。

受け手には[仕様書から操作の結果を読み取る](read.md)も案内できます。配布先に合わせて文書の見出しを変えるには[ラベルの設定](labels.md)を使います。

<div id="図から失敗時の処理を読む"></div>

## 受け取った画面設計書の図から失敗時の処理を読む

申込フォームの画面設計書で、メール欄のエラーがいつ出るかを調べます。HTML ではリンク、PDF では参照先のページ番号を使います。

1. **2 Views and controls**（状態と操作）で `idle` の表示例 `idle-duplicate-email` を開きます。図の上の **Origin** で応答待ちの `submitting` から来たことを確認し、**Branch** から処理の分岐へ進みます。
2. **3 Actions and cases**（処理と分岐）の `A-HandleSubmitResponse` の P1 で `409 duplicate email` を探します。`idle` に戻り、`E-EmailInput.error` に表示します。**4 Definitions**（詳細仕様）の `R-EmailMustBeUnique` と図の文言を照合します。未編集なら「This email address is already registered.」です。
3. 未入力の図 `idle-validation-error` は同じメール欄に表示しますが、`A-SubmitRequest` の P1 の `invalid` で入力検証 `V-SubmitRequest` のメッセージを出し、送信前に止まります。

図は表示例です。未評価の条件が実際に成立するかや、成功後の遷移先 `SCR-THANK-YOU` で何が表示されるかは、この一画面からは分かりません。条件の判定に使う値や遷移先の仕様を作成者に確認してください。
