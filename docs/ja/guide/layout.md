# レイアウト

文言を変えずにボタンだけを移すには、レイアウトの `Items` で ID を並べ替えます。

## ボタンを説明文の上に移す

[Hello Screen](../../../examples/editor/hello-screen.html) で `## Layout: mobile` の `#### Items` を探します。`- E-ContinueButton` を `- E-Title` と `- E-Lead` の間に移してください。

**移動前**　英語の作例では、説明文の下に「Continue」があります。縦に積む `stack` では、上から順に `Items` の ID と対応します。

```markdown markvspec-skip reason=requires-element-definitions
#### Items

- E-Title
- E-Lead
- E-ContinueButton
```

![見出し、説明文、Continue ボタンの順に並ぶ](../../assets/walkthrough/hello-default.png)

**移動後**　`E-ContinueButton` の行だけを移すと、ボタンが見出しのすぐ下に来ます。

```markdown markvspec-skip reason=requires-element-definitions
#### Items

- E-Title
- E-ContinueButton
- E-Lead
```

![見出し、Continue ボタン、説明文の順に並ぶ](../../assets/walkthrough/hello-moved.png)

`## Elements` を編集していないので、ボタン名は「Continue」のままです。[最初の画面](../start/first-screen.md)で編集したファイルなら「Next」のままです。文言を変えるには[要素](./elements.md)を開いてください。

## 考え方

`L-*` のレイアウトグループは、フォーム、ヘッダー、リスト、詳細領域、メッセージ領域など、意味のある単位にします。縦に積む場合は `stack`、横に並べる場合は `row`、表形式に近い並びは `grid`、文中に近い並びは `inline` を使い、`Items` でグループの中にどの要素や下位グループが入るかを書きます。

次は別のログインフォームの配置だけを抜き出した例です。

## 最小例

```markdown markvspec-skip reason=requires-element-definitions
## Layout: mobile

### L-Form Login Form

- stack
- gap: sm

#### Items

- "Email": E-EmailInput
- "Password": E-PasswordInput
- "Submit": E-SignInButton
```

この例では、ログインフォームを 1 つのレイアウトグループとして定義し、フォーム内の順序を `Items` で固定しています。ラベルは要素 ID に付けます。下位グループは ID だけで置きます。[Items の書式](../reference/layout.md#items)と[配置モードの既定値](../reference/layout.md#modes)を参照してください。

## よくある書き方

- レイアウトグループは `L-*` ID を使う。
- `Items` でラベルと要素 ID を対応させる。
- 生の width / height / pixel 値や CSS class のような実装詳細は書かない。
- 画面の大きな領域から先に書く。例: `L-Page`、`L-Header`、`L-Main`、`L-Aside`。
- 入れ子が深くなりすぎる場合は、ユーザーが認識するまとまりだけをグループにする。
- responsive の指定は CSS breakpoints ではなく、`mobile`、`desktop` などのレイアウト意図として書く。
- 同じ要素の複数配置はなるべく避ける。状態ごとの見せ分けが必要な場合は状態条件を説明する。

## Template を使う画面の読み方

[Responsive Slot Page](../../../examples/showcase/responsive-slot-page.html) で、共通枠の同じ位置に何が入るか比べます。

| ビューポート | 使われる見出し | 表示結果 |
| --- | --- | --- |
| `mobile` | `## Slot: content` | Mobile overview |
| `desktop` | `## Slot: content: desktop` | Desktop overview |

見出しが出なければ、[合成後の表](../reference/layout.md#composition)で親の条件と ID をたどります。枠は同じでも見出しが違う場合は、[Slot の選択順](../reference/sections.md#slots)を確認します。VS Code で同じ行が後の状態に見当たらなければ、既出項目を表示します。

## 配置による表示条件の読み方

状態別ビューの「入力フォーム仕様」と「表示内容仕様」では、要素自身の条件に加えて、
表示を制約する親グループを条件欄の「レイアウト」に示します。
たとえば `A (L-Form) → L-Name` は、外側の `L-Form` と内側の `L-Name` の
両方に表示条件があることを示します。マーカーまたは ID で同じビューのレイアウト表を引き、
各行の `visible when` と `hidden when` を確認してください。条件のない中間行は省略されます。

同じ要素が複数箇所にあるときは、そのビューポートと状態で表示される配置ごとに、
異なる条件の組み合わせを別の行に示します。「レイアウト」内の「常に」は、
その配置に親の表示条件がないという意味です。

たとえば編集時だけフォームを表示するには、`L-Form` の `#### Items` より前に `- visible when: editing` と書きます。入力できない場合は、要素自身と親の両方を確認します。[親子の表示・無効化条件](../reference/layout.md#conditions)で判定順を確認できます。

## 見た目だけを整える P-* パネル

`P-*` は presentation panel（表示調整パネル）です。ユーザーが意味を認識するまとまりではなく、
フォーム内の2項目を横並びにするなど、プレビュー上の見た目だけを整えたいときに使います。

```markdown markvspec-skip reason=requires-layout-context
### L-ProfileForm Profile form

- stack

#### Items

- P-NameFields
- "Email": E-EmailInput

### P-NameFields Name fields

- row
- gap: sm

#### Items

- "First name": E-FirstNameInput
- "Last name": E-LastNameInput
```

`L-*` はレビュー対象になる意味のあるレイアウトです。`P-*` は枠やマーカーを出さず、
子要素の並びだけを調整します。フォーム全体を非表示にするなら `L-ProfileForm` に条件を書きます。[パネルで使えない指定](../reference/layout.md#groups)も確認してください。

[Presentation Panel](../../../examples/showcase/presentation-panel.html) で、
`P-NameFields` が余計な枠やレイアウトマーカーを出さずに2項目を並べる様子を確認できます。

## 例: ページ構造を分ける

```markdown markvspec-skip reason=requires-element-definitions
## Layout: mobile

### L-Page Settings Page

- stack
- gap: md

#### Items

- L-Header
- L-Content
- L-MessageArea

### L-Header Header

- row
- align: center

#### Items

- "Title": E-Title
- "Save": E-SaveButton

### L-Content Content

- stack
- gap: sm

#### Items

- "Name": E-NameInput
- "Email": E-EmailInput

### L-MessageArea Status

#### Items

- E-Status
```

大きな `L-Page` から始め、ヘッダー、本文、メッセージ領域に分けています。実装上の CSS grid や class 名ではなく、画面を読むための構造を残します。

## 次に読むもの

- [要素](./elements.md)
- [状態](./states.md)
- [Responsive Profile](../../../examples/showcase/responsive-profile.html)
- [レイアウトの仕様と警告](../reference/layout.md)
- [リファレンス](../reference/index.md)
