# 要素の型と属性（Elements）

<!-- markvspec-coverage:reference.page.elements -->

`## Elements` は画面上の項目を定義する節です。見出しに ID と種類を書き、箇条書きに表示内容や操作を指定します。

| 決めたいこと | 記法と参照先 |
| --- | --- |
| 目的に合う部品の見た目と記述例 | [35型のプレビュー](#gallery) |
| ボタン名や入力欄の値 | [`label`、`text`、`value` の違い](#textlabelvalue) |
| 表示するデータの取得元 | [`source` の分類](#element-source-metadata)と[表示参照](#表示参照) |
| 項目の種類と指定できる属性 | [要素の種類](#common-types)と[共通プロパティ](#common-properties) |
| 複数行の高さと数値の刻み | [`rows` と `step`](#rows-step) |
| 表示や操作が可能な状態 | [複数の状態で無効にする例](#disabled-states)、[状態](../guide/states.md)と[配置による条件](../guide/layout.md) |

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
| [`Heading`](#sample-heading) | 画面や節の見出し。`level: 1..6` を必ず併用します。 | `level` |
| [`Paragraph`](#sample-paragraph) | 説明などの長い文章。 | — |
| [`Text`](#sample-text) | 短いラベルや値、補足表示。 | — |
| [`Input`](#sample-input) | テキスト、メールアドレス、パスワード、検索語などの入力。 | `type`, `placeholder`, `width` |
| [`Button`](#sample-button) | 操作を開始するボタン。 | `size` |
| [`Link`](#sample-link) | 別画面や外部 URL への移動。 | `href` |
| [`Image`](#sample-image) | 意味を持つ画像やプロフィール写真。 | `src`, `alt` |
| [`List`](#sample-list) | 繰り返し項目やメニュー。 | `items`, `sample rows` |
| [`Spinner`](#sample-spinner) | 読み込み中であることを示す表示。 | — |
| [`Banner`](#sample-banner) | ページや節全体に出すエラー、警告、成功通知、お知らせ。 | — |
| [`Badge`](#sample-badge) | 状態、役割、分類を示す短いラベル。 | — |
| [`Table`](#sample-table) | 行と列を持つ一覧。 | `sample rows` |
| [`Select`](#sample-select) | 選択肢から1つ選ぶ入力。 | `width` |
| [`Dialog`](#sample-dialog) | 操作を中断して確認を求めるダイアログ。 | `title`, `content`, `actions` |
| [`Toast`](#sample-toast) | 操作後に一時的に出す通知。 | `placement`, `duration` |
| [`Tabs`](#sample-tabs) | 同じ画面内で1つずつ切り替えて表示するパネル。 | `active`, `items` |
| [`ActionMenu`](#sample-actionmenu) | 行や項目に応じた操作のメニュー。 | `open`, `open when`, `placement`, `items` |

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
| [`Checkbox`](#sample-checkbox) | 単独の同意欄 | `checked` |
| [`CheckboxGroup`](#sample-checkboxgroup) | 複数の候補を一覧で選択 | `name` |
| [`RadioGroup`](#sample-radiogroup) | 一覧から一つだけ選択 | `name` |
| [`Switch`](#sample-switch) | 設定のオン・オフ | `checked` |
| [`Textarea`](#sample-textarea) | 複数行の入力 | `placeholder`, `rows`, `width` |
| [`NumberInput`](#sample-numberinput) | 範囲や刻みのある数値 | `min`, `max`, `step`, `placeholder`, `width` |
| [`DateInput`](#sample-dateinput) | 日付を直接入力 | `min`, `max`, `placeholder`, `width` |
| [`DatePicker`](#sample-datepicker) | 日付を選択 | `min`, `max`, `placeholder`, `width` |
| [`TimeInput`](#sample-timeinput) | 時刻を入力 | `min`, `max`, `placeholder`, `width` |
| [`MultiSelect`](#sample-multiselect) | 選択欄で複数選択 | `width` |
| [`FileInput`](#sample-fileinput) | ファイルを選択 | `accept`, `multiple`, `width` |
| [`FileUpload`](#sample-fileupload) | アップロード用の入力欄 | `accept`, `multiple`, `width` |
| [`Accordion`](#sample-accordion) | 複数の折りたたみ項目 | `open`, `items` |
| [`Disclosure`](#sample-disclosure) | 一つの詳細領域を開閉 | `open`, `open when`, `panel` |
| [`Popover`](#sample-popover) | 起点の近くに補足領域を表示 | `anchor`, `placement` |
| [`Tooltip`](#sample-tooltip) | 起点の短い補足 | `anchor`, `placement` |
| [`Icon`](#sample-icon) | 記号で意味を伝える | `name` |
| [`Divider`](#sample-divider) | 内容の区切り | — |

<div id="width"></div>

### 入力幅

表に `width` がある10型で使える目安は `short`、`medium`、`long`、`full` です。[検索欄の例](../../../examples/showcase/event-triggers.html)は `width: medium` です。

- `Input` に `width: 240px` を指定すると警告、`Button` に `width: medium` を指定すると拡張属性として情報診断が出ます。値はいずれも保持されますが、幅には反映されません。[寸法の制限](limitations.md#既存ファイルの入力幅を読み解く)も参照してください。

### 複数行の高さと数値の刻み

<div id="rows-step"></div>

- **Textarea** の `rows` には、表示したい行数を1以上の整数で書きます。`rows: 4` なら HTML に `rows="4"` が付きます。入力できる行数の上限ではありません。小さな値では最小の高さが優先され、見た目が変わらないことがあります。
- **NumberInput** の `step` には、刻み幅を正の数で書きます。例えば `min: 0`、`max: 5`、`step: 0.5` なら、0、0.5、1、1.5 と増える値を想定しています。刻みを指定しない HTML の数値欄では既定の刻みは1です。任意の小数を許すには `step: any` と書けます。

[入力欄の見本](#gallery-fields)を使って、仕様書を[検証](cli.md#検証)した後、出力した HTML の状態別ビューをブラウザーで開きます。開発者ツールで `textarea` の `rows` と `input type="number"` の `step` を確認します。PDF の見た目から刻みは判別できません。

| 指定 | プレビューと HTML での扱い |
| --- | --- |
| `rows` を省略、または `0`、`-1`、`abc` | 3行に戻ります。 |
| `rows: 2.6`、`rows: 6abc` | 先頭の整数だけを使うため、それぞれ2行、6行になります。 |
| `step: 0`、`step: -1`、`step: abc` | そのまま HTML 属性に残ります。ブラウザーでは有効な刻みになりません。 |

いずれの誤指定も値に対する警告は出ません。上限の数値も MarkVSpec では検査しません。送信前に許容範囲を判定する処理は[検証](validations.md)に書きます。

### 組み込み以外の型と属性

未知の型（例 `Widget`）には警告が出ます。[Grammar の診断と出力](grammar.md#structured-item-classification)で、出力に残る拡張属性と原文だけに残る記述を区別できます。

<div id="common-properties"></div>

### 共通の属性

型別の `width` は[入力幅](#width)を参照してください。

<!-- markvspec-generated:reference-elements:start -->
<!-- Generated from packages/core/src/grammar-definition.ts. Edit the definition and run npm run docs:reference. -->

| 項目 | 分類 | 出力 | 診断 | 説明 |
| --- | --- | --- | --- | --- |
| `marker` | `canonical` | 出力対象 | - | 図と仕様表で同じ要素を探すための目印。 |
| `label` | `canonical` | 出力対象 | - | 入力欄の名前やボタンの文言。例 `label: 予約` |
| `label src` | `canonical` | 出力対象 | - | ラベルの取得元。 |
| `placeholder src` | `canonical` | 出力対象 | - | 未入力時に表示する案内の取得元。 |
| `description` | `canonical` | 出力対象 | - | 画面要素サマリーの説明欄に載せる文章。 |
| `help` | `canonical` | 出力対象 | - | 利用者に操作や入力の方法を説明する文言。 |
| `help src` | `canonical` | 出力対象 | - | 操作や入力の説明の取得元。 |
| `hint` | `canonical` | 出力対象 | - | 入力時の短い手がかり。 |
| `message` | `canonical` | 出力対象 | - | 通知の文言。Toast では空でない値が text より優先。 |
| `message src` | `canonical` | 出力対象 | - | 通知文の取得元。 |
| `sample` | `canonical` | 出力対象 | - | 表示を確認するための見本の値。 |
| `source` | `canonical` | 出力対象 | - | 要素全体で使う取得元の種類。例 `source: data`。参照式は `value` などに書きます。 |
| `purpose` | `canonical` | 出力対象 | - | この要素を置く目的。 |
| `text` | `canonical` | 出力対象 | - | 読み取り専用の表示文。例 `text: 保存しました` |
| `value` | `canonical` | 出力対象 | - | 入力値やデータへの参照。例 `value: ${model.profile.name}` |
| `src` | `canonical` | 出力対象 | - | 画像などの参照先。例 `src: cover.png` |
| `format` | `canonical` | 出力対象 | - | 表示に使う書式。指定した書式が図で再現されるとは限りません。 |
| `initial value` | `canonical` | 出力対象 | - | 入力前の初期値。例 `initial value: 本館` |
| `required` | `canonical` | 出力対象 | - | 必須項目であることを示す指定。検証の条件と文言は別に定義。 |
| `readonly` | `canonical` | 出力対象 | - | 利用者が値を編集できない項目。 |
| `optional` | `canonical` | 出力対象 | - | 入力を省略できる項目。 |
| `visible when` | `canonical` | 出力対象 | - | 表示する条件。例 `visible when: done` |
| `hidden when` | `canonical` | 出力対象 | - | 隠す条件。例 `hidden when: done` |
| `disabled when` | `canonical` | 出力対象 | - | 表示したまま操作を止める条件。例 `disabled when: waiting` |
| `variant` | `canonical` | 出力対象 | - | 優先度 — `primary`, `secondary`, `tertiary` |
| `tone` | `canonical` | 出力対象 | - | 意味 — `neutral`, `info`, `success`, `warning`, `danger` |
| `validation` | `canonical` | 出力対象 | - | 要素に関係する検証の指定。 |
| `input rule` | `canonical` | 出力対象 | - | 入力仕様表に載せる制約。例として下位に `max length: 40` を記述。 |
| `error text` | `canonical` | 出力対象 | - | 入力エラーの説明文。 |
| `action` | `canonical` | 出力対象 | - | 起動する操作の ID。例 `action: A-Reserve` |
| `action event` | `canonical` | 出力対象 | - | 操作を起動するきっかけ。例 `action event: change` |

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

<div id="disabled-states"></div>

### 複数の状態で同じ要素を無効にする

送信中と受付完了後に窓口の変更を止めるには、同じ要素に `disabled when` を状態ごとに1行ずつ書きます。ここでは [States](sections.md#states) に `ready`、`waiting`、`done`、`failed` を宣言し、[Items](layout.md#items) に `E-Counter` を置きます。

```markdown markvspec-skip reason=requires-cross-section-context
### E-Counter RadioGroup

- initial value: 生活相談
- options:
  - 生活相談
  - 就労相談
- disabled when: waiting
- disabled when: done
```

状態別ビューで、選択肢はどの状態でも2件とも表示されます。親の条件で操作が制限されていなければ、`waiting` と `done` では変更できず、`ready` と `failed` では選び直せます。

<div id="display-content-spec"></div>

### 表示内容仕様

「表示内容仕様」から編集箇所に戻るときは、マーカーと ID で要素見出しを探します。

- **表示箇所・表示内容**　`label`、`text`、`value` などの属性名とその値を照合します。一つの要素でも表示箇所ごとに行が分かれます。
- **書式・取得元**　`format` と、各値の `kind`・`source` を確認します。省略時の判定順は[表示参照](#表示参照)を参照してください。
- **条件**　要素の `visible when` などと、親レイアウトの配置条件を確認します。

要素の `description` は画面要素サマリーの説明欄に出ます。要素の拡張属性は [PDF の属性表](output.md#attribute-tables)の対象外です。[要素の編集例](../guide/elements.md)に戻る。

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

[通知の作例](../guide/elements.md#役割に合わせて要素の型を選ぶ)のように既存の `Toast` に空でない `message` がある場合は、その値が `text` より優先されます。通知を変更するときは `message` の値を直すか、その行を `text` に置き換えます。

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

`model`、`rule`、`view` は `evaluate` の JSON に書きます。描画 API を直接使う場合の指定先が `snapshot` です。仕様書の属性や、VS Code のプレビューと CLI の HTML・PDF 出力で指定できるオプションには `snapshot` はありません。

`edits` の要素 ID 別編集値（空文字を含む）が `value` の参照より優先され、モデルに書き戻しません。未評価なら明示した `initial value` を初期表示に使えます。参照の未評価は表に残し、シナリオや `sample` で置換しません。Display references 表で参照先と未評価理由を確認します。親の表示条件は別に確認してください。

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

<div id="gallery"></div>

## 目的から選ぶ35型のプレビュー

見本の下にある「記述例」を開くと、`## Elements` に置く宣言を読めます。図は `desktop` の `ready` 状態で、マーカーを隠したプレビューから各要素を切り出したものです。自分の画面で試すときは、[配置](layout.md)の `Items` にも要素 ID を追加します。

- [一つ選ぶ・複数選ぶ](#gallery-choice)
- [状況や結果を知らせる](#gallery-feedback)
- [文字・数値・日時・ファイルを入力する](#gallery-fields)
- [操作や移動の入口を置く](#gallery-commands)
- [情報を切り替える・補足する](#gallery-panels)
- [文字・画像・一覧を表示する](#gallery-content)

<div id="gallery-choice"></div>

### 一つ選ぶ・複数選ぶ

候補を開く前から見比べたい場合は **RadioGroup**、選択した一件を小さく見せたい場合は **Select** を使います。四つの選択型では `options` の下に候補を列挙します。[プロフィールの編集例](../../../examples/showcase/profile-edit-rich.html)では複数選択と単一選択を比較できます。

Checkbox と Switch は `initial value: true` でオンにします。`checked: true` と書くだけでは、このプレビューはオンになりません。

<div id="sample-select"></div>

**Select**　候補を閉じて場所を節約する

![本館だけが見える選択欄](../../assets/elements/Select.png)

<details>
<summary>Select の記述例</summary>

```markdown markvspec-fragment section=elements
### E-Select Select

- options:
  - 本館
  - 分館
```

</details>

<div id="sample-radiogroup"></div>

**RadioGroup**　候補をすべて見せて一つ選ぶ

![本館と分館の丸い選択ボタンで本館を選択](../../assets/elements/RadioGroup.png)

<details>
<summary>RadioGroup の記述例</summary>

```markdown markvspec-fragment section=elements
### E-RadioGroup RadioGroup

- initial value: 本館
- options:
  - 本館
  - 分館
```

</details>

<div id="sample-checkboxgroup"></div>

**CheckboxGroup**　一覧の複数の候補にチェックを付ける

![メールと電話のうちメールにチェック](../../assets/elements/CheckboxGroup.png)

<details>
<summary>CheckboxGroup の記述例</summary>

```markdown markvspec-fragment section=elements
### E-CheckboxGroup CheckboxGroup

- initial value: メール
- options:
  - メール
  - 電話
```

</details>

<div id="sample-multiselect"></div>

**MultiSelect**　複数行の選択欄で複数選ぶ

![複数選択欄でメールを選択](../../assets/elements/MultiSelect.png)

<details>
<summary>MultiSelect の記述例</summary>

```markdown markvspec-fragment section=elements
### E-MultiSelect MultiSelect

- initial value: メール
- options:
  - メール
  - 電話
```

</details>

<div id="sample-checkbox"></div>

**Checkbox**　一つの項目に同意を求める

![チェック済みの同意欄](../../assets/elements/Checkbox.png)

<details>
<summary>Checkbox の記述例</summary>

```markdown markvspec-fragment section=elements
### E-Checkbox Checkbox

- label: 規約に同意する
- initial value: true
```

</details>

<div id="sample-switch"></div>

**Switch**　設定のオンとオフを切り替える

![通知がオンのスイッチ](../../assets/elements/Switch.png)

<details>
<summary>Switch の記述例</summary>

```markdown markvspec-fragment section=elements
### E-Switch Switch

- label: 通知
- initial value: true
```

</details>

<div id="gallery-feedback"></div>

### 状況や結果を知らせる

解決まで読み返すエラーには **Banner**、保存直後だけ伝えたい結果には **Toast** を使います。図は要素を直接配置した状態です。`duration: short` は通知時間の指定で、静止したプレビュー上で通知が消える様子は再現しません。

[操作から表示する例](../../../examples/showcase/display-effects.html)では、状態別の図に通知が見えない場合もあります。操作の詳細で `A-SaveDraft` の `display` と `E-SavedToast` の宣言を照合します。Dialog の `actions` は下の [Button](#sample-button) の ID です。

<div id="sample-banner"></div>

**Banner**　画面内に案内を残す

![保存失敗を知らせる警告帯](../../assets/elements/Banner.png)

<details>
<summary>Banner の記述例</summary>

```markdown markvspec-fragment section=elements
### E-Banner Banner

- text: 保存できませんでした
- tone: warning
```

</details>

<div id="sample-toast"></div>

**Toast**　保存完了を一時的に伝える

![保存しましたと表示する通知](../../assets/elements/Toast.png)

<details>
<summary>Toast の記述例</summary>

```markdown markvspec-fragment section=elements
### E-Toast Toast

- text: 保存しました
- duration: short
```

</details>

<div id="sample-badge"></div>

**Badge**　短い状態名を添える

![貸出中の印](../../assets/elements/Badge.png)

<details>
<summary>Badge の記述例</summary>

```markdown markvspec-fragment section=elements
### E-Badge Badge

- text: 貸出中
```

</details>

<div id="sample-spinner"></div>

**Spinner**　処理中であることを知らせる

![読み込み中の印と文言](../../assets/elements/Spinner.png)

<details>
<summary>Spinner の記述例</summary>

```markdown markvspec-fragment section=elements
### E-Spinner Spinner

- label: 読み込み中
```

</details>

<div id="sample-dialog"></div>

**Dialog**　利用者に確認を求める

![取り消し前の確認文とボタン](../../assets/elements/Dialog.png)

<details>
<summary>Dialog の記述例</summary>

```markdown markvspec-skip reason=requires-elements-context
### E-Dialog Dialog

- title: 予約を取り消しますか
- message: 予約順を失います。
- actions: E-Button
```

</details>

<div id="gallery-fields"></div>

### 文字・数値・日時・ファイルを入力する

[行数と刻み](#rows-step)は属性値も確認してください。DateInput と DatePicker はどちらも日付欄、FileInput と FileUpload はどちらもファイル選択欄になります。日付の開き方やアップロード処理を図だけから判別することはできません。

<div id="sample-input"></div>

**Input**　一行で入力する

![書名の入力欄](../../assets/elements/Input.png)

<details>
<summary>Input の記述例</summary>

```markdown markvspec-fragment section=elements
### E-Input Input

- placeholder: 書名
```

</details>

<div id="sample-textarea"></div>

**Textarea**　複数行で入力する

![備考の入力欄を4行分確保](../../assets/elements/Textarea.png)

<details>
<summary>Textarea の記述例</summary>

```markdown markvspec-fragment section=elements
### E-Textarea Textarea

- placeholder: 備考
- rows: 4
```

</details>

<div id="sample-numberinput"></div>

**NumberInput**　刻みを指定して数値を入力する

![初期値が1.5の数値欄](../../assets/elements/NumberInput.png)

<details>
<summary>NumberInput の記述例</summary>

```markdown markvspec-fragment section=elements
### E-NumberInput NumberInput

- min: 0
- max: 5
- step: 0.5
- initial value: 1.5
```

</details>

<div id="sample-dateinput"></div>

**DateInput**　日付を入力する

![2026年4月1日の日付欄](../../assets/elements/DateInput.png)

<details>
<summary>DateInput の記述例</summary>

```markdown markvspec-fragment section=elements
### E-DateInput DateInput

- initial value: 2026-04-01
```

</details>

<div id="sample-datepicker"></div>

**DatePicker**　日付を選ぶ

![DateInput と同じ日付欄](../../assets/elements/DatePicker.png)

<details>
<summary>DatePicker の記述例</summary>

```markdown markvspec-fragment section=elements
### E-DatePicker DatePicker

- initial value: 2026-04-01
```

</details>

<div id="sample-timeinput"></div>

**TimeInput**　時刻を入力する

![午前9時30分の時刻欄](../../assets/elements/TimeInput.png)

<details>
<summary>TimeInput の記述例</summary>

```markdown markvspec-fragment section=elements
### E-TimeInput TimeInput

- initial value: 09:30
```

</details>

<div id="sample-fileinput"></div>

**FileInput**　ファイルを選ぶ

![申請書を選ぶ欄](../../assets/elements/FileInput.png)

<details>
<summary>FileInput の記述例</summary>

```markdown markvspec-fragment section=elements
### E-FileInput FileInput

- label: 申請書
- accept: .pdf
```

</details>

<div id="sample-fileupload"></div>

**FileUpload**　アップロード用の欄を示す

![FileInput と同じ申請書の欄](../../assets/elements/FileUpload.png)

<details>
<summary>FileUpload の記述例</summary>

```markdown markvspec-fragment section=elements
### E-FileUpload FileUpload

- label: 申請書
- accept: .pdf
```

</details>

<div id="gallery-commands"></div>

### 操作や移動の入口を置く

例の `A-Cancel` と `A-Edit` は [Actions](actions.md) で定義する操作の ID です。

<div id="sample-button"></div>

**Button**　処理の起点を置く

![取り消すボタン](../../assets/elements/Button.png)

<details>
<summary>Button の記述例</summary>

```markdown markvspec-skip reason=requires-elements-context
### E-Button Button

- label: 取り消す
- action: A-Cancel
```

</details>

<div id="sample-link"></div>

**Link**　移動先を示す

![予約一覧へのリンク](../../assets/elements/Link.png)

<details>
<summary>Link の記述例</summary>

```markdown markvspec-fragment section=elements
### E-Link Link

- label: 予約一覧
- href: /reservations
```

</details>

<div id="sample-actionmenu"></div>

**ActionMenu**　操作の候補をまとめる

![開いた操作メニューと編集項目](../../assets/elements/ActionMenu.png)

<details>
<summary>ActionMenu の記述例</summary>

```markdown markvspec-skip reason=requires-elements-context
### E-ActionMenu ActionMenu

- label: その他
- open: true
- items:
  - 編集
    - action: A-Edit
```

</details>

<div id="gallery-panels"></div>

### 情報を切り替える・補足する

`panel` には [Layout](layout.md) に用意した領域の ID を指定します。Tabs の例では `ready` が初期状態で、`L-Info` に「本館」を置いています。補足の起点は上の [Input](#sample-input) です。開閉や表示位置の意図は `open when` や `placement` などの指定も確認します。

<div id="sample-tabs"></div>

**Tabs**　表示する領域を切り替える

![概要と履歴のタブ](../../assets/elements/Tabs.png)

<details>
<summary>Tabs の記述例</summary>

```markdown markvspec-skip reason=requires-elements-context
### E-Tabs Tabs

- items:
  - 概要
    - panel: L-Info
    - active when: ready
  - 履歴
    - panel: L-Log
```

</details>

<div id="sample-accordion"></div>

**Accordion**　複数の説明を個別に開閉する

![手順と注意をまとめた見出し](../../assets/elements/Accordion.png)

<details>
<summary>Accordion の記述例</summary>

```markdown markvspec-skip reason=requires-elements-context
### E-Accordion Accordion

- items:
  - 手順
    - panel: L-Steps
  - 注意
    - panel: L-Notes
```

</details>

<div id="sample-disclosure"></div>

**Disclosure**　一つの詳細領域を開閉する

![詳細を開く見出し](../../assets/elements/Disclosure.png)

<details>
<summary>Disclosure の記述例</summary>

```markdown markvspec-skip reason=requires-elements-context
### E-Disclosure Disclosure

- label: 詳細
- panel: L-Detail
```

</details>

<div id="sample-tooltip"></div>

**Tooltip**　起点に短いヒントを添える

![書名の入力欄を指す吹き出し](../../assets/elements/Tooltip.png)

<details>
<summary>Tooltip の記述例</summary>

```markdown markvspec-skip reason=requires-elements-context
### E-Tooltip Tooltip

- anchor: E-Input
- text: 一部でも可
```

</details>

<div id="sample-popover"></div>

**Popover**　起点の近くに補足領域を置く

![入力欄を起点とする検索方法の説明](../../assets/elements/Popover.png)

<details>
<summary>Popover の記述例</summary>

```markdown markvspec-skip reason=requires-elements-context
### E-Popover Popover

- anchor: E-Input
- text: 著者名でも検索できます
```

</details>

<div id="gallery-content"></div>

### 文字・画像・一覧を表示する

Image は代替文と参照先を表示し、Icon は記号名を文字で示します。実際の写真やアイコンの絵柄は確認できません。

<div id="sample-heading"></div>

**Heading**　見出しを置く

![第2階層の予約状況見出し](../../assets/elements/Heading.png)

<details>
<summary>Heading の記述例</summary>

```markdown markvspec-fragment section=elements
### E-Heading Heading

- level: 2
- text: 予約状況
```

</details>

<div id="sample-paragraph"></div>

**Paragraph**　説明文を書く

![受け取り期限を伝える文章](../../assets/elements/Paragraph.png)

<details>
<summary>Paragraph の記述例</summary>

```markdown markvspec-fragment section=elements
### E-Paragraph Paragraph

- text: 一週間以内にお越しください。
```

</details>

<div id="sample-text"></div>

**Text**　短い値を置く

![受取館を表す本館の文字](../../assets/elements/Text.png)

<details>
<summary>Text の記述例</summary>

```markdown markvspec-fragment section=elements
### E-Text Text

- text: 本館
```

</details>

<div id="sample-image"></div>

**Image**　画像の内容と参照先を示す

![表紙の代替文とファイル名](../../assets/elements/Image.png)

<details>
<summary>Image の記述例</summary>

```markdown markvspec-fragment section=elements
### E-Image Image

- src: cover.png
- alt: 本の表紙
```

</details>

<div id="sample-icon"></div>

**Icon**　記号を名前で指定する

![記号名 book が文字で表示される](../../assets/elements/Icon.png)

<details>
<summary>Icon の記述例</summary>

```markdown markvspec-fragment section=elements
### E-Icon Icon

- name: book
```

</details>

<div id="sample-divider"></div>

**Divider**　まとまりを区切る

![予約詳細の区切り線](../../assets/elements/Divider.png)

<details>
<summary>Divider の記述例</summary>

```markdown markvspec-fragment section=elements
### E-Divider Divider

- label: 予約詳細
```

</details>

<div id="sample-list"></div>

**List**　項目を順に並べる

![本館と分館の一覧](../../assets/elements/List.png)

<details>
<summary>List の記述例</summary>

```markdown markvspec-fragment section=elements
### E-List List

- items: 本館, 分館
```

</details>

<div id="sample-table"></div>

**Table**　列をそろえて比較する

![館と冊数の2列、本館は3冊](../../assets/elements/Table.png)

<details>
<summary>Table の記述例</summary>

```markdown markvspec-fragment section=elements
### E-Table Table

- source: data
- Columns:
  - name: 館
  - count: 冊数
- sample rows:
  - row:
    - name: 本館
    - count: 3
```

</details>

## 関連ページ

- [Sections](sections.md)
- [Actions](actions.md)
- [Validations](validations.md)
- [IDs](ids.md)
- [Source Kind Metadata](../../../examples/showcase/source-kind-metadata.html)
