# HTML・PDF の読み方と出力仕様

<!-- markvspec-coverage:reference.page.output -->

[Login の作例](../../../examples/showcase/login-basic.html)を使って、送信後の状態を[遷移表](#transitions)で、入力漏れの案内を[状態別ビュー](#views)で確認します。

- **プレビューと PDF** では、`mobile` の `idle-validation-error` を開くと、メールアドレス欄の上に案内が出ます。
- **CLI の静的 HTML** で「Message area」の枠しか見えない場合は、[表示先と文言を別々に確認](#views)します。表示先は **Action Details** の `A-SubmitLogin` → `P1` → `invalid`、文言は **Display Content Spec** の `E-ValidationMessage` にあります。

複数画面の設計書で一覧しか見つからない場合は、[出力形式ごとの収録範囲](#contents)を確認します。

<div id="contents"></div>

## 設計書の構成

1. 画面の概要・基本情報、履歴、目次の順です。履歴表には `## History` の各版が並びます。履歴項目がなければ表はありません。[基本情報と一覧の日付](history.md)にはそれぞれの選択規則があります。
2. 状態の定義と比較、[遷移図と表](#transitions)が続きます。データ定義や表示用のサンプルがある場合は、[状態別ビュー](#views)の前で確認できます。
3. 状態別ビューの後にアクション詳細、[フォームグループ](#inputs)、[検証・業務規則・エラーコード](#rules)が続きます。表は該当する宣言があるときに掲載します。例えば検証の宣言も説明もないとき、CLI の静的 HTML は検証節を省略し、PDF は検証節に「なし。」と表示します。独自のメモもファイルに応じて掲載します。

[プロジェクト](../manual/project.md)の PDF は概要、メモ、一覧、画面間遷移の後、宣言順に各画面を新しいページから掲載し、末尾に診断をまとめます。CLI の HTML も読み込んだ各画面を収録します。VS Code のプロジェクト用 Static HTML では概要、メモ、一覧、遷移図と遷移表を確認できます。

<div id="composition"></div>

### 共通枠を使った画面の履歴

画面と Template を[合成した図](layout.md#composition)には、共通枠のメニューと画面固有の入力欄が一緒に並びます。基本情報と履歴は画面自身のものです。メニューを変更した日を調べるときは、共通枠を定義した Template の履歴を確認します。

<div id="diagnostics"></div>

## 診断表の読み方

CLI の HTML では診断があるときだけ末尾に表が出ます。各行の **重大度（重要度）・位置（行）・メッセージ** を読みます。行番号だけなら入力ファイルを、例えば `partials/banner.vspec.md:12` なら入力ファイルのディレクトリを起点に参照先の12行目を開きます。行番号がない場合はパスや本文で対象を特定します。

| 重大度 | 読むときに確認すること |
| --- | --- |
| `error` | 参照先の欠落などで図や表が不完全な可能性があります。影響する箇所を作成者に確認します。 |
| `warning` | メッセージが指す指定と、図や表に反映された結果を見比べます。 |
| `info` | 拡張属性などの補足です。記述が残っていても表示に反映されるとは限りません。 |

例えば、位置が `partials/banner.vspec.md:12` で未定義の要素を指す場合、報告にはファイル名、行番号、要素 ID を含めます。画面本体の12行目だけを探すと、該当する指定を見つけられません。

[検証時の警告の扱い](cli.md#検証)と、[HTML が生成されても配布を止める終了値](cli.md#html-出力)を確認してから、出力を作り直します。

<div id="transitions"></div>

## 状態比較・遷移図・遷移表

状態比較で同じビューポートの `idle` と `authenticating` を比べると、フォームの無効化と進捗表示の違いが分かります。変化のきっかけは次の順に追います。

- 遷移図で `idle` から `authenticating` へ向かう矢印を探します。
- プレビューと PDF のマトリクスでは行が起点、列が行き先です。交点の `A1` と `sent` がアクションとケースです。
- PDF と CLI の静的 HTML の遷移明細では、同じ起点・行き先・ケース・アクションを1行で照合できます。図を描画できないときもこの表を使えます。

[アクションの例](../manual/response.md)で送信と応答の違いを確認できます。`sent` は送信を表し、認証成功時の別画面への移動は応答側のアクション詳細で確認します。

**VS Code プレビュー**　英語の Login では、行 `idle` と列 `authenticating` の交点に `A1` と `sent` が並びます。

![状態遷移表の右上にある A1 Submit login と sent](../../assets/walkthrough/login-matrix.png)

**CLI の静的 HTML と PDF**　図を選ぶと拡大できます。HTML の行を左から読み、遷移元 `idle`、遷移先 `authenticating`、ケース `sent`、操作 `A1` を確認します。

![HTML の遷移詳細で idle、authenticating、sent、A1 を確認](../../assets/walkthrough/login-html-case.png)

PDF でも `idle` から `authenticating` に進む行のケースが `sent`、操作が `A1` なら同じ遷移です。

![PDF の State Transitions · Case にも同じ遷移がある](../../assets/walkthrough/login-pdf-case.png)

<div id="views"></div>

## 状態別ビューとシナリオ

受け取った設計書で **mobile → idle → idle-validation-error** を開きます。入力漏れの表示先は `L-MessageArea`、表示する要素は `E-ValidationMessage` です。

**プレビューと PDF**　どちらもメールアドレス欄の上に「Enter both email and password.」と表示されます。

![プレビューでの入力漏れメッセージ](../../assets/walkthrough/login-preview-error.png) ![PDF での入力漏れメッセージ](../../assets/walkthrough/login-pdf-error.png)

**CLI の静的 HTML**　この例ではワイヤーフレームに「Message area」の枠だけが残ります。表示先は **Action Details → A-SubmitLogin → P1 → invalid** の `display` と `element` で、文言は **Display Content Spec** の `E-ValidationMessage` で確認します。

![HTML の L3 にある Message area の枠](../../assets/walkthrough/login-html-placeholder.png) ![invalid の表示先 L-MessageArea と要素 E-ValidationMessage](../../assets/walkthrough/login-html-action.png)

**作成者がプレビューと比べる場合**　プレビューと出力でビューポート、状態、シナリオ、サンプル値をそろえます。例えば `mobile` の `idle` を基準に、[シナリオ](../manual/views.md)だけを `idle-validation-error` に変えます。VS Code プレビューと PDF では、ワイヤーフレームと表示更新で `L-MessageArea` に `E-ValidationMessage` が入ることを確認します。配置を比べるなら状態とシナリオを保ち、`desktop` に替えます。

サンプル値だけを変えるには、[追加料金の表を差し替える例](../manual/views.md#見本の値をどこに書くか)で、同じシナリオの編集前後を比べます。

予想と違う場合は、[要素の表示・無効条件](elements.md#disabled-states)と[親レイアウトから引き継ぐ条件](layout.md#conditions)、[View Context Samples](sections.md#view-context-samples) と [Preview Scenarios](sections.md#preview-scenarios) の値を確認します。未評価の条件が残る場合、ワイヤーだけでは実行時の表示や操作可否を確定できません。

<div id="inputs"></div>

## フォームグループと入力仕様

[Form Groups](sections.md#form-groups) の `F1`（`F-LoginForm`）にはメール、パスワード、記憶用チェックボックスの3項目と送信先のアクション `A1` が並びます。状態別ビューの入力仕様表では、マーカー `5` の `E-PasswordInput` を探し、型、必須指定、値、参照元、仕様（`type: password`）、条件を確認します。入力欄の番号と、フォーム全体を示す `F1` は別の目印です。

[検証表](validations.md)の `V1` はグループ全体を対象にしますが、検査に使う入力は `3` と `5` だけです。必須指定の列だけでは、複数項目を組み合わせた検証は分かりません。

<div id="rules"></div>

## 検証・業務規則・エラーコード

PDF の **Client Field Validations** では、検証全体の `message` は検証名の行に一度だけ載ります。`constraints` の各条件に書いた文は、その条件の行に載ります。例えば `required` の下にだけ書いた文は、長さの制約の行には載りません。画面上の表示先は別に、アクション詳細で `display` の `target` と `.messages` の参照を照合します。

- [検証](validations.md)の宣言があるときは、対象、入力、チェック内容、条件、メッセージを照合します。CLI の静的 HTML ではプロパティ欄も確認します。
- [業務規則](rules.md)では規則 ID から判断の根拠を確認します。プレビューと PDF で `messages` と `message` を併記した規則を読むときは、メッセージ欄に有効な `messages` の値、規則本文に単数の `message` の原文が出ます。
- [Error Codes](sections.md#error-codes) を宣言した場合、対応するコードの業務規則、表示先、文言、表示方法を確認します。仕様書の問題を示す[診断表](#diagnostics)とは用途が異なります。

<div id="attribute-tables"></div>

<div id="pdf-の属性表で-id-とマーカーを照合する"></div>

## PDF の属性表でフォームグループ・検証・業務ルール・エラーコードの ID とマーカーを照合する

PDF の **属性**（英語では **Properties**）には、フォームグループ、検証、業務ルール、エラーコードのうち、マーカーまたは専用列に収まらない属性がある項目が載ります。

1. **ID** で対象を探します。例えば Login のフォームなら `F-LoginForm` です。
2. **マーカー** で本文中の番号（この例では `F1`）と照合します。
3. **属性** には専用列で値を確認できない指定が記述順に並びます。`-` なら追加の記載はありません。フォームの入力項目や送信先は[フォームグループの表](#inputs)に戻って確認します。

要素の拡張属性はこの表に載りません。[要素の定義](elements.md)と[診断](#diagnostics)を照合してください。

## HTML の画像や関連資料が開けないとき

画面の説明に `![申込手順](steps.png)` と `[補足](docs/rules.pdf)` を書いた場合、出力方法によって読み方が変わります。

- **CLI の HTML** では、この記法が文字で残ります。画像と資料は別ファイルとして開きます。HTML しか届いていなければ、作成者にこの二つのファイルを依頼します。
- **VS Code の Export Static HTML** では、説明の画像とリンクは HTML を置いた場所からの相対パスです。HTML の隣に `steps.png` があり、同じ場所の `docs` フォルダーに `rules.pdf` があるか確認します。圧縮ファイルで受け取ったときはフォルダーごと展開してください。

図を含む一つのファイルで読みたいときは、画像が表示されることを確認した PDF を依頼します。リンク先の資料は PDF にも同梱されません。

<div id="print"></div>

## PDF のリンク・画像・改ページ

- Markdown の相対リンクは文言と元のパスを印字します。一時ファイルや出力先から意図しないファイルを開かないようクリックできません。文書内リンクと HTTPS の URL はクリックできます。ワイヤーの相対パスや画面 ID もファイルとしては開かず、仕様表で参照先を確認します。
- 画像を読み込めない場合は代替テキストとパスが出ます。画像が必要なら、そのパスを作成者に伝え、[画像を含めて再出力](../manual/share.md#pdf-で図がファイル名に変わったら)してもらいます。
- 印刷用の用紙設定は A4 横です。履歴の前と目次の後で改ページします。表の行やワイヤーの途中での改ページを避けますが、1ページを超える内容は分割されることがあります。配布前に表の右端と改ページの前後を確認してください。

[出力の始め方](../manual/share.md) · [同じファイルで HTML と PDF を比較する](../manual/share.md#申込フォームの確認箇所)
