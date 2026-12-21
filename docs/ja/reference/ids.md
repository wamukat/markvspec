# ID とマーカー

<!-- markvspec-coverage:reference.page.ids -->

`### 5:E-SignInButton Button` の `5` はプレビュー上の目印、`E-SignInButton` は Markdown で参照する ID です。ボタン名や番号を変更しても、`Items` には `- E-SignInButton` と書きます。

[接頭辞を選ぶ](#接頭辞) · [目印と ID を照合する](#図と表で同じ要素を探す) · [画面幅別の重複を調べる](#画面幅をまたぐ-id-の共有)

同じ対象には同じ ID を使い続けます。例えば、送信ボタンの表記だけを変えるときは `label` を変更し、見出しの ID と `action` を保ちます。[変更前後の比較](../manual/ai.md)で意図しない差分を探せます。やむを得ず変更するときは、配置・操作・検証からの参照も一緒に変更してください。

## 接頭辞

| 接頭辞 | 対象 | 例 |
| --- | --- | --- |
| `PRJ-*` | プロジェクト | `PRJ-ACCOUNT` |
| `SCR-*` | 画面 | `SCR-LOGIN` |
| `L-*` | レイアウトグループ | `L-LoginForm` |
| `P-*` | 表示調整用パネル | `P-NameFields` |
| `E-*` | 要素 | `E-EmailInput` |
| `A-*` | アクション | `A-SubmitLogin` |
| `R-*` | ルール | `R-CanSubmit` |
| `TPL-*` | テンプレート | `TPL-ACCOUNT-SHELL` |
| `PRT-*` | 部分画面 | `PRT-ACCOUNT-SUMMARY` |
| `F-*` | フォームグループ | `F-LoginForm` |
| `V-*` | 入力検証 | `V-LoginForm` |
| `ERR-*` | エラーコード | `ERR-SAVE` |

`P-*` は `Items` に置けますが、意味を持つレイアウト ID ではありません。
プレビューでは枠やレイアウトマーカーを出さず、子要素の並びだけを調整します。
`target`、表示条件、無効化、部分画面の埋め込み先が必要な領域には `L-*` を使います。

### 見出しと参照に使える文字

`E-`、`L-`、`P-`、`F-`、`A-`、`V-`、`R-`、`ERR-` の後には、日本語を含む Unicode の文字・数字、半角ハイフンを1文字以上続けます。大文字と小文字を区別します。画面と共通枠の ID には、接頭辞の後に半角英数字、ハイフン、下線を使う[書式を推奨します](grammar.md#lexical-tokens)。文書の種類は[ファイル形式](file-format.md#front-matter)を参照してください。

[Hello Screen](../../../examples/showcase/hello-screen.html) で `### 1:E-Title Heading` と `Items` の `- E-Title` を一緒に書き換えた場合を比べます。

| 置き換える ID | 要素の見出し | `Items` |
| --- | --- | --- |
| `E-表題`、`E-Page-Title` | `Heading` として認識 | 配置できる |
| `E-Page_Title`、`E-` | 下線または名前の欠落に警告 | 未対応の項目として警告 |
| `E-Page Title` | 空白で ID が `E-Page` までになり、種類 `Title Heading` に警告 | 未対応の項目として警告 |

`E-EmailInput.value` は `E-EmailInput` の値を読みます。ピリオド以降は ID に含めません。

## マーカー付き見出し

見出しで ID の前にプレビュー用マーカーを付けられます。次の3行はそれぞれ `## Elements`、`## Actions`、`## Layout: mobile` から抜き出した例です。要素では ID の後に種類、操作では名前が必要です。

```markdown markvspec-skip reason=requires-elements-context
### 5:E-SignInButton Button

### A1:A-SubmitLogin Submit login

### L1:L-LoginForm Login form
```

`:` より前がプレビューに表示されるマーカーです。安定した ID は `:` より後ろです。
`Items`、`action`、`target`、`navigate` などの参照では、マーカーではなく ID を使います。
`P-*` はマーカーを付けず、`### P-NameFields Name fields` のように書きます。

マーカーは半角英数字で始め、全体を1〜12文字にします。2文字目からは `_` と `-` も使えます。`1` や `A23456789012` は有効です。`_2`、`-2`、13文字の `A234567890123` には警告が出ます。

プレビュー用マーカーが不要な場合は、省略できます。

```markdown markvspec-fragment section=elements
### E-SignInButton Button
```

### 図と表で同じ要素を探す

[Hello Screen](../../../examples/showcase/hello-screen.html)を VS Code のプレビューか HTML で開きます。英語表示の「Display Content Spec」（表示内容仕様）で、`Hello MarkVSpec` の行の先頭セルを見ます。

| Markdown の見出し | 図の目印 | 表の Marker/ID セル | Items の参照 |
| --- | --- | --- | --- |
| `### 1:E-Title Heading` | `1` | `1` と `E-Title` | `- E-Title` |
| `### E-Title Heading` | `E-Title` | `E-Title` と `E-Title` | `- E-Title` |

セル内の枠で囲まれた表示が参照チップです。この例では、先頭が図の目印、次が要素 ID です。マーカーを省くと目印にも ID を使うので、同じ ID が二つ並んでも参照先は一つです。HTML でこのリンクを開くと、同じ設計書の状態別表示（State Views）に移ります。

<div id="書ける構文"></div>

## 配置・要素・操作の参照例

画面ファイルから参照関係だけを抜き出した例です。

```markdown markvspec-skip reason=requires-validation-context
---
id: SCR-LOGIN
type: screen
title: Login
---

## Layout: mobile

### L-LoginForm Login form

#### Items

- E-EmailInput
- E-SignInButton

## Elements

### 5:E-SignInButton Button

- label: Sign in
- action: A-SubmitLogin

## Actions

### A1:A-SubmitLogin Submit login
```

この例を含む英語の画面仕様書を HTML に出力したものです。ボタン横の `5` は `### 5:E-SignInButton Button` の目印で、`A1` は操作の目印です。

![Sign in ボタンの右に要素の目印 5 と操作の目印 A1](../../assets/walkthrough/ref-sign-in.png)

下の表を選んで拡大し、**Display Content Spec** の `Marker/ID` 列で `5` を探します。同じ行を見ると、`Items` に書く ID は `E-SignInButton` だと分かります。

![Marker/ID 列の 5 と E-SignInButton が同じ Sign in を指す](../../assets/walkthrough/ref-markers.png)

<div id="小さな例"></div>

## チェックボックスと操作の ID の例

```markdown markvspec-skip reason=requires-elements-context
## Elements

### 1:E-RememberMe Checkbox

- label: Remember me
- action: A-ToggleRememberMe

## Actions

### A1:A-ToggleRememberMe Toggle remember me

#### P1: Process Toggle remembered state
- state: idle
```

## 画面幅をまたぐ ID の共有

[Login](../../../examples/showcase/login-basic.html) では、送信エラーを表示する `L-MessageArea` を `mobile` と `desktop` に一つずつ定義します。どちらの図でも同じ領域を探せるように、マーカーを `L3` にそろえています。

メールの入力欄 `E-EmailInput` は `Elements` に一度だけ定義し、`mobile` と `desktop` の両方の `Items` から参照します。

| 変更 | 診断と直し方 |
| --- | --- |
| 両方に `L3:L-MessageArea` | 区分が異なるので重複しません。 |
| `## Layout: desktop` を `## Layout: mobile` に変更 | 同じ区分内の ID の重複はエラーです。マーカーの重複にも警告が出ます。区分名を戻します。 |
| 片方だけ `L9:L-MessageArea` に変更 | 同じ ID のマーカーが区分間で異なるため警告が出ます。両方を `L3` に戻します。 |

<div id="注意点"></div>

## ID の重複と参照先の確認

- ID は参照用、`label` や `text` は表示用です。
- ID は大文字の接頭辞と意味のある名前で書きます。
- 要素や操作はファイル内で一度だけ定義し、各区分から参照します。レイアウトの ID は同じ区分内で重複させないでください。
- `Items`、`action`、`target`、`navigate` などはマーカーではなく ID を参照します。
- ID にルートのパス、CSS のクラス名、データベースの主キーを混ぜないでください。

画面を分割するときに ID を変更したら、参照元も同じ ID に直します。変更前の ID をフォルダー全体で検索し、古い参照が残っていないか調べます。保存後は VS Code の「問題」で参照の診断を確認します。

<details>
<summary>CLI で画面を検査したり、別画面への遷移を調べたりする場合</summary>

[CLI の準備](../manual/share.md#cli-を用意する)を済ませ、目的に合う手順を選びます。

- 一画面の参照は、保存した原文で[画面の検査](../manual/share.md#一画面だけ検査する)を行います。
- 別画面への遷移は[対象をまとめて集計](../manual/project.md#folder-summary)し、[遷移先の一覧](../manual/project.md#遷移先から元の画面を探す)で確認します。URL から画面 ID に解決される遷移も追えます。

</details>

## 関連ページ

- [ファイル形式](./file-format.md)
- [セクション](./sections.md)
- [配置に要素を並べる（Items）](./layout.md#items)
- [要素](./elements.md)
- [アクション](./actions.md)
- [Hello Screen](../../../examples/showcase/hello-screen.html)
