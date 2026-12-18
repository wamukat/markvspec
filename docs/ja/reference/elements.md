# Elements

<!-- markvspec-coverage:reference.page.elements -->

`## Elements` は画面上の項目を定義する節です。見出しに ID と種類を書き、箇条書きに表示内容や操作を指定します。

| 決めたいこと | 記法と参照先 |
| --- | --- |
| ボタン名や入力欄の値 | [`label`、`text`、`value` の違い](#textlabelvalue) |
| 表示するデータの取得元 | [`source` の分類](#element-source-metadata)と[表示参照](#表示参照) |
| 項目の種類と指定できる属性 | [要素の種類](#common-types)と[共通プロパティ](#common-properties) |
| 表示や操作が可能な状態 | [状態](../guide/states.md)と[配置による条件](../guide/layout.md) |

たとえば `authenticating` という状態を定義したら、認証中だけ進捗を表示する要素に `- visible when: authenticating` と書きます。ボタンを表示したまま認証中だけ押せなくするには、そのボタンに `- disabled when: authenticating` と書きます。

[Decisions](../../../examples/showcase/decisions.html) の名前欄では `label` が項目名、`value` が入力値です。項目名を固定する場合は `label: Name`、データから取る場合は `label: ${model.profile.caption}` と書きます。入力値の指定はどちらも `value: ${model.profile.name}` です。入力条件とエラー文は[検証](validations.md)を参照してください。

## 書ける構文

```markdown markvspec-skip reason=requires-action-definitions
## Elements

### E-Title Heading

- level: 1
- text: Login

### E-EmailInput Input

- label: Email
- value: email
- type: email
- input rule:
  - type: email

### E-SignInButton Button

- label: Sign in
- variant: primary
- action: A-SubmitLogin
```

<div id="element-heading"></div>

### 要素の宣言

`###` の後に要素の ID と型を空白で区切って書きます。`E-HelpText` 全体が ID です。`HelpText` は ID の一部なので、型の前に名前をもう一度書く必要はありません。

```markdown markvspec-skip reason=requires-elements-context
### E-HelpText Paragraph
```

プレビューにマーカーを表示するには、ID の前に番号とコロンを付けます。

```markdown markvspec-skip reason=requires-elements-context
### 3:E-HelpText Paragraph
```

どちらも型は `Paragraph` です。レイアウトから参照するときは、番号を付けずに `E-HelpText` と書きます。

<div id="common-types"></div>

### 主な型

表には[共通属性](#common-properties)に加えて使えるキーを示します。— は型固有の追加がないことを示します。[入力幅](#width)と[選択・開閉などの専用型](#other-showcase-types)も参照してください。

| 型 | 用途 | 型別の属性 |
| --- | --- | --- |
| `Heading` | 画面や節の見出し。`level: 1..6` を必ず併用します。 | `level` |
| `Paragraph` | 説明などの長い文章。 | — |
| `Text` | 短いラベルや値、補足表示。 | — |
| `Input` | テキスト、メールアドレス、パスワード、検索語などの入力。 | `type`, `placeholder`, `width` |
| `Button` | 操作を開始するボタン。 | `size` |
| `Link` | 別画面や外部 URL への移動。 | `href` |
| `Image` | 意味を持つ画像やプロフィール写真。 | `src`, `alt` |
| `List` | 繰り返し項目やメニュー。 | `items`, `sample rows` |
| `Spinner` | 読み込み中であることを示す表示。 | — |
| `Banner` | ページや節全体に出すエラー、警告、成功通知、お知らせ。 | — |
| `Badge` | 状態、役割、分類を示す短いラベル。 | — |
| `Table` | 行と列を持つ一覧。 | `sample rows` |
| `Select` | 選択肢から1つ選ぶ入力。 | `width` |
| `Dialog` | 操作を中断して確認を求めるダイアログ。 | `title`, `content`, `actions` |
| `Toast` | 操作後に一時的に出す通知。 | `placement`, `duration` |
| `Tabs` | 同じ画面内で1つずつ切り替えて表示するパネル。 | `active`, `items` |
| `ActionMenu` | 行や項目に応じた操作のメニュー。 | `open`, `open when`, `placement`, `items` |

既存の仕様書で次の属性を調べるときは、型ごとに値を確認します。一覧にない文字列は警告の対象です。

- `Button` · `size` — `small`, `medium`, `large`
- `Toast` · `placement` — `top-right`, `top-left`, `bottom-right`, `bottom-left`, `top`, `bottom`
- `Toast` · `duration` — `short`, `medium`, `long`, `manual`

<div id="その他の-showcase-type"></div>

<div id="other-showcase-types"></div>

### その他の作例で使う型

用途を区別したい場合に使います。例えば日付の手入力と選択は型で区別しますが、両者の属性は同じです。プレビューではどちらも HTML の日付入力欄になります。

| 型 | 用途 | 型別の属性 |
| --- | --- | --- |
| `Checkbox` | 単独の同意欄 | `checked` |
| `CheckboxGroup` | 複数の候補を一覧で選択 | `name` |
| `RadioGroup` | 一覧から一つだけ選択 | `name` |
| `Switch` | 設定のオン・オフ | `checked` |
| `Textarea` | 複数行の入力 | `placeholder`, `rows`, `width` |
| `NumberInput` | 範囲や刻みのある数値 | `min`, `max`, `step`, `placeholder`, `width` |
| `DateInput` | 日付を直接入力 | `min`, `max`, `placeholder`, `width` |
| `DatePicker` | 日付を選択 | `min`, `max`, `placeholder`, `width` |
| `TimeInput` | 時刻を入力 | `min`, `max`, `placeholder`, `width` |
| `MultiSelect` | 選択欄で複数選択 | `width` |
| `FileInput` | ファイルを選択 | `accept`, `multiple`, `width` |
| `FileUpload` | アップロード用の入力欄 | `accept`, `multiple`, `width` |
| `Accordion` | 複数の折りたたみ項目 | `open`, `items` |
| `Disclosure` | 一つの詳細領域を開閉 | `open`, `open when`, `panel` |
| `Popover` | 起点の近くに補足領域を表示 | `anchor`, `placement` |
| `Tooltip` | 起点の短い補足 | `anchor`, `placement` |
| `Icon` | 記号で意味を伝える | `name` |
| `Divider` | 内容の区切り | — |

<div id="width"></div>

### 入力幅

表に `width` がある10型で使える目安は `short`、`medium`、`long`、`full` です。[検索欄の例](../../../examples/showcase/event-triggers.html)は `width: medium` です。

- `Input` に `width: 240px` を指定すると警告、`Button` に `width: medium` を指定すると拡張属性として情報診断が出ます。値はいずれも保持されますが、幅には反映されません。[寸法の制限](limitations.md#既存ファイルの入力幅を読み解く)も参照してください。
- 未知の型（例 `Widget`）には警告が出ます。[Grammar の診断と出力](grammar.md#structured-item-classification)で、出力に残る拡張属性と原文だけに残る記述を区別できます。

<div id="common-properties"></div>

### 共通の属性

型別の `width` は[入力幅](#width)を参照してください。

<!-- markvspec-generated:reference-elements:start -->
<!-- Generated from packages/core/src/grammar-definition.ts. Edit the definition and run npm run docs:reference. -->

| 項目 | 分類 | 出力 | 診断 | 説明 |
| --- | --- | --- | --- | --- |
| `marker` | `canonical` | 出力対象 | - | 要素に共通する属性。 |
| `label` | `canonical` | 出力対象 | - | 要素に共通する属性。 |
| `label src` | `canonical` | 出力対象 | - | 要素に共通する属性。 |
| `placeholder src` | `canonical` | 出力対象 | - | 要素に共通する属性。 |
| `description` | `canonical` | 出力対象 | - | 要素に共通する属性。 |
| `help` | `canonical` | 出力対象 | - | 要素に共通する属性。 |
| `help src` | `canonical` | 出力対象 | - | 要素に共通する属性。 |
| `hint` | `canonical` | 出力対象 | - | 要素に共通する属性。 |
| `message` | `canonical` | 出力対象 | - | 要素に共通する属性。 |
| `message src` | `canonical` | 出力対象 | - | 要素に共通する属性。 |
| `sample` | `canonical` | 出力対象 | - | 要素に共通する属性。 |
| `source` | `canonical` | 出力対象 | - | 要素に共通する属性。 |
| `purpose` | `canonical` | 出力対象 | - | 要素に共通する属性。 |
| `text` | `canonical` | 出力対象 | - | 要素に共通する属性。 |
| `value` | `canonical` | 出力対象 | - | 要素に共通する属性。 |
| `src` | `canonical` | 出力対象 | - | 要素に共通する属性。 |
| `format` | `canonical` | 出力対象 | - | 要素に共通する属性。 |
| `initial value` | `canonical` | 出力対象 | - | 要素に共通する属性。 |
| `required` | `canonical` | 出力対象 | - | 要素に共通する属性。 |
| `readonly` | `canonical` | 出力対象 | - | 要素に共通する属性。 |
| `optional` | `canonical` | 出力対象 | - | 要素に共通する属性。 |
| `visible when` | `canonical` | 出力対象 | - | 要素に共通する属性。 |
| `hidden when` | `canonical` | 出力対象 | - | 要素に共通する属性。 |
| `disabled when` | `canonical` | 出力対象 | - | 要素に共通する属性。 |
| `variant` | `canonical` | 出力対象 | - | 優先度 — `primary`, `secondary`, `tertiary` |
| `tone` | `canonical` | 出力対象 | - | 意味 — `neutral`, `info`, `success`, `warning`, `danger` |
| `validation` | `canonical` | 出力対象 | - | 要素に共通する属性。 |
| `input rule` | `canonical` | 出力対象 | - | 要素に共通する属性。 |
| `error text` | `canonical` | 出力対象 | - | 要素に共通する属性。 |
| `action` | `canonical` | 出力対象 | - | 要素に共通する属性。 |
| `action event` | `canonical` | 出力対象 | - | 要素に共通する属性。 |

要素の種類ごとに、次のキーを使えます。

| 使用箇所 | キー |
| --- | --- |
| `element.tab-item.property` | `panel`, `action`, `active when` |
| `element.accordion-item.property` | `panel`, `action`, `open when` |
| `element.action-menu-item.property` | `action`, `tone`, `disabled when` |
| `element.display-value-property` | `value`, `label`, `placeholder`, `text`, `message`, `hint`, `href`, `src`, `alt` |
| `element.display-value-metadata` | `kind`, `source`, `format` |
<!-- markvspec-generated:reference-elements:end -->

入力値の検証ルールとエラーメッセージは `## Field Validations` に書きます。`Input` の直下に `constraints` や `error:` は書けません。

<div id="display-content-spec"></div>

### 表示内容仕様

「表示内容仕様」から編集箇所に戻るときは、マーカーと ID で要素見出しを探します。

- **表示箇所・表示内容**　`label`、`text`、`value` などの属性名とその値を照合します。一つの要素でも表示箇所ごとに行が分かれます。
- **書式・取得元**　`format` と、各値の `kind`・`source` を確認します。省略時の判定順は[表示参照](#表示参照)を参照してください。
- **条件**　要素の `visible when` などと、親レイアウトの配置条件を確認します。

要素の `description` は画面要素サマリーの説明欄に出ます。[PDF の属性表](../start/export.md)には Form Groups、検証、業務ルール、エラーコードの専用列に収まらない属性が載ります。要素の拡張属性は対象外です。[要素の編集例](../guide/elements.md)に戻る。

<div id="element-source-metadata"></div>

### 表示する値の取得元

表示する値の取得元は、次の2か所で指定できます。プレビューや出力時の「表示内容仕様」で値の由来を確認するための情報です。実際に値を取得するコードは書きません。

- 要素全体で使う取得元の種類は `source` で指定します。各属性で `kind` を省略したときに使われます。
- 属性ごとに取得元を指定する場合は、`value`、`label`、`placeholder`、`text`、
  `message`、`hint`、`href`、`src`、`alt` などの下に
  `kind`、`source`、`format` を付けます。

取得元の種類は次のとおりです。

| 種類 | 意味 |
| --- | --- |
| `fixed` | 仕様書に直接書いた固定の文言や値。取得元を省略した場合の既定値です。 |
| `i18n` | 翻訳対象の文言や翻訳キー。 |
| `data` | アプリケーションやモデルのデータ。プレビューに表示する値は `sample` または `## Preview Scenarios` で指定します。 |
| `route` | 経路、パスやクエリのパラメーター。 |
| `element` | 別の要素から得る値（例 `E-EmailInput.value`）。 |
| `asset` | 画像、ファイル、素材一覧の項目。 |
| `external` | 外部の URL、サービス、コンテンツの提供元。 |
| `computed` | 計算や書式設定で得る値。`source` と、必要に応じて `format` を併用します。 |

```markdown markvspec-fragment section=elements
### E-DisplayName Text

- label: Display name
  - kind: i18n
- value: Morgan Lee
  - kind: data
  - source: ${data.member.displayName}

### E-EmailInput Input

- label: Email
- value: morgan@example.com
  - kind: data
  - source: ${data.member.email}

### E-ConfirmEmail Text

- value: E-EmailInput.value
  - kind: element
  - source: E-EmailInput.value

### E-Subtotal Text

- value: USD 128.40
  - kind: computed
  - source: ${data.invoice.subtotalCents}
  - format: currency USD
```

要素に `source: data` を指定すると、プレビューには `sample` または `## Preview Scenarios` の代表値を表示できます。「表示内容仕様」の各行では属性ごとの指定が優先されます。同じ要素でも、`label` は `i18n`、`value` は `data`、`src` は `asset` と書き分けられます。

### Text、Label、Value

この3つは用途を分けます。

- `text` は読み取り専用の文言です。新しく書く `Heading`、`Paragraph`、`Text`、`Banner`、
  `Toast` ではこれを使います。
- `label` は操作部品やリンクの表示名です。`Button`、`Input`、`Select`、`Checkbox`、
  `RadioGroup`、`Switch`、`Link` で使います。
- `value` は入力欄の現在値、結び付けるデータの名前、または値の例です。表示名とは区別します。

新しい見出しには `level` と `text` を指定します。[Hello Screen](../start/index.md#hello-source) のように `Heading` にすでに `label` がある場合は、その値を書き換えます。`text` も指定すると `label` が優先されるため、`text` に切り替えるときは `label` を置き換えてください。

<div id="message-type"></div>

### Message の代わりに使う型

`Message` だけではプレビューで表示方法を判断できません。新しい仕様書では用途に合わせて型を選びます。

- ページやフォーム全体への通知は `Banner`。
- 文中の短いメッセージは `Text`。
- 長めの説明文は `Paragraph`。
- 操作後の一時的な通知は `Toast`。

## 表示参照

[作例](../../../examples/showcase/decisions.html) のように入力・選択値は `value`、読み取り専用文は `text`、コントロール名は `label` で指定します。

```markdown markvspec-skip reason=requires-cross-section-context
### E-Name Input

- label: Name
  - kind: i18n
- value: ${model.profile.name}
- sample: Example only

### E-Notice Text

- text: ${rule.notice}
```

ラベルも `${model.profile.caption}` に変更できます。表示仕様の由来はプロパティの `kind`、`rule` 参照の `computed`、`model`・`view` 参照の `data`、データ値に添えた固定ラベルの `fixed`、要素の `source` の順で判別します。固定文の既定は `fixed`。外部式の由来は明示してください。`src` 内の `view` や `data` は外部仕様の記述です。表示先の `${view.*}` は宣言した View Context です。`input` と `entry` は持ち出せません。

**表示に使う値を試すには**　[CLI の評価](./cli.md#評価)では、画面の仕様書と、確認したい時点の値をまとめた別の JSON ファイルを `evaluate` に渡します。端末に出る結果を確認します。入力用の JSON を仕様書に貼り付ける必要はありません。

`evaluate` の JSON または描画の `snapshot` に `model`、`rule`、`view` を渡します。`edits` の要素 ID 別編集値（空文字を含む）が `value` の参照より優先され、モデルに書き戻しません。未評価なら明示した `initial value` を初期表示に使えます。参照の未評価は表に残し、シナリオや `sample` で置換しません。Display references 表で参照先と未評価理由を確認します。親の表示条件は別に確認してください。

通常のワイヤーフレームと状態別仕様では親レイアウトと要素の `${rule.*}` 表示条件を判定します。判定できない条件は未評価として残します。Display references での `${view.*}` は供給値（supplied）、既定のサンプル（sample）、宣言の既定表示（default）の順に使用し、由来を区別します。
英語の [Source Kind Metadata](../../../examples/showcase/source-kind-metadata.html) では、**Display Content Spec** の `4`（`E-DisplayName`）に注目してください。`value` 行の `Content` 列には値の例 `Morgan Lee` と取得元 `${data.member.displayName}` が並びます。右の `Source` 列は `kind: data` の分類です。

![4 のラベルは i18n、値 Morgan Lee の取得元の分類は data](../../assets/walkthrough/ref-origin.png)

## 小さな例

```markdown markvspec-fragment section=screen
## Elements

### E-ErrorMessage Paragraph

- text: Email or password is incorrect.
- tone: danger

### E-CreateAccount Link

- label: Create account
- href: /signup
```

## 注意点

- 見出しは `H1` や `H2` ではなく、`Heading` と `level: 1..6` で書きます。
- `variant` は優先度を表します。色名は指定できません。
- `tone` は警告などの意味を表します。色の値は指定できません。
- CSS クラス、幅や高さの実寸、色の値は書きません。
- ボタンを押したときの処理は `## Actions` に書き、ボタンの `action: A-*` から参照します。
- `Text` は短い表示、`Paragraph` は文として読む説明に使います。

## 関連ページ

- [Sections](sections.md)
- [Actions](actions.md)
- [Validations](validations.md)
- [IDs](ids.md)
- [Source Kind Metadata](../../../examples/showcase/source-kind-metadata.html)
