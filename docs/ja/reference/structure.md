# 文書構造の全体図

<!-- markvspec-coverage:reference.page.structure -->

ボタンの位置は `Layout`、表示する名前は `Elements`、押した後の処理は `Actions` に書きます。[節の一覧](#sections)から記述場所を選び、[ID のたどり方](#references)で関連する定義を確認できます。初めて原文を読むときは、[入門の「文書構造」](../manual/structure.md)で見出しの文言だけを変えてみてください。

## 文書の種類を選ぶ

| 作るもの | 先頭の `type` | 配置を書く場所 |
| --- | --- | --- |
| 一画面 | `screen` | 単独なら `Layout`、共通枠に渡す内容は `Slot: 名前` |
| 複数画面で使う共通枠 | `template` | `Layout` に挿入位置を置き、`Slots` に挿入先の名前を宣言 |
| 別の画面に埋め込む部分画面 | `partial` | 部分画面自身の `Layout`。親にある配置から参照 |
| 複数画面の索引 | `project` | 配置は各ファイルに書く。索引の先頭に `screens` が1件以上必要 |

[プロジェクト索引](file-format.md#プロジェクトファイル)は `.vspec.project.md` に画面と共通枠の参照先を列挙する別形式です。以下は `.vspec.md` に書く画面・共通枠・部分画面の構造です。

## 見出しと箇条書きの階層

先頭の `---` で囲んだ [Front Matter](file-format.md) には `id`・`type`・`title` が必須です。本文は `#` に続けて同じ ID とタイトルを書きます。文書見出しを省いても必須項目の検査は通るため、原文でも確認してください。

図の枝は「どの項目に属するか」を示します。`##` が節、`###` が定義、`####` が定義内の小見出しです。箇条書きの親は、直前の見出しや字下げで決まります。

```text
--- 先頭のメタデータ ---
# ID タイトル
├─ ## States
│  └─ - idle*
├─ ## Layout: mobile
│  └─ ### L1:L-Page Hello page
│     ├─ - stack
│     └─ #### Items
│        └─ - E-ContinueButton
├─ ## Elements
│  └─ ### 3:E-ContinueButton Button
│     ├─ - label: Continue
│     └─ - action: A-Continue
└─ ## Actions
   └─ ### A1:A-Continue Continue
      ├─ #### From
      │  └─ - idle
      └─ #### P1: Process …
         └─ - state: idle
```

<div id="references"></div>

## ID をたどって処理を確認する

[Hello Screen](../../../examples/showcase/hello-screen.html) のボタンを例に、節をまたいで同じ ID を探します。矢印は参照を示します。図や表と照合するための[マーカー](ids.md)（`3:` や `A1:`）は参照に含めません。

```text
Items の E-ContinueButton
  → Elements の 3:E-ContinueButton
    action: A-Continue
      → Actions の A1:A-Continue
        state: idle
          → States の idle*
```

`From` と処理後の `state` がどちらも `idle` なので、このボタンを押しても状態は変わりません。`*` は初期状態の印です。

<div id="sections"></div>

## 節の一覧と推奨順

表の各行は `##` の後に続く名前です。**3種類とも一律に必須の節はありません**。原則として任意で、使う機能や参照によって必要になります。例えば `Items` に要素 ID を書いたら、その定義が必要です。

表は[節の推奨順](sections.md#書ける構文)に並んでいます。`Layout` と `Slot`、`Entry Points` と `Events` はそれぞれ同順位です。前の順位へ戻ると警告が出ますが、後にある定義も ID で参照できます。`Notes` と `Open Questions` は順序検査の対象外です。[文法](grammar.md#recognized-sections)では、自由に書ける節と構造を読み取る節を区別します。

### 状態、配置と差し込み先

| 節 | 使用する文書と条件 | 節の中に書くもの |
| --- | --- | --- |
| [States](sections.md#states) | 画面・共通枠・部分画面で状態を分けるとき | 状態名を列挙。初期状態に `*`、初回表示前の起点に `+` |
| [Layout: 区分名](layout.md) | 単独の画面・共通枠・部分画面で配置を示すとき | `### L-…` などの配置と `#### Items`。区分名を省くと配置が無視される |
| [Slot: 名前](sections.md#slots) | 共通枠を使う画面で中身を渡すとき | `Layout` と同じ階層で配置。名前の後に `: 区分名` も指定可能 |
| [Slots](sections.md#slots) | 共通枠に差し込み先を設けるとき | `### 名前 説明` の下に `required` や `default` |

### 要素、操作とデータ

以下の節は画面・共通枠・部分画面で同じ構文として読み取られます。合成時には画面の `States` が優先され、画面に状態がなければ共通枠の状態を使います。入口は画面側の `Entry Points` だけが引き継がれます。部分画面を描く処理は部分画面側に置きます。

| 節 | 書く内容と参照先 |
| --- | --- |
| [Elements](elements.md) | `### E-… 型` の下に属性。ボタンの `action` から操作を参照 |
| [Form Groups](sections.md#form-groups) | `### F-… 名前` の下に `fields` で入力欄を列挙 |
| [Entry Points](sections.md#entry-points) | `### GET route` などの下に受信項目。`route` を使う場合は先頭にパスが必要 |
| [Events](sections.md#events) | `page.load` や `partial.render` から呼ぶ操作 ID |
| [Actions](actions.md) | `### A-… 名前` の下に `#### From` や工程。分岐から状態や表示先を参照 |
| [Screen Data](actions.md#screen-data) | 操作をまたぐ値の名前と型。操作内だけの宣言はその操作の `Data` へ |
| [View Context](sections.md#view-context) | `### 名前` ごとに表示条件で使う値の型と候補 |
| [View Context Samples](sections.md#view-context-samples) | `### サンプル名` ごとに宣言済みの表示用の値を指定 |
| [Preview Scenarios](sections.md#preview-scenarios) | `### 状態名` に基準のデータ、別名の見出しに追加の表示例 |

### 検証、業務判断、記録

これらも3種類に共通です。検証やルールを参照するときは該当する ID の定義を用意します。

| 節 | 書く内容と参照先 |
| --- | --- |
| [Field Validations](validations.md) | `### V-… 名前` ごとに1つの入力欄と制約 |
| [Cross-field Validations](validations.md#targets) | 複数の入力やフォームを対象にする検証の定義 |
| [Validations](validations.md) | 入口の値や状態に応じた検証の定義 |
| [Business Rules](rules.md) | `### R-… 名前` ごとに業務上の判断と文言 |
| [Error Codes](rules.md#error-codes) | `### ERR-… 名前` ごとにルールや表示先を指定 |
| [History Fields](history.md#history-fields) | 履歴の列を追加・変更するときのキーと属性 |
| [History](history.md#history) | `### 版` ごとに日付、作成者、変更本文 |
| [Notes](file-format.md#本文) | 文書の補足。節の末尾の `### Section Notes` とは範囲が異なる |
| [Open Questions](sections.md#小さな例) | 未決事項。`Notes` と同じく自由記述で、HTML 設計書の補足に掲載 |

## 共通枠から部分画面までたどる

[Profile Home](../../../examples/showcase/profile-page-with-template.html) では、共通枠に差し込んだ本文の中に、独立した状態を持つ部分画面があります。

1. **共通枠で位置を探す。** [Account Shell](../../../examples/showcase/template-shell.html) の `Layout` で `L-MainColumn` の `Items` にある `slot: content` を探します。`Slots` の `### content Main content` がこの名前の宣言です。
2. **画面で中身を探す。** 先頭の [`template`](file-format.md#template) に共通枠の ID とパスを書き、`## Slot: content` で中身を渡します。この画面の直下に `Layout` を置いても、合成した図では無視されます。必須の差し込み先には中身か有効な `default` が必要です。
3. **部分画面の状態を探す。** 画面の `L-ProfileSummaryHost` にある `partial.id` は `PRT-PROFILE-SUMMARY` です。先頭の `references.partials` から[部分画面](../../../examples/showcase/profile-summary.partial.html)のファイルを特定します。[親の配置にある `partial.states`](layout.md#partial-host) の `idle: loaded` に従い、親が `idle` なら子の `loaded` を確認します。

[共通枠と部分画面を組み合わせる手順](../manual/reuse.md)では、静的な HTML に並んだ状態別の図を見比べられます。
