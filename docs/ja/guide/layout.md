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

<div id="two-viewports"></div>

## スマホでは縦に、PC では横に並べる

メールアドレスと電話番号を、狭い画面では縦に、広い画面では横に並べてみましょう。同じ画面で、表示する領域に応じて配置を区別する名前が**ビューポート**です。配置が同じなら、区分は一つで十分です。

1. VS Code に [MarkVSpec 拡張機能](../start/index.md#step-1-拡張を入れる)が入っていることを確認します。新しいファイルを作り、次の例を `contacts.vspec.md` として保存します。
2. **F1** を押して `MarkVSpec: Open Preview` を選びます。右の目次が隠れていたらプレビューの幅を広げます。
3. 英語の作例なので、目次の **State Views** で **Viewport mobile**、次に **Viewport desktop** を選びます。どちらも状態は `idle` のままです。

```markdown markvspec
---
id: SCR-CONTACTS
type: screen
title: Contacts
locale: en
---

# SCR-CONTACTS Contacts

## States

- idle*

## Layout: mobile

### L-Phone

- stack

#### Items

- E-Email
- E-Phone

## Layout: desktop

### L-Wide

- row
- gap: xl

#### Items

- E-Email
- E-Phone

## Elements

### E-Email Text

- value: Email

### E-Phone Text

- value: Phone
```

**スマホ用の配置**　`stack` で Email の下に Phone が並びます。

![VS Code の目次で Viewport mobile を選ぶと Email と Phone が縦に並ぶ](../../assets/walkthrough/contacts-mobile.png)

**PC 用の配置**　`row` で Email の右に Phone が並びます。`gap: xl` は項目の間隔を広げます。

![同じ状態の Viewport desktop で Email と Phone が横に並ぶ](../../assets/walkthrough/contacts-desktop.png)

二つの `Items` が同じ `E-Email` と `E-Phone` を参照しています。`Elements` の `value: Phone` を `value: Tel` に変えて保存すると、両方で文言が変わります。PC 側だけ順番を変えるなら、`L-Wide` の `Items` だけを並べ替えます。

プレビューの幅を変えても、別の配置には自動で切り替わりません。切り替える幅は実装時に決めます。[区分の名前と選択規則](../reference/layout.md#viewport)も参照してください。

<div id="考え方"></div>

## L-* で配置のまとまりを作る

`L-*` のレイアウトグループは、フォーム、ヘッダー、リスト、詳細領域、メッセージ領域など、意味のある単位にします。縦に積む場合は `stack`、横に並べる場合は `row`、表形式に近い並びは `grid`、文中に近い並びは `inline` を使い、`Items` でグループの中にどの要素や下位グループが入るかを書きます。

## 例: ページ構造を分ける

今度は設定画面の例です。親の `L-Page` に子の ID を並べ、それぞれの子に要素を配置します。次の例を新しい `settings.vspec.md` に保存してプレビューします。部分画面のファイルは不要です。

```markdown markvspec
---
id: SCR-SETTINGS
type: screen
title: Settings
locale: en
---

# SCR-SETTINGS Settings

## States

- idle*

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

## Elements

### E-Title Heading

- level: 1
- label: Settings

### E-SaveButton Button

- label: Save

### E-NameInput Input

- label: Name

### E-EmailInput Input

- label: Email

### E-Status Text

- value: Ready
```

大きな `L-Page` から始め、ヘッダー、本文、メッセージ領域に分けています。`L-Page` の `Items` で `L-MessageArea` を `L-Content` の直前に移すと、「Ready」が入力欄の上に移ります。ヘッダーの見出しとボタンは横並びのままです。CSS のグリッドやクラス名は実装時に決めます。ここでは画面の構造を示します。

次は別のログインフォームの配置だけを抜き出した例です。

<div id="最小例"></div>

## 例：ログインフォームを縦に並べる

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

<div id="よくある書き方"></div>

## Items で要素の順序とラベルを決める

- レイアウトグループは `L-*` ID を使う。
- `Items` でラベルと要素 ID を対応させる。
- 幅や高さのピクセル値、CSS のクラス名など、実装時に決める内容は書かない。
- 画面の大きな領域から先に書く。例: `L-Page`、`L-Header`、`L-Main`、`L-Aside`。
- 入れ子が深くなりすぎる場合は、ユーザーが認識するまとまりだけをグループにする。
- 画面幅に応じて配置が変わる場合は、`mobile`、`desktop` などに分けて書く。幅の境界値は実装時に決める。
- 同じビューポート内で同じ要素を複数の場所に置くのはなるべく避ける。状態ごとの見せ分けが必要な場合は状態条件を説明する。

<div id="template-を使う画面の読み方"></div>

## 画面幅に応じてテンプレートに差し込む内容を変える

複数の画面で同じメニューを使うには、[テンプレートの実習](./templates.md)で共通枠と画面を組み合わせます。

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

`P-*` は表示調整パネルです。ユーザーが意味を認識するまとまりではなく、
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

独自の状態を持つ概要欄を別ファイルから配置する場合は、[部分画面の配置と親子の状態](./partial-updates.md#親画面と部分画面の状態を対応付ける)を確認します。

## 次に読むもの

- [要素](./elements.md)
- [状態](./states.md)
- [Responsive Profile](../../../examples/showcase/responsive-profile.html)
- [レイアウトの仕様と警告](../reference/layout.md)
- [リファレンス](../reference/index.md)
