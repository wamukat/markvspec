# ID

<!-- markvspec-coverage:reference.page.ids -->

`### 5:E-SignInButton Button` の `5` はプレビュー上の目印、`E-SignInButton` は Markdown で参照する ID です。ボタン名や番号を変更しても、`Items` には `- E-SignInButton` と書きます。

同じ対象には同じ ID を使い続けます。やむを得ず変更するときは、配置・操作・検証からの参照も一緒に変更してください。

## 接頭辞

| 接頭辞 | 対象 | 例 |
| --- | --- | --- |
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

## マーカー付き見出し

対象見出しには、プレビュー用マーカーを ID の前に付けられます。

```markdown markvspec-skip reason=requires-elements-context
### 5:E-SignInButton Button

### A1:A-SubmitLogin Submit login

### L1:L-LoginForm Login form
```

`:` より前がプレビューに表示されるマーカーです。安定した ID は `:` より後ろです。
`Items`、`action`、`target`、`navigate` などの参照では、マーカーではなく ID を使います。
`P-*` はマーカーを付けず、`### P-NameFields Name fields` のように書きます。

プレビュー用マーカーが不要な場合は、省略できます。

```markdown markvspec-fragment section=elements
### E-SignInButton Button
```

### 図と表で同じ要素を探す

[Markdown モデルの最小例](../guide/markdown-model.md#最小例)を VS Code のプレビューか HTML で開きます。英語表示の「Display Content Spec」（表示内容仕様）で、`Hello` の行の先頭セルを見ます。

| Markdown の見出し | 図の目印 | 表の Marker/ID セル | Items の参照 |
| --- | --- | --- | --- |
| `### 1:E-Title Heading` | `1` | `1` と `E-Title` | `- E-Title` |
| `### E-Title Heading` | `E-Title` | `E-Title` と `E-Title` | `- E-Title` |

セル内の枠で囲まれた表示が参照チップです。この例では、先頭が図の目印、次が要素 ID です。マーカーを省くと目印にも ID を使うので、同じ ID が二つ並んでも参照先は一つです。HTML でこのリンクを開くと、同じ設計書の状態別表示（State Views）に移ります。

## 書ける構文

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

**Display Content Spec** で `5` の行を見ると、`Items` に書く ID は `E-SignInButton` だと分かります。

![Marker/ID 列の 5 と E-SignInButton が同じ Sign in を指す](../../assets/walkthrough/ref-markers.png)

## 小さな例

```markdown markvspec-skip reason=requires-elements-context
### 1:E-RememberMe Checkbox

- label: Remember me

### A1:A-ToggleRememberMe Toggle remember me

#### P1: Process Toggle remembered state
- state: idle
```

## 注意点

- ID は参照用、`label` や `text` は表示用です。
- ID は大文字の接頭辞と意味のある名前で書きます。
- 同じファイル内で ID を重複させないでください。
- `Items`、`action`、`target`、`navigate` などはマーカーではなく ID を参照します。
- 画面を分割するときに ID を変更したら、参照元も同じ ID に直します。
- ID にルートのパス、CSS のクラス名、データベースの主キーを混ぜないでください。

## 関連ページ

- [ファイル形式](./file-format.md)
- [セクション](./sections.md)
- [要素](./elements.md)
- [アクション](./actions.md)
- [Hello Screen](../../../examples/showcase/hello-screen.html)
