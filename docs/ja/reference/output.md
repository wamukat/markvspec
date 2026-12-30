# HTML・PDF の読み方と出力仕様

<!-- markvspec-coverage:reference.page.output -->

受け取った HTML や PDF の見出しから、図と処理を照合する場所を選びます。

- **状態ビュー**（State Views）があれば、既定の[通常形式（classic）](#classic)です。図の番号を同じ状態の仕様表で探します。[申込フォームでの読み方](../manual/read.md)も参照してください。
- 冒頭に **MarkVSpec · 画面設計書**（Screen specification）、画面ごとに **2　状態と操作**（Views and controls）があれば、[画面設計書形式（handoff）](#handoff)です。表示例から処理の分岐に進めます。

一覧しか見つからない場合は、[複数画面の収録範囲](#project-contents)を確認します。

<div id="contents"></div>

## 設計書の構成

<div id="classic"></div>

### 通常形式で図と仕様表を照合する

[Login の作例](../../../examples/showcase/login-basic.html)を使って、送信後の状態を[遷移表](#transitions)で、入力漏れの案内を[状態別ビュー](#views)で確認します。

- **プレビューと PDF** では、`mobile` の `idle-validation-error` を開くと、メールアドレス欄の上に案内が出ます。
- **CLI 0.9.0 の静的 HTML** で「Message area」の枠しか見えない場合は、[表示先と文言を別々に確認](#views)します。表示先は **Action Details** の `A-SubmitLogin` → `P1` → `invalid`、文言は **Display Content Spec** の `E-ValidationMessage` にあります。

開始条件は **Action Details** の `A-SubmitLogin` で確認します。**Start state**（開始状態）が `idle`、**Trigger** が `E-SignInButton` の `click` なので、待機中に Sign in を押すと検証が始まります。

通常形式の一画面は次の順に読めます。

1. 画面のタイトルと基本情報、履歴、目次を確認します。履歴表には `## History` の各版が並びます。履歴項目がなければ表はありません。[基本情報と一覧の日付](history.md)にはそれぞれの選択規則があります。
2. 状態の定義、[遷移図と表](#transitions)が続きます。データ定義や表示用のサンプルがある場合は、[状態別ビュー](#views)の前で確認できます。
3. 状態別ビューの後にアクション詳細、[フォームグループ](#inputs)、[検証・業務規則・エラーコード](#rules)が続きます。表は該当する宣言があるときに掲載します。例えば検証の宣言も説明もないとき、CLI の静的 HTML は検証節を省略し、PDF は検証節に「なし。」と表示します。独自のメモもファイルに応じて掲載します。

<div id="handoff"></div>

### 画面設計書形式で図から処理と定義をたどる

Login（`SCR-LOGIN`）で、入力が足りないときにどこに何が出るかを確認します。HTML ではリンク、PDF では参照先のページ番号を使います。

1. **1 概要**（Overview）で初期状態 `idle` と、**結果早見表**（Outcome index）の `A-SubmitLogin` → `P1` → `invalid` を探します。起点は操作の先頭行、通信の種類と検証は工程の先頭行にあります。後続の行で空欄でも、同じ操作や工程の先頭行を確認します。**1A 状態遷移図**は画面内の遷移を示します。状態が変わらず表示だけを変える分岐は早見表で確認します。
2. **2 状態と操作**の `mobile` で、標準図（Standard view）と表示例（Example）`idle-validation-error` を比べます。表示例の上に `L-MessageArea ← E-ValidationMessage` と「Enter both email and password.」が出ます。表示例の表にない共通の項目は、同じ状態の標準図の下で確認します。
3. 表示例の **処理分岐**（Branch）から **3 処理と分岐**（Actions and cases）へ進みます。`A-SubmitLogin` は `idle` から始まり、ボタン `7 E-SignInButton` とフォーム `F-LoginForm` の送信が起点です。`P1` の `invalid` では案内を表示して止まり、`P2` の送信には進みません。
4. **4 詳細仕様**（Definitions）で、表示する要素 `4 E-ValidationMessage` の文言と、検証 `V-LoginForm` の対象を照合します。`L` に続く行番号は、見出しにあるファイルの位置です。[検証や業務規則](#rules)もこの章で ID を探します。
5. **5 診断**（Diagnostics）で、参照や指定に問題がないか[診断の内容](#diagnostics)を確認します。

送信後のエラーは、[申込フォームで応答から表示先をたどる例](../manual/share.md#受け取った画面設計書の図から失敗時の処理を読む)で確認できます。

<div id="project-contents"></div>

### 複数画面の収録範囲

[プロジェクト](../manual/project.md)の通常形式の PDF は概要、メモ、一覧、画面間遷移の後、宣言順に各画面を新しいページから掲載し、末尾に診断をまとめます。同じ形式の CLI の HTML も読み込んだ各画面を収録します。VS Code の通常形式のプロジェクト用 Static HTML は概要、メモ、一覧、遷移図と遷移表までです。各画面の図が必要なら、作成者に合冊の PDF か各画面の HTML を依頼します。

画面設計書形式のプロジェクトでは、HTML・PDF とも **文書一覧**（Project contents）から登録画面を開けます。例えば Account Portal では、登録画面は Account Dashboard と Account Settings の2件です。登録テンプレートの Account Shell と、参照のみの Account Summary Partial は画面数に含みません。画面間遷移図の `T1` を遷移表で探すと、Account Dashboard の `idle` から `A-OpenSettings` の `P1` で Account Settings に移ることが分かります。

<div id="composition"></div>

### 共通枠を使った画面の履歴

画面と Template を[合成した図](layout.md#composition)には、共通枠のメニューと画面固有の入力欄が一緒に並びます。基本情報と履歴は画面自身のものです。メニューを変更した日を調べるときは、共通枠を定義した Template の履歴を確認します。

## 原文の問題と画面の振る舞いを確認する

<div id="diagnostics"></div>

### 診断表の読み方

通常形式の CLI の HTML では診断があるときだけ末尾に表が出ます。通常形式の PDF は診断がなくても診断欄があります（英語では **Diagnostics** に「None.」）。画面設計書形式では冒頭の診断件数から **5 診断** に進みます。0件でも、必要な処理や表示例が揃っているかは別に確認します。

画面設計書形式では **種類・原文・内容**、通常形式では **重大度（重要度）・位置（行）・メッセージ** を読みます。行番号だけなら入力ファイルの行です。`partials/banner.vspec.md:12` なら、入力ファイルと同じフォルダーを起点にした参照先の12行目を指します。行番号がない場合はパスや本文で対象を特定します。

| 重大度 | 読むときに確認すること |
| --- | --- |
| `error` | 参照先の欠落などで図や表が不完全な可能性があります。影響する箇所を作成者に確認します。 |
| `warning` | メッセージが指す指定と、図や表に反映された結果を見比べます。 |
| `info` | 拡張属性などの補足です。記述が残っていても表示に反映されるとは限りません。 |

例えば、位置が `partials/banner.vspec.md:12` で未定義の要素を指す場合、報告にはファイル名、行番号、要素 ID を含めます。画面本体の12行目だけを探すと、該当する指定を見つけられません。

作成者に再出力を依頼するときは、[検証時の警告の扱い](cli.md#検証)と[配布を止める終了値](cli.md#html-出力)を案内できます。

<div id="transitions"></div>

### 状態遷移図と遷移表

通常形式の **State Views**（状態ビュー）で `mobile` の `idle` と `authenticating` の図を見比べます。`authenticating` ではフォームが無効になり、「Signing in...」と表示されます。変化のきっかけは次の順に追います。

- 遷移図で `idle` から `authenticating` へ向かう矢印を探します。
- プレビューと PDF のマトリクスでは行が起点、列が行き先です。交点の `A1` と `sent` がアクションとケースです。
- PDF と CLI の静的 HTML の遷移明細では、同じ起点・行き先・ケース・アクションを1行で照合できます。図を描画できないときもこの表を使えます。

[アクションの例](../manual/response.md)で送信と応答の違いを確認できます。`sent` は送信を表し、認証成功時の別画面への移動は応答側のアクション詳細で確認します。

**VS Code プレビュー**　状態遷移図の文字が小さいときは、[図の上の ＋ で拡大](vscode.md#プレビューの対象と更新)します。英語の Login では、行 `idle` と列 `authenticating` の交点に `A1` と `sent` が並びます。

![状態遷移表の右上にある A1 Submit login と sent](../../assets/walkthrough/login-matrix.png)

**CLI の静的 HTML と PDF**　このページの画像を選ぶと拡大できます。HTML の行を左から読み、遷移元 `idle`、遷移先 `authenticating`、ケース `sent`、操作 `A1` を確認します。

![HTML の遷移詳細で idle、authenticating、sent、A1 を確認](../../assets/walkthrough/login-html-case.png)

PDF でも `idle` から `authenticating` に進む行のケースが `sent`、操作が `A1` なら同じ遷移です。

![PDF の State Transitions · Case にも同じ遷移がある](../../assets/walkthrough/login-pdf-case.png)

<div id="views"></div>

### 状態別ビューとシナリオ

通常形式の **State Views** で **mobile → idle → idle-validation-error** を開きます。入力漏れの表示先は `L-MessageArea`、表示する要素は `E-ValidationMessage` です。

**プレビューと通常形式の PDF**　どちらもメールアドレス欄の上に「Enter both email and password.」と表示されます。

![プレビューでの入力漏れメッセージ](../../assets/walkthrough/login-preview-error.png) ![PDF での入力漏れメッセージ](../../assets/walkthrough/login-pdf-error.png)

**静的 HTML**　同じシナリオでメールアドレス欄の上の文言を確認します。CLI 0.9.0 で「Message area」の枠しか見えない場合も、次の2つの表で照合できます。表示先は **Action Details → A-SubmitLogin → P1 → invalid** の **Location**（表示箇所）と **element**（要素）で、文言は **Display Content Spec** の `E-ValidationMessage` で照合できます。

![invalid の表示先 L-MessageArea と要素 E-ValidationMessage](../../assets/walkthrough/login-html-action.png)

通常形式の HTML と PDF を見比べるときは、ビューポート、状態、シナリオ、サンプル値をそろえます。

<details>
<summary>作成者向け　VS Code プレビューでシナリオやサンプル値を変えて比べる</summary>

例えば `mobile` の `idle` を基準に、[シナリオ](../manual/views.md)だけを `idle-validation-error` に変えます。VS Code プレビューと PDF では、ワイヤーフレームと表示更新で `L-MessageArea` に `E-ValidationMessage` が入ることを確認します。配置を比べるなら状態とシナリオを保ち、`desktop` に替えます。

サンプル値による表示の違いは、[追加料金の表を差し替える例](../manual/views.md#見本の値をどこに書くか)で、同じシナリオの編集前後を比べます。

</details>

予想と違う場合は、[要素の表示・無効条件](elements.md#disabled-states)と[親レイアウトから引き継ぐ条件](layout.md#conditions)、[View Context Samples](sections.md#view-context-samples) と [Preview Scenarios](sections.md#preview-scenarios) の値を確認します。未評価の条件が残る場合、ワイヤーだけでは実行時の表示や操作可否を確定できません。

<div id="inputs"></div>

### フォームグループと入力仕様

初期値を調べるときは、図に見える文字と入力値の出所を分けて確認します。Login の場合、保存済みのメールアドレスがなければ空欄で始めることは、画面の概要に書かれています。

- **通常形式**では、状態別ビューの **Input Form Spec** で `3 E-EmailInput` の値 `${data.email}` と参照元 `data` を照合します。
- **画面設計書形式**では、標準図の表の **入力仕様／操作・開始条件** で同じ番号を探します。`user@example.com` は未入力時の案内（Placeholder）です。参照に「未評価」（Not evaluated）とあれば、式から値が確定していません。`5 E-PasswordInput` の「値の指定なし」（Value unspecified）は値の指定自体がないことを表します。空欄で始めるという要件は概要で確認します。

表示値の出所は[表示参照](elements.md#表示参照)で確認できます。プレビューや CLI の HTML・PDF では `snapshot` を指定できません。

通常形式の [Form Groups](sections.md#form-groups) の `F1`（`F-LoginForm`）にはメール、パスワード、記憶用チェックボックスの3項目と送信先のアクション `A1` が並びます。状態別ビューの入力仕様表では、マーカー `5` の `E-PasswordInput` を探し、型、必須指定、値、参照元、仕様（`type: password`）、条件を確認します。入力欄の番号と、フォーム全体を示す `F1` は別の目印です。

[検証表](validations.md)の `V1` はグループ全体を対象にしますが、検査に使う入力は `3` と `5` だけです。必須指定の列だけでは、複数項目を組み合わせた検証は分かりません。

## 検査や業務判断の定義を照合する

<div id="rules"></div>

<div id="検証業務規則エラーコード"></div>

### 検証・業務規則・エラーコードの内容と表示先を照合する

画面設計書形式の HTML・PDF では、**4 詳細仕様** の検証・業務規則・エラーコードの定義を ID と行番号で照合します。表示先は **3 処理と分岐** で該当する分岐を確認します。

以下は通常形式の読み方です。PDF では **Validations** の下にある **単項目検査**（英語では **Field Validations**）を開きます。検証全体の `message` は検証名の行に一度だけ載ります。`constraints` の各条件に書いた文は、その条件の行に載ります。例えば `required` の下にだけ書いた文は、長さの制約の行には載りません。画面上の表示先は別に、アクション詳細で **Location**（原文の `display` の `target`）と **message** の `.messages` の参照を照合します。

- [検証](validations.md)の宣言があるときは、対象、入力、チェック内容、条件、メッセージを照合します。
  CLI の静的 HTML では **検証** を開き、**番号/ID** で対象の行を探します。**ルール** で該当する制約を見つけ、メッセージと、指定されていればエラーコードを確認します。対象、条件、チェック内容、参照元は **属性** で確認します。
- [業務規則](rules.md)では規則 ID から判断の根拠を確認します。プレビューと PDF で `messages` と `message` を併記した規則を読むときは、メッセージ欄に有効な `messages` の値、規則本文に単数の `message` の原文が出ます。
- [Error Codes](sections.md#error-codes) を宣言した場合、対応するコードの業務規則、表示先、文言、表示方法を確認します。仕様書の問題を示す[診断表](#diagnostics)とは用途が異なります。

<div id="attribute-tables"></div>

<div id="pdf-の属性表で-id-とマーカーを照合する"></div>

<div id="pdf-の属性表でフォームグループ検証業務ルールエラーコードの-id-とマーカーを照合する"></div>

### 通常形式の PDF で属性を ID とマーカーから探す

通常形式の PDF の **属性**（英語では **Properties**）には、フォームグループ、検証、業務ルール、エラーコードのうち、マーカーまたは専用列に収まらない属性がある項目が載ります。

1. **ID** で対象を探します。例えば Login のフォームなら `F-LoginForm` です。
2. **マーカー** で本文中の番号（この例では `F1`）と照合します。
3. **属性** には専用列で値を確認できない指定が記述順に並びます。`-` なら追加の記載はありません。フォームの入力項目や送信先は[フォームグループの表](#inputs)に戻って確認します。

画面設計書形式では[詳細仕様](#handoff)で各 ID を探します。要素の拡張属性は通常形式の属性表に載りません。[組み込み以外の型と属性](elements.md#組み込み以外の型と属性)と[診断](#diagnostics)を照合してください。

## 配布したファイルを開く・印刷する

### HTML の画像や関連資料が開けないとき

通常形式で、画面の説明に `![申込手順](steps.png)` と `[補足](docs/rules.pdf)` を書いた場合、出力方法によって読み方が変わります。

- **CLI の HTML** では、この記法が文字で残ります。画像と資料は別ファイルとして開きます。HTML しか届いていなければ、作成者にこの二つのファイルを依頼します。
- **VS Code の Export Static HTML** では、説明の画像とリンクは HTML を置いた場所からの相対パスです。HTML の隣に `steps.png` があり、同じ場所の `docs` フォルダーに `rules.pdf` があるか確認します。圧縮ファイルで受け取ったときはフォルダーごと展開してください。

図を含む一つのファイルで読みたいときは、画像が表示されることを確認した PDF を依頼します。リンク先の資料は PDF にも同梱されません。

<div id="print"></div>

### PDF のリンク・画像・改ページ

- 通常形式では Markdown の相対リンクは文言と元のパスを印字します。一時ファイルや出力先から意図しないファイルを開かないようクリックできません。文書内リンクと HTTPS の URL はクリックできます。ワイヤーの相対パスや画面 ID もファイルとしては開かず、仕様表で参照先を確認します。
- 画像を読み込めない場合は代替テキストとパスが出ます。画像が必要なら、そのパスを作成者に伝え、[画像を含めて再出力](../manual/share.md#pdf-で図がファイル名に変わったら)してもらいます。
- 画面設計書形式は A4 縦、通常形式は A4 横です。通常形式では履歴の前と目次の後で改ページします。表の行やワイヤーの途中での改ページを避けますが、1ページを超える内容は分割されることがあります。行が途切れて見えたら、次のページの先頭も確認してください。

[出力の始め方](../manual/share.md) · [同じファイルで HTML と PDF を比較する](../manual/share.md#申込フォームの確認箇所)
