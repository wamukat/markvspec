# 要素の型と属性（Elements）

<!-- markvspec-coverage:reference.page.elements -->

`## Elements` は画面上の項目を定義する節です。見出しに ID と種類を書き、箇条書きに表示内容や操作を指定します。

| 決めたいこと | 記法と参照先 |
| --- | --- |
| 目的に合う部品の見た目と記述例 | [部品ギャラリー（35種類）](../manual/gallery.md) |
| ボタン名や入力欄の値 | [`label`、`text`、`value` の違い](#textlabelvalue) |
| 質問ごとに単一選択と複数選択を切り替える方法 | [ChoiceGroup](#choice-group) |
| 表示するデータの取得元 | [`source` の分類](#element-source-metadata)と[表示参照](#表示参照) |
| VS Code のプレビューで入力欄の値や表示条件を調べる方法 | [入力値の優先順と表示条件の確認](#入力値の優先順と表示条件の確認) |
| 項目の種類と指定できる属性 | [要素の種類](#common-types)と[共通プロパティ](#common-properties) |
| メール欄の形式と検証 | [Input の二つの type](#input-type) |
| 操作の優先度、通知の意味、ボタンの大きさ | [要素の強調と省略時の表示](#element-emphasis) |
| 複数行の高さと数値の刻み | [`rows` と `step`](#rows-step) |
| 編集できない項目 | [読み取り専用と操作の無効化](#readonly) |
| 表示や操作が可能な状態 | [複数の状態で無効にする例](#disabled-states)、[状態](../manual/views.md)と[配置による条件](../manual/layout.md) |

たとえば `authenticating` という状態を定義したら、認証中だけ進捗を表示する要素に `- visible when: authenticating` と書きます。ボタンを表示したまま認証中だけ押せなくするには、そのボタンに `- disabled when: authenticating` と書きます。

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

選択肢は `- options:` の下に一段下げて並べます。[単一選択・複数選択の記述例](../manual/gallery.md#単一選択複数選択とオンオフ)で、選択肢と初期値の指定を見比べられます。

表には[共通属性](#common-properties)に加えて使えるキーを示します。— は型固有の追加がないことを示します。[入力幅](#width)と[選択・開閉などの専用型](#other-showcase-types)も参照してください。

| 型 | 用途 | 型別の属性 |
| --- | --- | --- |
| [`Heading`](../manual/gallery.md#part-heading) | 画面や節の見出し。`level: 1..6` を必ず併用します。 | `level` |
| [`Paragraph`](../manual/gallery.md#part-paragraph) | 説明などの長い文章。 | — |
| [`Text`](../manual/gallery.md#part-text) | 短いラベルや値、補足表示。 | — |
| [`Input`](../manual/gallery.md#part-input) | テキスト、メールアドレス、パスワード、検索語などの入力。 | `type`, `placeholder`, `width` |
| [`Button`](../manual/gallery.md#part-button) | 操作を開始するボタン。 | `size` |
| [`Link`](../manual/gallery.md#part-link) | 別画面や外部 URL への移動。 | `href` |
| [`Image`](../manual/gallery.md#part-image) | 意味を持つ画像やプロフィール写真。 | `src`, `alt` |
| [`List`](../manual/gallery.md#part-list) | 繰り返し項目やメニュー。 | `items`, `sample rows` |
| [`Spinner`](../manual/gallery.md#part-spinner) | 読み込み中であることを示す表示。 | — |
| [`Banner`](../manual/gallery.md#part-banner) | ページや節全体に出すエラー、警告、成功通知、お知らせ。 | — |
| [`Badge`](../manual/gallery.md#part-badge) | 状態、役割、分類を示す短いラベル。 | — |
| [`Table`](../manual/gallery.md#part-table) | 行と列を持つ一覧。 | `Columns`、`sample rows` |
| [`Select`](../manual/gallery.md#part-select) | 選択肢から1つ選ぶ入力。 | `width`、`options` |
| [`Dialog`](../manual/gallery.md#part-dialog) | 操作を中断して確認を求めるダイアログ。 | `title`, `content`, `actions` |
| [`Toast`](../manual/gallery.md#part-toast) | 操作後に一時的に出す通知。 | `placement`, `duration` |
| [`Tabs`](../manual/gallery.md#part-tabs) | 同じ画面内で1つずつ切り替えて表示するパネル。 | `active`, `items` |
| [`ActionMenu`](../manual/gallery.md#part-actionmenu) | 行や項目に応じた操作のメニュー。 | `open`, `open when`, `placement`, `items` |

<div id="input-type"></div>

<div id="入力欄の種類"></div>

### Input 直下の type と input rule の type の違い

`Input` 直下の `type` は HTML の入力欄の種類です。省略すると `text` になります。例えばメールは `email`、パスワードは `password`、検索語は `search` です。出力した HTML の状態ビューで入力欄を調べると、`type="email"` のように確認できます。未知の文字列もそのまま HTML に渡るため、警告の有無だけでは誤記を判別できません。

上の `E-EmailInput` では、`input rule` の下にも `type: email` があります。こちらは入力仕様表の制約です。この行だけを変えても図の入力欄の種類は変わりません。形式違反で送信を止めるには、[検証と操作の分岐](../manual/checks.md#送信前に形式を確かめる)も指定します。

<div id="element-emphasis"></div>

### 要素の強調と省略時の表示

要素の直下に指定します。例えば、主な操作で取り消せない処理を行うボタンには、`- variant: primary` と `- tone: danger` を別々の行に書けます。

| 属性 | 指定できる値 | 省略時 |
| --- | --- | --- |
| 優先度 `variant` | `primary`、`secondary`、`tertiary` | 優先度は未指定 |
| 意味 `tone` | `neutral`、`info`、`success`、`warning`、`danger` | 意味は未指定 |
| `Button` の `size` | `small`、`medium`、`large` | 図の標準のボタン。サイズの指定は付きません |
| `Toast` の `placement` | `top-right`、`top-left`、`bottom-right`、`bottom-left`、`top`、`bottom` | `top-right` |
| `Toast` の `duration` | `short`、`medium`、`long`、`manual` | `medium` |

`variant` と `tone` は独立しています。プレビューでは `primary` のボタンは濃い背景で強調されます。`secondary` と `tertiary`、`neutral` と未指定は見た目だけでは区別できないため、原文を確認します。この二つの属性の値は候補外でも警告されません。`Button` の `size` と `Toast` の `placement`、`duration` は一覧にない文字列を指定すると警告が出ます。

<div id="その他の-showcase-type"></div>

<div id="other-showcase-types"></div>

<div id="その他の作例で使う型"></div>

### 選択欄や日付欄などの型

用途を区別したい場合に使います。例えば日付の手入力と選択は型で区別しますが、両者の属性は同じです。プレビューではどちらも HTML の日付入力欄になります。

| 型 | 用途 | 型別の属性 |
| --- | --- | --- |
| [`Checkbox`](../manual/gallery.md#part-checkbox) | 単独の同意欄 | `checked` |
| [`CheckboxGroup`](../manual/gallery.md#part-checkboxgroup) | 複数の候補を一覧で選択 | `name`、`options` |
| [`ChoiceGroup`](../manual/gallery.md#part-choicegroup) | 行に応じて選択方式を変えるグループ | `name`、`multiple when`、`options` |
| [`RadioGroup`](../manual/gallery.md#part-radiogroup) | 一覧から一つだけ選択 | `name`、`options` |
| [`Switch`](../manual/gallery.md#part-switch) | 設定のオン・オフ | `checked` |
| [`Textarea`](../manual/gallery.md#part-textarea) | 複数行の入力 | `placeholder`, `rows`, `width` |
| [`NumberInput`](../manual/gallery.md#part-numberinput) | 範囲や刻みのある数値 | `min`, `max`, `step`, `placeholder`, `width` |
| [`DateInput`](../manual/gallery.md#part-dateinput) | 日付を直接入力 | `min`, `max`, `placeholder`, `width` |
| [`DatePicker`](../manual/gallery.md#part-datepicker) | 日付を選択 | `min`, `max`, `placeholder`, `width` |
| [`TimeInput`](../manual/gallery.md#part-timeinput) | 時刻を入力 | `min`, `max`, `placeholder`, `width` |
| [`MultiSelect`](../manual/gallery.md#part-multiselect) | 選択欄で複数選択 | `width`、`options` |
| [`FileInput`](../manual/gallery.md#part-fileinput) | ファイルを選択 | `accept`, `multiple`, `width` |
| [`FileUpload`](../manual/gallery.md#part-fileupload) | アップロード用の入力欄 | `accept`, `multiple`, `width` |
| [`Accordion`](../manual/gallery.md#part-accordion) | 複数の折りたたみ項目 | `open`, `items` |
| [`Disclosure`](../manual/gallery.md#part-disclosure) | 一つの詳細領域を開閉 | `open`, `open when`, `panel` |
| [`Popover`](../manual/gallery.md#part-popover) | 起点の近くに補足領域を表示 | `anchor`, `placement` |
| [`Tooltip`](../manual/gallery.md#part-tooltip) | 起点の短い補足 | `anchor`, `placement` |
| [`Icon`](../manual/gallery.md#part-icon) | 記号で意味を伝える | `name` |
| [`Divider`](../manual/gallery.md#part-divider) | 内容の区切り | — |

<div id="choice-group"></div>

### 質問ごとに選択方式と候補を変える

レイアウトの反復内で、行によって単一選択と複数選択を切り替える場合は `ChoiceGroup` を使います。方式を固定する場合は従来どおり `RadioGroup` または `CheckboxGroup` を使います。

```markdown markvspec-skip reason=requires-cross-section-context
### E-Answer ChoiceGroup

- multiple when: ${row.multiSelect}
- options:
  - src: ${row.answerOptions}
  - label: answerContent
  - value: answerId
  - selected: defaultSelected
```

`multiple when` は必須です。真は複数、偽は単一です。値が不明なら方式は未評価です。`options.src` は現在の質問行から候補列を読みます。`label`、`value`、`selected` は候補1件の属性名で、`${row...}` は質問の値を指します。候補は ID で識別します。同じ名前の別 ID や別の質問に現れる同じ ID を使えます。同じ質問の ID の重複や、単一選択に複数の選択済み候補を与えると診断されます。

同じ質問の単一選択だけが排他です。候補の `selected` に偽を渡すと未選択を示します。属性や値が未提示の場合は選択初期値が未評価です。候補が0件の場合は仮の候補を表示しません。[反復する配置](layout.md#repeat-layout)に置き、[シナリオの行](sections.md#repeat-scenario-rows)で方式と候補を試します。

`E-Answer.value` は、その質問で選んだ候補の ID の一覧です。[質問票の回答の復元](../../../examples/08-contracts/repeated-question-errors-ja.vspec.md)では、同じ「体育館」と表示される2件を `C1` と `C2` の ID で区別します。選んだ ID や候補の詳細を送るには、[反復行の送信項目](actions.md#repeated-request-sources)を参照してください。

<div id="width"></div>

### 入力幅

表に `width` がある10型で使える目安は `short`、`medium`、`long`、`full` です。省略時の幅は型と親の配置で決まります。[検索欄の例](../../../examples/showcase/event-triggers.html)は `width: medium` です。

- `Input` に `width: 240px` を指定すると警告、`Button` に `width: medium` を指定すると拡張属性として情報診断が出ます。値はいずれも保持されますが、幅には反映されません。[寸法の制限](limitations.md#既存ファイルの入力幅を読み解く)も参照してください。

### 複数行の高さと数値の刻み

<div id="rows-step"></div>

- **Textarea** の `rows` には、表示したい行数を1以上の整数で書きます。`rows: 4` なら HTML に `rows="4"` が付きます。入力できる行数の上限ではありません。小さな値では最小の高さが優先され、見た目が変わらないことがあります。
- **NumberInput** の `step` には、刻み幅を正の数で書きます。例えば `min: 0`、`max: 5`、`step: 0.5` なら、0、0.5、1、1.5 と増える値を想定しています。刻みを指定しない HTML の数値欄では既定の刻みは1です。任意の小数を許すには `step: any` と書けます。

| 指定 | プレビューと HTML での扱い |
| --- | --- |
| `rows` を省略、または `0`、`-1`、`abc` | 3行に戻ります。 |
| `rows: 2.6`、`rows: 6abc` | 先頭の整数だけを使うため、それぞれ2行、6行になります。 |
| `step: 0`、`step: -1`、`step: abc` | そのまま HTML 属性に残ります。ブラウザーでは有効な刻みになりません。 |

いずれの誤指定も値に対する警告は出ません。上限の数値も MarkVSpec では検査しません。送信前に許容範囲を判定する処理は[検証](validations.md)に書きます。

**HTML で属性を確かめたいとき**　[完成した原文](../../../docs-site/public/manual-files/parts.vspec.md)を `parts.vspec.md` として保存します。[入力欄の見本](../manual/gallery.md#情報を入力する)で対象の部品を確認し、[VS Code で通常形式の HTML を出力](../manual/editor.md#読みやすく整えて渡す)します。ブラウザーで状態別ビューの `ready` を開き、開発者ツールで `textarea` の `rows="3"` と `input type="number"` の `step="1"` を確認します。PDF の見た目から刻みは判別できません。

**CLI で HTML を用意する場合**　[検証](cli.md#検証)してから [HTML を出力](cli.md#html-出力)します。

### 組み込み以外の型と属性

未知の型には警告が出ます。例えば `### E-Help Widget` に `- label: ヘルプ` だけを指定して配置すると、プレビューには「ヘルプ」という文字が出ます。`Widget` 専用の部品や動作は用意されません。

[Grammar の診断と出力](grammar.md#structured-item-classification)で、出力に残る拡張属性と原文だけに残る記述を区別できます。

<div id="common-properties"></div>

### 共通の属性

要素に `action: A-Save` などの操作を割り当てると、`action event` で[起動のタイミング](../manual/actions.md#どの操作から始めるか)を選べます。`click`、`change`、`focus`、`blur`、`submit`、`open`、`close` のいずれかです。省略すると `custom:Form` は `submit`、他の要素は `click` です。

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

<div id="readonly"></div>

### 読み取り専用と操作の無効化

- **値を見せるだけの入力欄**　`### E-EmailInput Input` の下に `- readonly: true` を加えます。設計書の入力仕様で、この欄の制約に「読み取り専用」（英語では `read-only`）と載ります。画面図の入力欄には HTML の `readonly` 属性が付かないため、図だけで判定できません。
- **一時的に操作を止める欄**　`- disabled when: submitting` を使います。送信中と通常時の図で操作可否を比較できます。ボタンも止めるときは[共通の親に条件を指定](../manual/layout.md#親だけに条件を書く)します。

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

<div id="表示内容仕様"></div>

### 「表示内容仕様」の表から原文を探す

「表示内容仕様」から編集箇所に戻るときは、マーカーと ID で要素見出しを探します。

- **表示箇所・表示内容**　`label`、`text`、`value` などの属性名とその値を照合します。一つの要素でも表示箇所ごとに行が分かれます。
- **書式・取得元**　`format` と、各値の `kind`・`source` を確認します。省略時の判定順は[表示参照](#表示参照)を参照してください。
- **条件**　要素の `visible when` や `hidden when` などと、親レイアウトの配置条件を確認します。

要素の `description` は画面要素サマリーの説明欄に出ます。要素の拡張属性は [PDF の属性表](output.md#attribute-tables)の対象外です。[要素の編集例](../manual/elements.md)に戻る。

<div id="element-source-metadata"></div>

### 表示する値の取得元

表示する値の取得元は、次の2か所で指定できます。プレビューや出力時の「表示内容仕様」で値の由来を確認するための情報です。実際に値を取得するコードは書きません。

- 要素全体で使う取得元の種類は `source` で指定します。各属性の `kind` や参照式などから取得元が決まらないときに使われます。[表示参照の優先順](#表示参照)も確認してください。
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

英語の [Source Kind Metadata](../../../examples/showcase/source-kind-metadata.html) では、**Display Content Spec** の `4`（`E-DisplayName`）に注目してください。`value` 行の `Content` 列には値の例 `Morgan Lee` と取得元 `${data.member.displayName}` が並びます。右の `Source` 列は `kind: data` の分類です。

![4 のラベルは i18n、値 Morgan Lee の取得元の分類は data](../../assets/walkthrough/ref-origin.png)

<div id="textlabelvalue"></div>

### 表示文・項目名・値の属性（text、label、value）

[Decisions](../../../examples/showcase/decisions.html) の名前欄では `label` が項目名、`value` が入力値です。項目名を固定する場合は `label: Name`、データから取る場合は `label: ${model.profile.caption}` と書きます。入力値の指定はどちらも `value: ${model.profile.name}` です。入力条件とエラー文は[検証](validations.md)を参照してください。

この3つは用途を分けます。

- `text` は読み取り専用の文言です。新しく書く `Heading`、`Paragraph`、`Text`、`Banner`、
  `Toast` ではこれを使います。
- `label` は操作部品やリンクの表示名です。`Button`、`Input`、`Select`、`Checkbox`、
  `RadioGroup`、`Switch`、`Link` で使います。
- `value` は入力欄の現在値、結び付けるデータの名前、または値の例です。表示名とは区別します。`Input` の初期値には `initial value` を使います。[編集値や表示式との優先順](#入力値の優先順と表示条件の確認)も確認してください。

新しい見出しには `level` と `text` を指定します。[Hello Screen](../../../examples/showcase/hello-screen.html) のように `Heading` にすでに `label` がある場合は、その値を書き換えます。`text` も指定すると `label` が優先されるため、`text` に切り替えるときは `label` を置き換えてください。

[通知の作例にある `E-SavedToast`](../../../examples/showcase/toast-feedback.html)のように既存の `Toast` に空でない `message` がある場合は、その値が `text` より優先されます。通知を変更するときは `message` の値を直すか、その行を `text` に置き換えます。

<div id="message-type"></div>

### Message の代わりに使う型

`Message` だけではプレビューで表示方法を判断できません。新しい仕様書では用途に合わせて型を選びます。

- ページやフォーム全体への通知は `Banner`。
- 文中の短いメッセージは `Text`。
- 長めの説明文は `Paragraph`。
- 操作後の一時的な通知は `Toast`。

## 表示参照

VS Code のプレビューで値を調べるには、まず[入力値の優先順と表示条件](#入力値の優先順と表示条件の確認)を確認します。値を指定して試す方法は、この節の末尾にまとめています。

入力・選択値は `value`、読み取り専用文は `text`、コントロール名は `label` で指定します。[Decisions の作例](../../../examples/showcase/decisions.html)では、氏名をモデルから、案内文を業務ルールの結果から参照します。

```markdown markvspec-skip reason=requires-cross-section-context
### E-Name Input

- label: Name
  - kind: i18n
- value: ${model.profile.name}
- sample: Example only

### E-Notice Text

- text: ${rule.notice}
```

ラベルにも `${model.profile.caption}` のような参照式を書けます。

### 入力値の優先順と表示条件の確認

`Input` に参照式を書いたときは、次の順で表示する値が決まります。

1. 編集値が渡されていれば、その値を表示します。空文字も編集値なので、参照元に氏名があっても欄は空になります。参照元と `label` はそのままです。
2. 編集値がなければ、`value` の参照結果を表示します。
3. 参照が未評価で `initial value` があれば、初期値を表示します。

表示できる値がなければ、図に `[not evaluated in preview]` が出ます。シナリオの見本や `sample` で参照式を置き換えることはできません。初期値が見えていても、VS Code のプレビューの **Display references** 表で `E-Name.value` のように要素 ID と属性を探すと、参照式と未評価の理由を確認できます。

要素が図に出ないときは、要素と親レイアウトの両方で、表示条件の `visible when` と非表示条件の `hidden when` を確認します。通常のワイヤーフレームと状態別仕様では両方の `${rule.*}` 表示条件を判定し、値が足りないなどの理由で判定できない条件は未評価として残します。

`${view.*}` は宣言した [View Context](./sections.md#view-context) の値を参照します。VS Code の **Display references** 表では、`default` という名前のサンプルにその項目があれば、その値と由来（`sample`）を表示します。なければ宣言の既定値（`default`）を使います。状態別の図で別のサンプルを使っている場合は、そのシナリオの `view` も確認してください。

### 表示内容仕様で参照元を確認する

「表示内容仕様」での取得元は、属性の `kind`、`rule` 参照の `computed`、`model`・`view` 参照の `data`、データ値に添えた固定ラベルの `fixed`、要素の `source` の順に判別します。固定文の既定は `fixed` です。外部式の由来は明示してください。`src` 内の `view` や `data` は外部仕様の記述です。`input` と `entry` の値は表示用の参照には持ち出せません。

### CLI の `evaluate` で表示に使う値を試す

値を指定して評価結果を確認するには、[CLI の `evaluate`](./cli.md#評価) に画面の Markdown 仕様書と別の JSON ファイルを渡します。JSON の `model`、`rule`、`view` に確認したい時点の値を指定し、端末で評価結果を読みます。

宣言済みの項目に JSON の `view` で値を渡すと、サンプルや宣言の既定値よりも優先されます。出力の `display` で該当する参照の `origin` が `supplied` になっていることを確認します。

#### 参照した氏名を空欄に編集した場合

[Decisions の氏名欄](../../../examples/showcase/decisions.html)で、元の値が `Alice`、編集後が空欄の場合を考えます。JSON の `edits` には要素 ID をキーにして、編集後の文字列を直接書きます。

```json
{"model":{"profile":{"name":"Alice","caption":"氏名"}},"edits":{"E-Name":""}}
```

出力の `display` で `id` が `E-Name`、`property` が `value` の行を見ます。`result.value` は参照元の `"Alice"`、同じ行の `edit` は `""` です。未編集の例に戻すには `edits` から `E-Name` を外します。

### 描画 API 専用の `snapshot`

描画 API を直接使う場合は、`snapshot` オプションで描画時の値を渡します。仕様書の属性、VS Code のプレビュー、CLI の HTML・PDF 出力では指定できません。

<div id="小さな例"></div>

## 段落とリンクの記述例

```markdown markvspec-fragment section=screen
## Elements

### E-ErrorMessage Paragraph

- text: Email or password is incorrect.
- tone: danger

### E-CreateAccount Link

- label: Create account
- href: /signup
```

<div id="注意点"></div>

## 見出しの型、色指定の制限、ボタンからの操作参照

- 見出しは `H1` や `H2` ではなく、`Heading` と `level: 1..6` で書きます。
- `variant` は優先度を表します。色名は指定できません。
- `tone` は警告などの意味を表します。色の値は指定できません。
- CSS クラス、幅や高さの実寸、色の値は書きません。
- ボタンを押したときの処理は `## Actions` に書き、ボタンの `action: A-*` から参照します。
- `Text` は短い表示、`Paragraph` は文として読む説明に使います。

## 関連ページ

- [要素を配置する（Layout の Items）](layout.md#items)
- [Sections](sections.md)
- [Actions](actions.md)
- [Validations](validations.md)
- [IDs](ids.md)
- [Source Kind Metadata](../../../examples/showcase/source-kind-metadata.html)
