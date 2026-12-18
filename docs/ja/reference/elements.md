# Elements

<!-- markvspec-coverage:reference.page.elements -->

`## Elements` は画面上の項目を定義する節です。見出しに ID と種類を書き、箇条書きに表示内容や操作を指定します。

| 決めたいこと | 記法と参照先 |
| --- | --- |
| ボタン名や入力欄の値 | [`label`、`text`、`value` の違い](#textlabelvalue) |
| 表示するデータの取得元 | [`source` の分類](#element-source-metadata)と[表示参照](#表示参照) |
| 項目の種類と指定できる属性 | [要素の種類](#common-types)と[共通プロパティ](#common-properties) |
| 表示や操作が可能な状態 | [状態](../guide/states.md)と[配置による条件](../guide/layout.md) |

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

### Element Heading

Element は `### E-* Name Type` で宣言します。preview に marker を出したい場合は
`### marker:E-* Name Type` と書きます。

```markdown markvspec-skip reason=requires-elements-context
### E-HelpText Paragraph

### 3:E-HelpText Paragraph
```

- `E-*` は stable ID。
- `3` は任意の preview marker。
- `HelpText` は人が読む object 名。
- `Paragraph` は element type。

### Common Types

表には[共通属性](#common-properties)に加えて使えるキーを示します。— は型固有の追加がないことを示します。[入力幅](#width)と[選択・開閉などの専用型](#other-showcase-types)も参照してください。

| 型 | 用途 | 型別の属性 |
| --- | --- | --- |
| `Heading` | 画面や section の見出し。`level: 1..6` を必ず併用します。 | `level` |
| `Paragraph` | 説明文、長めの prose。 | — |
| `Text` | 短い label、値、補足表示。 | — |
| `Input` | text/email/password/search などの入力。 | `type`, `placeholder`, `width` |
| `Button` | action を発火する操作。 | `size` |
| `Link` | 別画面や外部 URL への移動。 | `href` |
| `Image` | 意味のある画像や avatar。 | `src`, `alt` |
| `List` | 繰り返し項目や menu。 | `items`, `sample rows` |
| `Spinner` | 処理中 state の loading indicator。 | — |
| `Banner` | error、warning、success、info などの page / section message。 | — |
| `Badge` | status、role、category の短い label。 | — |
| `Table` | row / column を持つ構造化された一覧。 | `sample rows` |
| `Select` | option から1つ選ぶ入力。 | `width` |
| `Dialog` | 確認や中断を伴う modal prompt。 | `title`, `content`, `actions` |
| `Toast` | action 後に一時的に出す feedback。 | `placement`, `duration` |
| `Tabs` | 1画面内で排他的に切り替える panel。 | `active`, `items` |
| `ActionMenu` | row や item に紐づく context action。 | `open`, `open when`, `placement`, `items` |

既存の仕様書で次の属性を調べるときは、型ごとに値を確認します。一覧にない文字列は警告の対象です。

- `Button` · `size` — `small`, `medium`, `large`
- `Toast` · `placement` — `top-right`, `top-left`, `bottom-right`, `bottom-left`, `top`, `bottom`
- `Toast` · `duration` — `short`, `medium`, `long`, `manual`

<div id="その他の-showcase-type"></div>

### Other Showcase Types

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

### Width

表に `width` がある10型で使える目安は `short`、`medium`、`long`、`full` です。[検索欄の例](../../../examples/showcase/event-triggers.html)は `width: medium` です。

- `Input` に `width: 240px` を指定すると警告、`Button` に `width: medium` を指定すると拡張属性として情報診断が出ます。値はいずれも保持されますが、幅には反映されません。[寸法の制限](limitations.md#既存ファイルの入力幅を読み解く)も参照してください。
- 未知の型（例 `Widget`）には警告が出ます。[Grammar の診断と出力](grammar.md#structured-item-classification)で、出力に残る拡張属性と原文だけに残る記述を区別できます。

### Common Properties

型別の `width` は[入力幅](#width)を参照してください。

<!-- markvspec-generated:reference-elements:start -->
<!-- Generated from packages/core/src/grammar-definition.ts. Edit the definition and run npm run docs:reference. -->

| Item | 分類 | 出力 | 診断 | 説明 |
| --- | --- | --- | --- | --- |
| `marker` | `canonical` | 出力対象 | - | Element 共通 property。 |
| `label` | `canonical` | 出力対象 | - | Element 共通 property。 |
| `label src` | `canonical` | 出力対象 | - | Element 共通 property。 |
| `placeholder src` | `canonical` | 出力対象 | - | Element 共通 property。 |
| `description` | `canonical` | 出力対象 | - | Element 共通 property。 |
| `help` | `canonical` | 出力対象 | - | Element 共通 property。 |
| `help src` | `canonical` | 出力対象 | - | Element 共通 property。 |
| `hint` | `canonical` | 出力対象 | - | Element 共通 property。 |
| `message` | `canonical` | 出力対象 | - | Element 共通 property。 |
| `message src` | `canonical` | 出力対象 | - | Element 共通 property。 |
| `sample` | `canonical` | 出力対象 | - | Element 共通 property。 |
| `source` | `canonical` | 出力対象 | - | Element 共通 property。 |
| `purpose` | `canonical` | 出力対象 | - | Element 共通 property。 |
| `text` | `canonical` | 出力対象 | - | Element 共通 property。 |
| `value` | `canonical` | 出力対象 | - | Element 共通 property。 |
| `src` | `canonical` | 出力対象 | - | Element 共通 property。 |
| `format` | `canonical` | 出力対象 | - | Element 共通 property。 |
| `initial value` | `canonical` | 出力対象 | - | Element 共通 property。 |
| `required` | `canonical` | 出力対象 | - | Element 共通 property。 |
| `readonly` | `canonical` | 出力対象 | - | Element 共通 property。 |
| `optional` | `canonical` | 出力対象 | - | Element 共通 property。 |
| `visible when` | `canonical` | 出力対象 | - | Element 共通 property。 |
| `hidden when` | `canonical` | 出力対象 | - | Element 共通 property。 |
| `disabled when` | `canonical` | 出力対象 | - | Element 共通 property。 |
| `variant` | `canonical` | 出力対象 | - | 優先度 — `primary`, `secondary`, `tertiary` |
| `tone` | `canonical` | 出力対象 | - | 意味 — `neutral`, `info`, `success`, `warning`, `danger` |
| `validation` | `canonical` | 出力対象 | - | Element 共通 property。 |
| `input rule` | `canonical` | 出力対象 | - | Element 共通 property。 |
| `error text` | `canonical` | 出力対象 | - | Element 共通 property。 |
| `action` | `canonical` | 出力対象 | - | Element 共通 property。 |
| `action event` | `canonical` | 出力対象 | - | Element 共通 property。 |

Element type 固有の item property は以下の context で定義します。

| Context | Keys |
| --- | --- |
| `element.tab-item.property` | `panel`, `action`, `active when` |
| `element.accordion-item.property` | `panel`, `action`, `open when` |
| `element.action-menu-item.property` | `action`, `tone`, `disabled when` |
| `element.display-value-property` | `value`, `label`, `placeholder`, `text`, `message`, `hint`, `href`, `src`, `alt` |
| `element.display-value-metadata` | `kind`, `source`, `format` |
<!-- markvspec-generated:reference-elements:end -->

入力値の検証ルールと error message は `## Field Validations` に書きます。`Input` element 直下の `constraints` や `error:` は現在の構文ではありません。

### Display Content Spec

「表示内容仕様」から編集箇所に戻るときは、マーカーと ID で要素見出しを探します。

- **表示箇所・表示内容**　`label`、`text`、`value` などの属性名とその値を照合します。一つの要素でも表示箇所ごとに行が分かれます。
- **書式・取得元**　`format` と、各値の `kind`・`source` を確認します。省略時の判定順は[表示参照](#表示参照)を参照してください。
- **条件**　要素の `visible when` などと、親レイアウトの配置条件を確認します。

要素の `description` は画面要素サマリーの説明欄に出ます。[PDF の属性表](../start/export.md)には Form Groups、検証、業務ルール、エラーコードの専用列に収まらない属性が載ります。要素の拡張属性は対象外です。[要素の編集例](../guide/elements.md)に戻る。

### Element Source Metadata

Element source metadata は、表示される content がどこから来るかを説明する metadata
です。preview、export、生成される Display Content Spec のための説明であり、
低レベルの binding code ではありません。

source metadata を書く場所は2つあります。

- Element-level `source`: その element の fallback source type です。display
  property に nested `kind` がない場合に使われます。
- Nested display value metadata: `value`、`label`、`placeholder`、`text`、
  `message`、`hint`、`href`、`src`、`alt` などの display value property の下に
  `kind`、`source`、`format` を付けます。

source type は次を使います。

| Type | 意味 |
| --- | --- |
| `fixed` | spec に直接書いた literal な text / value。source が未指定の場合の default です。 |
| `i18n` | 翻訳される UI copy または translation key。 |
| `data` | application / model data。preview に表示値が必要な場合は `sample` または `## Preview Scenarios` を使います。 |
| `route` | route、path parameter、query parameter。 |
| `element` | `E-EmailInput.value` のように別 element から導かれる値。 |
| `asset` | image、file、asset catalog entry。 |
| `external` | 外部 URL、service、content source。 |
| `computed` | 派生値または formatted value。`source` と、必要に応じて `format` を併用します。 |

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

element level に `source: data` を書くと、preview rendering は `sample` または
`## Preview Scenarios` から代表値を表示できます。Display Content Spec の各 row では
nested metadata が優先されるため、1つの element の中で `label` は `i18n`、`value` は
`data`、`src` は `asset` のように混在できます。

### Text、Label、Value

この3つは用途を分けます。

- `text`: read-only な表示文。新しい `Heading`、`Paragraph`、`Text`、`Banner`、
  `Toast` ではこれを使います。
- `label`: control や link の表示名。`Button`、`Input`、`Select`、`Checkbox`、
  `RadioGroup`、`Switch`、`Link` で使います。
- `value`: input 系 element の現在値、binding 名、sample value。表示 label ではありません。

`Heading` は `level` と `text` を使います。`label` は名前を持つ control と link にだけ使います。

### Message type

新しい source では `Message` を使わないでください。広すぎて、どの UI として見せたいのか
preview が判断しづらくなります。

- page / form 全体の feedback は `Banner`。
- inline の短い message は `Text`。
- 長めの説明文は `Paragraph`。
- action 後の一時的な feedback は `Toast`。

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

ラベルも `${model.profile.caption}` に変更できます。表示仕様の由来はプロパティの `kind`、rule 参照の `computed`、model・view 参照の `data`、データ値に添えた固定ラベルの `fixed`、要素の `source` の順で判別します。固定文の既定は `fixed`。外部式の由来は明示してください。`src` 内の view や data は外部仕様の記述です。表示先の `${view.*}` は宣言した View Context です。`input` と `entry` は持ち出せません。

`evaluate` の JSON または描画の `snapshot` に `model`、`rule`、`view` を渡します。`edits` の要素 ID 別編集値（空文字を含む）が `value` の参照より優先され、モデルに書き戻しません。未評価なら明示した `initial value` を初期表示に使えます。参照の未評価は表に残し、シナリオや `sample` で置換しません。Display references 表で参照先と未評価理由を確認します。親の表示条件は別に確認してください。

通常のワイヤーフレームと状態別仕様では親レイアウトと要素の `${rule.*}` 表示条件を判定します。判定できない条件は未評価として残します。Display references での `${view.*}` は供給値（supplied）、default サンプル（sample）、宣言の既定表示（default）の順に使用し、由来を区別します。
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
- `variant` は priority です。色名ではありません。
- `tone` は意味です。raw color ではありません。
- CSS クラス、幅や高さの実寸、色の値は書きません。
- button の click 処理は element に直接書き込まず、`action: A-*` で `## Actions` に接続します。
- `Text` は短い表示、`Paragraph` は文として読む説明に使います。

## 関連ページ

- [Sections](sections.md)
- [Actions](actions.md)
- [Validations](validations.md)
- [IDs](ids.md)
- [Source Kind Metadata](../../../examples/showcase/source-kind-metadata.html)
