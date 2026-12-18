# 項目を追加し、表示する値を指定する

手元の画面に新しい欄を足すなら、[日付欄の追加例](screen.md#利用開始日を加える)で配置と定義の両方に書く行を確認します。別の部品なら[図と記述例](gallery.md)から型を選んでください。

ここからは既存の欄の値を変えた後、[選んだ値の確認欄を追加します](#選んだ値をもう一度見せる)。[申込フォーム](screen.md)の `apply.vspec.md` を開きます。すでに[二つの配置](layout.md)を作った場合は、両方の `L-Form` の `Items` に追加し、料金の内訳の配置も幅ごとに置きます。ここでは入力済みのメールアドレス、選んだプランの確認表示、料金表を加えます。別の型を探している場合は、[要素の見た目と宣言](gallery.md)から選び、[使える属性](../reference/elements.md#common-properties)を確認できます。

## 空欄と入力済みを区別する

`## Elements` の `### E-Email Input` から次の要素の直前までを置き換えます。

```markdown markvspec-skip reason=requires-cross-section-context
### E-Email Input

- type: email
- placeholder: user@example.com
- initial value: hana@example.jp
- width: long
```

図に `hana@example.jp` が入ります。`initial value` の行を消すと、空欄に入力例 `user@example.com` が薄く見えます。`placeholder` は値として送る内容には含めません。欄の外にも常に残す「メールアドレス」は配置の `"メールアドレス": E-Email` で指定します。

## 入力欄の幅

メール欄の `- width: long` を `- width: short` に変え、広い画面で欄が短くなることを確かめます。幅を変えても入力できる文字数は変わりません。

`width` は `short`、`medium`、`long`、`full` の四段階です。図では順に 120、220、360 ピクセルを上限とする幅、または親の利用可能な幅いっぱいになります。狭い親の中では差が見えないことがあります。省略すると型と配置に応じた幅になります。

指定できるのは `Input`、`Textarea`、`Select`、`MultiSelect`、`DateInput`、`DatePicker`、`TimeInput`、`NumberInput`、`FileInput`、`FileUpload` です。ボタンの大きさは `size` に `small`、`medium`、`large` を指定できます。主要な操作を示すには `variant: primary` を使います。

`Input` に `width: 240px` と書くと値が未対応という警告が出ます。`Button` に `width: medium` と書いた場合は、ボタンに幅の指定がないため、拡張項目として情報が出ます。どちらも図の幅は変わりません。

<div id="入力内容に合わせる"></div>

## 入力内容に合わせて型と制約を選ぶ

| 入力内容 | 型 | 指定例と確認点 |
| --- | --- | --- |
| 一行の文字列 | `Input` | `type` を省略すると `text`。メールなら `email`、伏せ字なら `password`、検索語なら `search` |
| 備考 | `Textarea` | `rows: 5` で五行分。省略時は三行 |
| 日と時刻 | `DateInput`、`DatePicker`、`TimeInput` | 日は `2027-04-01`、時刻は `09:30` の形で `initial value`、`min`、`max` を書く。日付の二型は図では同じ日付入力欄 |
| 人数 | `NumberInput` | `min: 1`、`max: 50`、`step: 1` を別々の行に書く |
| 添付 | `FileInput`、`FileUpload` | `accept: .pdf,.png`、複数なら値を付けず `- multiple`。両方とも図はファイル選択欄。補足を `hint` で示す |

`Input` 直下の `type: email` は図の入力欄の種類を決めます。入力仕様表の制約として形式を残すには、`input rule:` の下にも一段下げて `- type: email` を書きます。入力形式や範囲を書いた後に、どの違反でどの文を返すかも伝えるなら[入力の検証](checks.md)を定義します。

## 選択肢と初期選択を合わせる

`E-Plan` の `initial value: 標準` を `initial value: 法人` に変えます。`options` の行は動かさず「法人」が選ばれていれば成功です。初期値は候補の表示名に合わせます。表記違いは検証で警告されます。

- 一択で省スペースなら `Select`、全候補を見せるなら `RadioGroup` です。選択の指定を省くと、通常の選択欄では先頭候補が見えても、ラジオボタンには選択印が付きません。
- 複数なら `MultiSelect` または `CheckboxGroup` にして、`initial value: メール, 郵送` のように半角カンマで区切ります。`MultiSelect` は図で二〜五行分の一覧になります。
- 単独の同意欄なら `Checkbox`、オン・オフの切り替えなら `Switch` にします。`label` に説明を書き、初めからオンなら `- checked` または `- initial value: true` を使います。オフに戻すときは `checked` も取り除きます。

## 選んだ値をもう一度見せる

`Items` のボタンの前に `- E-Summary` を入れ、`Elements` の末尾に次を加えます。

```markdown markvspec-skip reason=requires-cross-section-context
### E-Summary Text

- source: element
- value: E-Plan.value
- format: お試し -> 無料体験, 標準 -> 個人契約, 法人 -> 法人契約
```

プレビューの選択欄を操作する代わりに、原文の初期値を変えて図を更新します。先ほどの初期値なら「法人契約」です。原文の `E-Plan` を「標準」に戻すと「個人契約」になります。`format` を外せば元の値です。`2027-04-01` のような値なら `format: date yyyy/MM/dd` で `2027/04/01` に変えられます。参照先は実在する要素の `.value` にします。自分自身に戻る参照は避けます。

### 値の出どころを伝える

| 伝えたいこと | 書き方 |
| --- | --- |
| 常に同じ説明を出す | `Paragraph` の `text` に直接書く。固定文なら `source: fixed` は省略可 |
| 短い値を表示する | `Text` の `value` に書く。ほかの項目から取るなら上の `source: element` |
| 取得した値の見本を出す | `source: data` と `sample: 田中 花`。複数の例は[シナリオ](views.md)で切り替える |
| 参照先の値を使う | `value: ${model.会員.氏名}` など、[表示式](views.md)を属性の値全体に書く |
| 由来を区別する | 翻訳文は `i18n`、経路は `route`、素材は `asset`、外部は `external`、計算結果は `computed` を `source` に書く |

[氏名欄の例](../../../examples/editor/decisions.html)の `E-Name` は、`label: ${model.profile.caption}` で項目名を、`value: ${model.profile.name}` で氏名を受け取ります。「氏名」を「契約者名」にするなら、変更するのは `caption` の中身です。

要素直下の `source` は種類です。式をそこに書くと警告されます。一つの要素で文言と値の由来を分けたいときは、各属性の下に一段下げて記録します。次の例では `kind` と同じ深さにある `source` で、読者に値の参照元を伝えます。

```markdown markvspec-skip reason=requires-cross-section-context
### E-Member Text

- label: 契約者
  - kind: i18n
- value: 田中 花
  - kind: data
  - source: ${data.member.name}
```

## 料金表に二行入れる

`Items` に `- E-Fees` を加え、`Elements` の末尾に次を追加します。

```markdown markvspec-skip reason=requires-cross-section-context
### E-Fees Table

- label: 月額料金
- source: data
- Columns:
  - plan: プラン
  - fee: 月額
    sortable: true
    sort: asc
- sample rows:
  - row:
    - plan: お試し
    - fee: 0 円
  - row:
    - plan: 標準
    - fee: 980 円
```

「月額」の下に 0 円と 980 円が並び、見出しに上矢印が付きます。`sortable` は並べ替えの可否（`true`、`false`）、`sort` は向き（`asc`、`desc`）です。矢印を変えても行は自動で並び替わらないので、見本の順序もそろえます。

セルが空なら `Columns` の左側のキーと各 `row` のキーを照合します。表に行がないことを示すには `sample rows: []` とし、配下の行を消します。図には `(no data)` と出ます。列の対応が不要なら `List` を使います。固定の列挙は `items: お試し, 標準, 法人`、取得結果なら同じ `sample rows` が使えます。一行に複数の値があると ` / ` でつながります。

## 開閉する領域を置く

料金表を開いたときだけ見せるには、親の `- E-Fees` を `- E-Details` に変更します。対象の `Layout` の末尾に次を置きます。

```markdown markvspec-skip reason=requires-cross-section-context
### L-Prices 料金の内訳

- stack

#### Items

- E-Fees
```

`Elements` に次を追加します。`open: true` を `open: false` に変えて表が隠れることを確認します。

```markdown markvspec-skip reason=requires-cross-section-context
### E-Details Disclosure

- label: 料金を見る
- panel: L-Prices
- open: true
```

`L-Prices` は通常の `Items` から外しておきます。両方に置くと通常の配置が優先され、中に展開されません。

| 型 | どれが開くか |
| --- | --- |
| `Tabs` | `items` の各候補に `panel` と必要に応じて `active when`。条件が合う最初の候補、`active` で指定した候補名、先頭の順 |
| `Accordion` | 候補ごとに `panel` と `open when`。条件が合う最初の候補、次に `open` で指定した候補名。両方なければ閉じる |
| `Disclosure`、`ActionMenu` | `open: true` または `open when` が成立すると開く。条件で閉じたいなら常時開く指定を外す。メニューは候補ごとに `action` と `disabled when` を書ける |

## 通知や補足を見せる

操作の優先度は `variant`、注意や危険などの意味は `tone` で伝えます。例えば「契約を解除する」が主要な操作なら `variant: primary` とし、取り消せないことを警告する案内に `tone: danger` を付けます。どちらも省略すると優先度や意味は未指定です。実際の色はデザイン側で決めます。[指定できる値と省略時の表示](../reference/elements.md#element-emphasis)も確認できます。

- `Dialog` は `title`、`content`、`actions: E-Cancel, E-Confirm` で構成します。ボタンはそれぞれ `Elements` で定義します。
- `Banner` は `text` と `tone` で伝えます。短い通知の `Toast` は `message` を使い、`placement` は `top-right`（既定）、`top-left`、`bottom-right`、`bottom-left`、`top`、`bottom`、`duration` は `short`、`medium`（既定）、`long`、`manual` です。図では通知文を確認でき、消えるまでの時間は仕様の値で読み取ります。
- `Tooltip` と `Popover` には `anchor: E-Plan` のように既存の要素を指定します。図に基準点と `placement`（省略時 `auto`）が表示されます。`Image` は代替文と参照先、`Icon` は名前が示されます。

状態に応じて通知を見せるには[表示条件を指定します](views.md#表示条件を読む)。[応答ごとに案内を変える例](response.md#応答の条件を重ならないようにする)では、タイムアウト時は `visible when` で `E-Unconfirmed` を見せ、エラー応答時は `display` で `E-SubmitError` の表示先を指定します。

空の料金表と明細のある料金表を比べるには、別の確認画面を作る[状態とシナリオの使い分け](views.md)に進みます。
