# 部品ギャラリー

候補を見比べて一つ選ぶなら **RadioGroup**、場所を節約するなら **Select** を使います。質問によって単一選択と複数選択が変わる場合は、[ChoiceGroup の作例](#part-choicegroup)を開いてください。

以下の図で35種類の部品の見た目を確認できます。使いたい部品の「記述例」を開いてください。宣言は `## Elements` へ、先頭の `E-` から始まる ID は [配置先の Items](layout.md) へ書きます。図にある35種類の部品を一つの[仕様ファイル](../../../docs-site/public/manual-files/parts.vspec.md)に集めました。

図はこのファイルの `desktop`、`ready` の表示例です。マーカーを隠し、プレビューの大きさに合わせています。幅に収まらない図は縮小されます。図を押すと画像が拡大します。図の中では選択を変更できません。RadioGroup の「月払い」と Select の「年払い」は、この作例の初期値です。図の下の「記述例」を開き、`initial value` と照合してください。

例えば [Select の記述例](#part-select)を[申込フォーム](screen.md)に追加するには、`### E-Select Select` から最後の選択肢までを `## Elements` の末尾に貼り付けます。`L-Form` の `#### Items` で `- E-Apply` の前に `- "支払方法": E-Select` を加えます。プレビューでボタンの上に「年払い」の選択欄が出たら成功です。

参照先も一緒に用意します。たとえば Tabs の `L-Plan` と `L-Pay` は、表示する内容を置く配置です。[開閉する領域の例](elements.md#開閉する領域を置く)と同様に、使う画面幅ごとに定義します。既存の配置や操作を使う場合は、見本の ID を自分の画面の ID に置き換えます。

[型と属性のリファレンス](../reference/elements.md)　[値と制約を調べる](elements.md)　[操作を定義する](actions.md)

<div id="候補を選ぶ"></div>

## 単一選択・複数選択とオン・オフ

一つ選ぶ場合は、すべて見せるか、選んだ値だけを小さく置くかで決めます。複数回答に上限があれば、たとえば `### E-CheckboxGroup CheckboxGroup` の下に `- description: 通知先は二つまで選択できます。` と書き、項目表で確認します。この説明だけでは選択数は制限されません。

<div id="part-choicegroup"></div>

質問ごとに単一選択と複数選択が変わる場合は [ChoiceGroup](../reference/elements.md#choice-group) を使います。[質問と興味項目の作例](../../../examples/08-contracts/repeated-questions-ja.vspec.md)で、質問ごとの候補と選択方式を確認できます。

<div id="part-radiogroup" class="gallery-item">

**RadioGroup**
同時に見比べて一つ選ぶ

![RadioGroup の表示例。同時に見比べて一つ選ぶ](../../assets/manual/RadioGroup.png)

<details>
<summary>RadioGroup の記述例</summary>

```markdown markvspec-skip reason=requires-cross-section-context
### E-RadioGroup RadioGroup

- initial value: 月払い
- options:
  - 月払い
  - 年払い
```

</details>

</div>

<div id="part-select" class="gallery-item">

**Select**
閉じたときは一つの値だけを見せる

![Select の表示例。閉じたときは一つの値だけを見せる](../../assets/manual/Select.png)

<details>
<summary>Select の記述例</summary>

```markdown markvspec-skip reason=requires-cross-section-context
### E-Select Select

- initial value: 年払い
- options:
  - 月払い
  - 年払い
```

</details>

</div>

<div id="part-checkboxgroup" class="gallery-item">

**CheckboxGroup**
複数の通知先を個別に選ぶ

![CheckboxGroup の表示例。複数の通知先を個別に選ぶ](../../assets/manual/CheckboxGroup.png)

<details>
<summary>CheckboxGroup の記述例</summary>

```markdown markvspec-skip reason=requires-cross-section-context
### E-CheckboxGroup CheckboxGroup

- initial value: メール
- options:
  - メール
  - アプリ
```

</details>

</div>

<div id="part-multiselect" class="gallery-item">

**MultiSelect**
複数の候補をリストから選ぶ

![MultiSelect の表示例。複数の候補をリストから選ぶ](../../assets/manual/MultiSelect.png)

<details>
<summary>MultiSelect の記述例</summary>

```markdown markvspec-skip reason=requires-cross-section-context
### E-MultiSelect MultiSelect

- initial value: 入門
- options:
  - 入門
  - 応用
  - 実践
```

</details>

</div>

<div id="part-checkbox" class="gallery-item">

**Checkbox**
一つの同意を記録する

![Checkbox の表示例。一つの同意を記録する](../../assets/manual/Checkbox.png)

<details>
<summary>Checkbox の記述例</summary>

```markdown markvspec-skip reason=requires-cross-section-context
### E-Checkbox Checkbox

- label: 規約に同意する
```

</details>

</div>

<div id="part-switch" class="gallery-item">

**Switch**
機能のオンとオフを切り替える

![Switch の表示例。機能のオンとオフを切り替える](../../assets/manual/Switch.png)

<details>
<summary>Switch の記述例</summary>

```markdown markvspec-skip reason=requires-cross-section-context
### E-Switch Switch

- label: 自動更新
- initial value: true
```

</details>

</div>

## 情報を入力する

日付やファイルの型は、実装が違っても図では同じ形になることがあります。保存できる値や操作の違いは仕様表と説明に書きます。

<div id="part-input" class="gallery-item">

**Input**
一行で受け付ける

![Input の表示例。一行で受け付ける](../../assets/manual/Input.png)

<details>
<summary>Input の記述例</summary>

```markdown markvspec-skip reason=requires-cross-section-context
### E-Input Input

- type: email
- placeholder: name@example.com
```

</details>

</div>

<div id="part-textarea" class="gallery-item">

**Textarea**
複数行の文章を受け付ける

![Textarea の表示例。複数行の文章を受け付ける](../../assets/manual/Textarea.png)

<details>
<summary>Textarea の記述例</summary>

```markdown markvspec-skip reason=requires-cross-section-context
### E-Textarea Textarea

- rows: 3
- placeholder: ご要望
```

</details>

</div>

<div id="part-numberinput" class="gallery-item">

**NumberInput**
上下限と刻みを示す

![NumberInput の表示例。上下限と刻みを示す](../../assets/manual/NumberInput.png)

<details>
<summary>NumberInput の記述例</summary>

```markdown markvspec-skip reason=requires-cross-section-context
### E-NumberInput NumberInput

- min: 1
- max: 10
- step: 1
- initial value: 2
```

</details>

</div>

<div id="part-dateinput" class="gallery-item">

**DateInput**
日付の入力欄を置く

![DateInput の表示例。日付の入力欄を置く](../../assets/manual/DateInput.png)

<details>
<summary>DateInput の記述例</summary>

```markdown markvspec-skip reason=requires-cross-section-context
### E-DateInput DateInput

- min: 2026-01-01
- initial value: 2026-04-01
```

</details>

</div>

<div id="part-datepicker" class="gallery-item">

**DatePicker**
日付を選ぶ用途を伝える

![DatePicker の表示例。日付を選ぶ用途を伝える](../../assets/manual/DatePicker.png)

<details>
<summary>DatePicker の記述例</summary>

```markdown markvspec-skip reason=requires-cross-section-context
### E-DatePicker DatePicker

- initial value: 2026-04-01
```

</details>

</div>

<div id="part-timeinput" class="gallery-item">

**TimeInput**
時刻を指定する

![TimeInput の表示例。時刻を指定する](../../assets/manual/TimeInput.png)

<details>
<summary>TimeInput の記述例</summary>

```markdown markvspec-skip reason=requires-cross-section-context
### E-TimeInput TimeInput

- initial value: 09:30
```

</details>

</div>

<div id="part-fileinput" class="gallery-item">

**FileInput**
ファイルを選ぶ

![FileInput の表示例。ファイルを選ぶ](../../assets/manual/FileInput.png)

<details>
<summary>FileInput の記述例</summary>

```markdown markvspec-skip reason=requires-cross-section-context
### E-FileInput FileInput

- accept: .pdf
```

</details>

</div>

<div id="part-fileupload" class="gallery-item">

**FileUpload**
複数の添付を受け付ける

![FileUpload の表示例。複数の添付を受け付ける](../../assets/manual/FileUpload.png)

<details>
<summary>FileUpload の記述例</summary>

```markdown markvspec-skip reason=requires-cross-section-context
### E-FileUpload FileUpload

- accept: .png
- multiple
```

</details>

</div>

## 操作を始める

Button と ActionMenu の例は `A-Edit` を呼びます。Link で外部へ移る場合は移動先を直接書きます。

<div id="part-button" class="gallery-item">

**Button**
主な操作を一つ示す

![Button の表示例。主な操作を一つ示す](../../assets/manual/Button.png)

<details>
<summary>Button の記述例</summary>

```markdown markvspec-skip reason=requires-cross-section-context
### E-Button Button

- label: 申込内容を直す
- variant: primary
- action: A-Edit
```

</details>

</div>

<div id="part-link" class="gallery-item">

**Link**
別の説明を開く

![Link の表示例。別の説明を開く](../../assets/manual/Link.png)

<details>
<summary>Link の記述例</summary>

```markdown markvspec-skip reason=requires-cross-section-context
### E-Link Link

- label: 利用条件
- href: https://example.com/terms
```

</details>

</div>

<div id="part-actionmenu" class="gallery-item">

**ActionMenu**
操作の候補をまとめて見せる

![ActionMenu の表示例。操作の候補をまとめて見せる](../../assets/manual/ActionMenu.png)

<details>
<summary>ActionMenu の記述例</summary>

```markdown markvspec-skip reason=requires-cross-section-context
### E-ActionMenu ActionMenu

- label: 操作
- open when: ready
- items:
  - 編集
    - action: A-Edit
```

</details>

</div>

## 結果を伝える

入力を直す間も残す指摘には Banner、短時間だけ見せる完了通知には Toast を選びます。Banner の意味（`tone`）や Toast の位置（`placement`）と表示時間（`duration`）は[通知や補足を見せる](elements.md#通知や補足を見せる)で確認できます。図は表示時の見本です。消えるまでの時間やフォーカスの移動は実装で確かめます。

<div id="part-spinner" class="gallery-item">

**Spinner**
処理の途中であることを示す

![Spinner の表示例。処理の途中であることを示す](../../assets/manual/Spinner.png)

<details>
<summary>Spinner の記述例</summary>

```markdown markvspec-skip reason=requires-cross-section-context
### E-Spinner Spinner

- label: 送信中
```

</details>

</div>

<div id="part-banner" class="gallery-item gallery-wide">

**Banner**
修正が必要な案内を残す

![Banner の表示例。修正が必要な案内を残す](../../assets/manual/Banner.png)

<details>
<summary>Banner の記述例</summary>

```markdown markvspec-skip reason=requires-cross-section-context
### E-Banner Banner

- tone: warning
- text: メールを確認してください
```

</details>

</div>

<div id="part-toast" class="gallery-item">

**Toast**
一時的に保存結果を知らせる

![Toast の表示例。一時的に保存結果を知らせる](../../assets/manual/Toast.png)

<details>
<summary>Toast の記述例</summary>

```markdown markvspec-skip reason=requires-cross-section-context
### E-Toast Toast

- text: 保存しました
- duration: short
- placement: top-right
```

</details>

</div>

<div id="part-badge" class="gallery-item">

**Badge**
項目の横に短い状態を示す

![Badge の表示例。項目の横に短い状態を示す](../../assets/manual/Badge.png)

<details>
<summary>Badge の記述例</summary>

```markdown markvspec-skip reason=requires-cross-section-context
### E-Badge Badge

- text: 受付済み
- tone: success
```

</details>

</div>

<div id="part-dialog" class="gallery-item gallery-wide">

**Dialog**
判断を求める内容と操作をまとめる

![Dialog の表示例。判断を求める内容と操作をまとめる](../../assets/manual/Dialog.png)

<details>
<summary>Dialog の記述例</summary>

```markdown markvspec-skip reason=requires-cross-section-context
### E-Dialog Dialog

- title: 申込内容の確認
- content: 年払いで申し込みます。
- actions: E-Button
```

</details>

</div>

## 補足を開く・内容を切り替える

短い注釈の基準位置には `anchor` を、内容を切り替えるまとまりには `panel` を指定します。下の見本は `ready` の状態です。

<div id="part-tooltip" class="gallery-item">

**Tooltip**
入力欄の近くに短いヒントを出す

![Tooltip の表示例。入力欄の近くに短いヒントを出す](../../assets/manual/Tooltip.png)

<details>
<summary>Tooltip の記述例</summary>

```markdown markvspec-skip reason=requires-cross-section-context
### E-Tooltip Tooltip

- anchor: E-Input
- placement: top
- text: 連絡先を入力
```

</details>

</div>

<div id="part-popover" class="gallery-item">

**Popover**
ボタンの近くに補足を出す

![Popover の表示例。ボタンの近くに補足を出す](../../assets/manual/Popover.png)

<details>
<summary>Popover の記述例</summary>

```markdown markvspec-skip reason=requires-cross-section-context
### E-Popover Popover

- anchor: E-Button
- placement: bottom-start
- text: 申込後も変更できます
```

</details>

</div>

<div id="part-tabs" class="gallery-item gallery-wide">

**Tabs**
二つの領域を切り替える

![Tabs の表示例。二つの領域を切り替える](../../assets/manual/Tabs.png)

<details>
<summary>Tabs の記述例</summary>

```markdown markvspec-skip reason=requires-cross-section-context
### E-Tabs Tabs

- items:
  - 契約
    - panel: L-Plan
    - active when: ready
  - 支払い
    - panel: L-Pay
```

</details>

</div>

<div id="part-accordion" class="gallery-item gallery-wide">

**Accordion**
複数の見出しの下で詳細を開く

![Accordion の表示例。複数の見出しの下で詳細を開く](../../assets/manual/Accordion.png)

<details>
<summary>Accordion の記述例</summary>

```markdown markvspec-skip reason=requires-cross-section-context
### E-Accordion Accordion

- items:
  - 特典
    - panel: L-Gift
    - open when: ready
  - 注意
    - panel: L-Note
```

</details>

</div>

<div id="part-disclosure" class="gallery-item gallery-wide">

**Disclosure**
一か所の詳細を開く

![Disclosure の表示例。一か所の詳細を開く](../../assets/manual/Disclosure.png)

<details>
<summary>Disclosure の記述例</summary>

```markdown markvspec-skip reason=requires-cross-section-context
### E-Disclosure Disclosure

- label: 内訳
- panel: L-Detail
- open when: ready
```

</details>

</div>

## 文章・画像・一覧を見せる

見出しの階層、短い値、段落を区別します。実際の画像が解決できない環境では代替テキストと参照先を手がかりにします。

<div id="part-heading" class="gallery-item">

**Heading**
文書内の見出しを置く

![Heading の表示例。文書内の見出しを置く](../../assets/manual/Heading.png)

<details>
<summary>Heading の記述例</summary>

```markdown markvspec-skip reason=requires-cross-section-context
### E-Heading Heading

- level: 2
- text: 申込内容
```

</details>

</div>

<div id="part-text" class="gallery-item">

**Text**
短い値を表示する

![Text の表示例。短い値を表示する](../../assets/manual/Text.png)

<details>
<summary>Text の記述例</summary>

```markdown markvspec-skip reason=requires-cross-section-context
### E-Text Text

- text: 年間プラン
```

</details>

</div>

<div id="part-paragraph" class="gallery-item gallery-wide">

**Paragraph**
まとまった案内文を読ませる

![Paragraph の表示例。まとまった案内文を読ませる](../../assets/manual/Paragraph.png)

<details>
<summary>Paragraph の記述例</summary>

```markdown markvspec-skip reason=requires-cross-section-context
### E-Paragraph Paragraph

- text: 申込内容を確認し、間違いがあれば前の画面で修正してください。
```

</details>

</div>

<div id="part-image" class="gallery-item">

**Image**
画像の役割と参照先を示す

![Image の表示例。画像の役割と参照先を示す](../../assets/manual/Image.png)

<details>
<summary>Image の記述例</summary>

```markdown markvspec-skip reason=requires-cross-section-context
### E-Image Image

- src: plan.png
- alt: プランの比較図
```

</details>

</div>

<div id="part-icon" class="gallery-item">

**Icon**
記号の意味を示す

![Icon の表示例。記号の意味を示す](../../assets/manual/Icon.png)

<details>
<summary>Icon の記述例</summary>

```markdown markvspec-skip reason=requires-cross-section-context
### E-Icon Icon

- name: user-round
- label: 契約者
```

</details>

</div>

<div id="part-divider" class="gallery-item gallery-wide">

**Divider**
二つのまとまりを区切る

![Divider の表示例。二つのまとまりを区切る](../../assets/manual/Divider.png)

<details>
<summary>Divider の記述例</summary>

```markdown markvspec-skip reason=requires-cross-section-context
### E-Divider Divider
```

</details>

</div>

<div id="part-list" class="gallery-item gallery-wide">

**List**
同じ性質の情報を列挙する

![List の表示例。同じ性質の情報を列挙する](../../assets/manual/List.png)

<details>
<summary>List の記述例</summary>

```markdown markvspec-skip reason=requires-cross-section-context
### E-List List

- items: 本人確認, 連絡先の確認
```

</details>

</div>

<div id="part-table" class="gallery-item gallery-wide">

**Table**
列をそろえて複数の値を比較する

![Table の表示例。列をそろえて複数の値を比較する](../../assets/manual/Table.png)

<details>
<summary>Table の記述例</summary>

```markdown markvspec-skip reason=requires-cross-section-context
### E-Table Table

- source: data
- Columns:
  - plan: プラン
  - fee: 月額
- sample rows:
  - row:
    - plan: 入門
    - fee: 500
  - row:
    - plan: 応用
    - fee: 800
```

</details>

</div>
