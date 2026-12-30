# 節の順序と書き方

<!-- markvspec-coverage:reference.page.sections -->

`##` で始まる節の名前によって、その下の見出しと箇条書きの意味が決まります。例えば `## Elements` にボタンを定義し、`## Layout: mobile` の `Items` にその ID を書くと、モバイル用の配置にボタンが入ります。

- **配置と表示**　[状態](#states)で画面の違いを表し、[スロット](#slots)に共通の枠に入れる内容を指定します。[シナリオ](#preview-scenarios)は確認用の表示例です。
- **表示例**　[View Context](#view-context) で表示用の値を宣言し、[サンプル](#view-context-samples)に名前を付けます。
- **入力と操作**　[フォーム](#form-groups)で対象をまとめ、[検証](#field-and-cross-field-validations)で条件を指定します。初回表示などのきっかけは[イベント](#events)に書きます。
- **値の参照**　[定義元と使用範囲](#参照式の定義元と使用範囲)で、処理中だけ使える値と後から参照できる値を区別します。

[レイアウトの配置規則](./layout.md)も参照してください。次の抜粋の下に、節の推奨順を示します。文書の種類と節の対応は[文書構造の全体図](structure.md)で確認できます。必要な節だけを使ってください。
節の順序や必須項目でつまずいたら、[ファイル形式の診断](./file-format.md#diagnostics)を確認します。

<div id="書ける構文"></div>

## 節名と推奨順、状態と配置の記述例

```markdown markvspec-skip reason=requires-cross-section-context
## States

- idle*
- loading
- error

## Layout: mobile

### L-Page Page layout

- stack
- gap: md

#### Items

- E-Title
- E-Submit
```

この抜粋の続きに `## Elements` を置き、`E-Title` と `E-Submit` を定義します。[白紙からの作成例](../manual/screen.md)では見出しとボタンを配置しています。

次の表は、MarkVSpec が認識するレベル2の見出しです。`## Layout` だけでは[警告が出て配下のグループが無視されます](layout.md#要素が表示されないとき)。配置を有効にするには `## Layout: mobile` のように区分名を付けます。

<!-- markvspec-generated:reference-sections:start -->
<!-- Generated from packages/core/src/grammar-definition.ts. Edit the definition and run npm run docs:reference. -->

| 節 | 見出しの書き方 | 順序 |
| --- | --- | --- |
| `## States` | `"States"` | 1 |
| `## Layout` | `"Layout" \| "Layout:" , viewport` | 2 |
| `## Slot` | `"Slot:" , slot_name , [ ":" , viewport ]` | 2 |
| `## Slots` | `"Slots"` | 3 |
| `## Elements` | `"Elements"` | 4 |
| `## Form Groups` | `"Form Groups"` | 5 |
| `## Entry Points` | `"Entry Points"` | 6 |
| `## Events` | `"Events"` | 6 |
| `## Actions` | `"Actions"` | 7 |
| `## Screen Data` | `"Screen Data"` | 8 |
| `## View Context` | `"View Context"` | 9 |
| `## View Context Samples` | `"View Context Samples"` | 10 |
| `## Preview Scenarios` | `"Preview Scenarios"` | 11 |
| `## Field Validations` | `"Field Validations"` | 12 |
| `## Cross-field Validations` | `"Cross-field Validations"` | 13 |
| `## Validations` | `"Validations"` | 14 |
| `## Business Rules` | `"Business Rules"` | 15 |
| `## Error Codes` | `"Error Codes"` | 16 |
| `## History Fields` | `"History Fields"` | 17 |
| `## History` | `"History"` | 18 |

節の推奨順 `States, Layout:<viewport>/Slot:<name>, Slots, Elements, Form Groups, Entry Points, Events, Actions, Screen Data, View Context, View Context Samples, Preview Scenarios, Field Validations, Cross-field Validations, Validations, Business Rules, Error Codes, History Fields, History`

`## Notes` と `## Open Questions` は自由記述の節です。画面の図には反映されませんが、HTML 設計書の補足に掲載されます。
<!-- markvspec-generated:reference-sections:end -->

## States

`## States` の箇条書きで、状態名の末尾に印を付けます。操作の `case:`、[表示条件](./layout.md#conditions)、プレビューからは印を外した名前で参照します。

```markdown markvspec-fragment section=screen
## States

- before-load+
- loading*
- idle
- error
```

- **初期状態**　初めに表示する状態1つに `*` を付けます。状態を宣言して印がないと警告が出て、初期表示前を除く先頭の状態を使います。複数の状態に付けても警告が出ます。
- **初期表示前**　[イベント](#events)に `page.load` がある場合は、表示前の起点1つに `+` を付けます。省略すると警告が出ます。`page.load` がなければ省略できます。複数の `+` は警告になり、起点の検査には最初の1つだけを使います。

状態の表示例すべてで同じ表示用の値を使うには、その状態の下に [`requires:`](#composed-preview-scenarios) を書きます。

通常の仕様書の状態図は初期状態から始まります。残りは `+` を除いて宣言順です。例えば `initializing*`、`loading`、`loaded` と書き、先頭のメタデータに `default-state: loaded` を指定しても、最初の図は `initializing` です。`default-state` は[部分画面で表示する状態](layout.md#partial-host)を選ぶときに使われます。

上の `before-load+` と `loading*` の例では、`page.load` が呼ぶ操作の `From` に `before-load` を含め、そこから `loading` へ遷移させます。どちらが欠けても警告が出ます。[状態を分ける判断](../manual/views.md)も参照してください。

## Form Groups

複数の入力をまとめて検証・送信する場合は `## Form Groups` を使います。

```markdown markvspec-skip reason=requires-cross-section-context
## Form Groups

### F-LoginForm Login form

- fields:
  - E-EmailInput
  - E-PasswordInput
- submit: A-SubmitLogin
```

[Login Basic](../../../examples/showcase/login-basic.html) の `F-LoginForm` には、上の2項目に加えて `E-RememberMe` も入ります。[Form Submit Flow](../../../examples/showcase/form-submit-flow.html) の `F-SubmitRequest` は `fields` にメール欄とプラン選択欄を並べ、`submit: A-SubmitRequest` で送信処理を指定します。この処理を呼び出すボタンは、`E-SubmitButton` の `action` で確認できます。

`fields` に入力欄以外を含めると警告が出ます。未定義の要素や `submit` の未定義の操作はエラーです。指定した全項目が存在しても、子孫を含めて全項目をまとめるレイアウトが見つからない場合は警告が出ます。プレビューではグループを詳細にだけ表示します。[複合検証の対象](validations.md#targets)も確認してください。

[出力の表でグループと入力欄を照合する](output.md#inputs)

## Entry Points

[一覧画面](../../../examples/showcase/listing.html)では、Form Groups の後、Events の前にあたる位置に `## Entry Points` を置きます。宣言で送信は発生しません。受信項目がない画面は省略できます。

- **入口の見出し**には GET と POST だけを使えます。`### GET route` には Front Matter の `route` が必須です。パスを直接書く場合は `### GET /listing` や `### POST /search` とします。
- **重複**はメソッドと具体的なパスの組で判定します。`route: /listing` なら `### GET route` と `### GET /listing` の併記は `entry.invalid` エラーです。同じ入口内でのキーや格納先の重複もエラーです。

`params:` の各キーに次のどちらか一方を指定します。型は `string`、`integer`、`boolean` です。

- `target: ${model.検索条件.ページ番号}` は [Screen Data](#screen-data) の宣言から型を決め、受信後も参照する値を格納します。
- `type: boolean` は入口専用の値を宣言します。`${entry.restoreInput}` は初期処理で読み取れます。[初回応答の確定](actions.md#初回応答の境界)で失効します。書き込みや入口を特定できない参照は禁止です。

## Events

初回表示などをきっかけに呼び出す操作を `## Events` に書きます。操作の内容は `## Actions` に定義します。

```markdown markvspec-skip reason=requires-cross-section-context
## Events

- page.load: A-LoadPreferences
```

対応する名前は次の2つです。呼び出し先は同じ文書の [Actions](./actions.md#blocks) に定義します。

- **画面の初回表示**　[Catalog](../../../examples/showcase/catalog.html) の `page.load: A-Prepare` は、表示前の `before-load+` から P1 でアクセス権を確認します。`+` 付きの[状態](#states)、呼び出し先の `From` にその状態があること、初期状態への遷移を確認してください。欠落は警告の対象です。[初回応答の境界](./actions.md#初回応答の境界)を使う場合は境界自体のエラーにも注意してください。
- **部分画面の描画**　[Profile Home](../../../examples/showcase/profile-page-with-template.html) の更新要求に対し、[部分画面の仕様書](../../../examples/showcase/profile-summary.partial.html) の `Events` に `- partial.render: A-BuildProfileSummary` と書きます。子は `fetching` から P1 のサービスを呼びます。親の初回処理は繰り返しません。

未定義の操作、非対応の `page.blur`、ユーザー操作の `E-Save.click` はエラーです。`blur` のようにドットのない非対応名は警告です。クリックは要素の `action` に移します。複数の処理を始める例は [Parallel Initial Load](../../../examples/showcase/parallel-initial-load.html) を参照してください。

## Actions

ボタンやイベントから呼ぶ操作を [Actions](actions.md#action-heading) に宣言します。結果に応じて遷移先や表示内容を変えるときは、[工程の分岐（`case`）](actions.md#case-and-otherwise)に書きます。

表示後の追加応答は親画面の `receive` と `display`、同じ要求内の部分画面の処理は `partial.render` と `server` が担当します。部分更新で初期化はやり直しません。再読み込みすると新たに初期化します。

## Screen Data

複数の操作で使う値を [Screen Data](actions.md#screen-data) に、特定の操作に関わる値を [操作内の Data](actions.md#action-data) に宣言します。どちらも `${model.登録入力.mailAddressPc}` のように参照します。[定義元と使用範囲の一覧](#参照式の定義元と使用範囲)でほかの値との違いを確認できます。

## View Context

`## View Context` に `### 名前` で表示用の値を宣言し、条件から `${view.名前}` で参照します。操作で使う値との区別は[画面データ](../manual/load.md)を参照してください。

- `type:` と、候補を1つ以上並べた `values:` が必須です。欠けるとエラーになります。
- `type: boolean` は `true` と `false` だけを許します。タブ名などは `type: enum` にします。候補が `true` と `false` の2種類だけの `enum` は警告になります。
- 候補の末尾に `*` を付けると既定値になります。省略すると先頭を使います。同じ宣言で複数に付けるとエラーです。

共通枠と画面の両方で使う値は、テンプレートの宣言に [`scope: shared`](#composed-preview-scenarios) を指定します。

## View Context Samples

`### サンプル名` の下に `- ${view.名前}: 値` を書き、追加シナリオの `view:` にサンプル名を指定します。未宣言の名前、候補にない値、存在しないサンプルへの参照はいずれもエラーです。

次の画面の **State Views** では、`idle` と `idle-help` は同じ状態です。`idle-help` だけが `help-open` を選ぶため、手順が表示されます。

```markdown markvspec
---
id: SCR-HELP
type: screen
title: Help
---

# SCR-HELP Help

## States

- idle*

## Layout: desktop

### L-Page Page

- stack

#### Items

- E-Title
- E-Help

## Elements

### E-Title Text

- value: Sign in

### E-Help Text

- value: Enter your email.
- visible when: ${view.open}

## View Context

### open

- type: boolean
- values:
  - false*
  - true

## View Context Samples

### help-open

- ${view.open}: true

## Preview Scenarios

### idle-help

- state: idle
- view: help-open
```

`view:` を省略した場合、プレビューは `default` という名前のサンプルがあれば使います。選んだサンプルにないローカルの値は宣言の既定値を使います。[共有する値と状態で固定する値](#composed-preview-scenarios)は下記の手順で決まります。

## Preview Scenarios

[同じ状態の表示を比べる](../manual/views.md)ときは、`###` の名前で基準と追加を区別します。シナリオは操作を実行しません。

- **基準データ**　状態と同名の見出し（例 `### idle`）で `state:` を省略します。`samples:` と `route:` だけを指定でき、表示は増えません。同名の `state: idle` を繰り返すと警告、別の状態を指定するとエラーです。
- **追加の表示**　状態と異なる名前（例 `### idle-help`）にし、`state:` に既存の状態を書きます。省略や未定義の状態はエラーです。基準の値を引き継ぎ、指定したサンプルやルートの値を上書きできます。

追加の表示には次の指定も使えます。

- 順番を指定しない追加シナリオは、通常は同じ状態の最後の図の後に並びます。
- `before:` は指定した状態またはシナリオの前に表示します。自分自身や未定義の名前はエラーです。
- `cases:` には `操作ID.処理マーカー.case名` を並べます。参照先がなければエラーです。シナリオの `state:` と、同じ文書内の参照先の分岐が `state:` で明示した状態が異なると、通常は警告が出ます。`navigate: SCR-HOME` や `navigate: /signin` のように別画面へ移る場合、その遷移先は比較しません。表示する状態に `requires:` がある場合や、`template:` または `partials:` で別のシナリオを選ぶ場合はエラーです。選ばれた側のシナリオにも同じ判定を適用します。これらの場合、同じ工程に同名の分岐が複数あると参照先を決められないため、エラーになります。
- `view:` は [View Context Samples](#view-context-samples) の名前です。
- [`template:` と `partials:`](#composed-preview-scenarios) は、共通枠と部分画面の追加シナリオを選びます。

基準と追加のどちらでも、`samples:` の対象には定義済みの ID を使います。要素サンプルでは `Table` と `List` に `rows:`、それ以外に単一の値を使います。逆にすると警告が出ます。

次の例では基準のメールアドレスを追加の表示で上書きし、エラーの分岐を選びます。`route:` の例は画面のルートに `:token` がある場合です。

プレビューや出力に使う表示用のデータをまとめて「プレビューデータ」と呼びます。
要素に指定した単一の表示値や `sample rows:`、シナリオに指定した
`samples:` や `route:`、`## View Context Samples` が含まれます。

```markdown markvspec-skip reason=requires-cross-section-context
## Preview Scenarios

### idle

- samples:
  - E-EmailInput: alex@example.com

### idle-validation-error

- state: idle
- cases:
  - A-SubmitLogin.P1.invalid
- samples:
  - E-EmailInput: invalid@example
- route:
  - token: expired
```

エラーやデータが空の状態、ダイアログや一時通知が出た状態、リンクから直接開いた状態を再現できます。
`samples:` には要素ごとの表示例を指定します。`route:` には
ルートパラメーターや URL の `#` 以降の部分に使う値を指定します。

<div id="リンクから開いたときの値を試す"></div>

### パス引数とハッシュを試す

シナリオの `- route:` の下に、次の表の例を一段下げて書きます。画面のパスはファイル冒頭の `route` に書きます。

各作例を開き、`Dynamic Preview` の `State Views` で対象の状態を探します。

| 画面のパス | シナリオの値 | 状態別ビューで確認する場所 |
| --- | --- | --- |
| `route: /settings/tabs` | `- hash: billing` | [Tabs Settings](../../../examples/showcase/tabs-settings.html) の `billing-tab / billing-direct-link` にある `Route Parameters`（ルートパラメータ）表で `hash` の値 `billing` を確認します。タブの `active when` が `${route.hash}` を参照します。 |
| `route: /members/:memberId/source-kind` | `- memberId: M-200` | [Source Kind Metadata](../../../examples/showcase/source-kind-metadata.html) の `loaded` にある同じ表で `memberId` の値 `M-200` を確認します。表示内容仕様で `E-MemberId` の値 `M-200` と取得元 `${route.memberId}` を照合します。 |

`hash` に `:hash` は不要です。ただし画面のパス自体を省くと、`hash` だけでも `screen route is not defined` の警告が出ます。2行目のパスから `:memberId` を外すと、サンプルと参照式の両方に警告が出ます。

<details>
<summary>CLI の検査を警告で失敗させる</summary>

いずれも `validate --fail-on-warnings` は失敗します。

</details>

<details>
<summary>CLI で URL のクエリ文字列を試す</summary>

URL のクエリ文字列を試す場合は、[入口で受け取る値を定義](../manual/load.md#開いた-url-から何を受け取るか)し、[`evaluate` の入力 JSON](cli.md#画面の条件と表示する値の評価)に `query` を指定します。

</details>

[Scenario Preview Data](../../../examples/showcase/scenario-samples.html) と
[Display Effects](../../../examples/showcase/display-effects.html) を参照してください。

<div id="repeat-scenario-rows"></div>

### レイアウトの反復行と選択候補を試す

反復する [レイアウト](layout.md#repeat-layout) の ID を `samples:` に書き、`rows:` に行を並べます。各 `row:` の下に名前と値を指定します。[ChoiceGroup](elements.md#choice-group) の候補は、各質問の候補キーの直下に子の `row:` を並べます。

```markdown markvspec-skip reason=requires-cross-section-context
## Preview Scenarios

### questions-example
- state: ready
- samples:
  - L-Question:
    - rows:
      - row:
        - questionContent: 利用する図書館
        - requiredCode: "1"
        - multiSelect: false
        - answerOptions:
          - row:
            - answerId: library
            - answerContent: 中央図書館
            - defaultSelected: false
```

[質問と興味項目の作例](../../../examples/08-contracts/repeated-questions-ja.vspec.md)で、質問ごとの候補と興味項目の行を同じ画面で確認できます。

反復を0件にするには `rows: []` と書きます。状態の基準データを引き継いだ後にも行が提示されていなければ未評価です。空文字、真偽値、候補や行の順番をサンプルに書いたとおり保持します。例えば `false` は未選択や単一選択を明示する値です。既存データから選択を復元する画面では、復元後の値をサンプルにします。送信や復元処理をサンプルから実行する機能ではありません。

<div id="matched-error-samples"></div>

### 表示行と違反キーの見本を指定する

名前付きシナリオの `state` に表示する状態を、`cases` にエラーを表示する分岐を書きます。`samples:` の中で、反復 Layout の ID には表示行を、分岐が参照する検証の ID には違反行を指定します。違反行には [`match by`](actions.md#match-by) で指定した属性名と値を書きます。

```markdown markvspec-skip reason=requires-cross-section-context
- cases:
  - A-Load.P2.questions-error
- samples:
  - L-Question:
    - rows:
      - row:
        - questionId: Q2
  - V-RequiredQuestion:
    - rows:
      - row:
        - questionId: Q1
      - row:
        - questionId: Q2
```

ここでは照合に使うキーだけを抜き出しています。[原文の作例](../../../examples/08-contracts/repeated-question-errors-ja.vspec.md)では、質問文、選択方式、候補の子行も表示行に含めています。選んだ分岐と提示したキーに従って、図にエラーを表示します。

- **状態の基準データを引き継いでも行が未提示の場合**　表示行または違反行が得られず照合は未評価です。違反行を指定してキーの値が欠けている場合は診断されます。
- **`rows: []` を明示した場合**　その ID の基準データの行を置き換え、0件とします。
- **両方の行を提示し、同じキーを持つ表示行がない場合**　その違反には表示先がありません。上の例では Q1 は表示先なし、Q2 は文言を表示します。キーのない表示行との照合は未評価です。

作例の `violation-keys-unspecified` と `no-violation-keys` では、同じ質問を表示し、違反キーの未提示と0件を比べられます。`display-rows-unspecified` では違反キーだけが分かり、表示先は未評価です。

<div id="composed-preview-scenarios"></div>

### 画面・共通枠・部分画面の表示例を組み合わせる

会員か未認証かのように、画面と共通枠の両方で使う条件は、表示用の値として共有します。処理状態は文書ごとに定義できます。例えば画面は表示済みのまま、共通枠でメニューを開き、一覧にだけエラーを表示できます。

1. **テンプレートで宣言する。** `## View Context` の宣言に型と候補を並べ、`scope: shared` を指定します。テンプレートとそれを参照する画面は、表示条件から同じ `${view.名前}` を使えます。共通枠だけで使う値は `scope` を省略します。部分画面は自身の宣言に基づいて表示用の値と状態で固定する値を決めます。
2. **画面で値を指定する。** `## View Context Samples` の `default` や、`view:` で選ぶサンプルに共有する値を書きます。宣言はテンプレートのものを使います。画面での再宣言、未宣言のキー、候補にない値はエラーになります。
3. **状態で必ず成り立つ値を固定する。** `## States` の状態名の下に `requires:` を書き、さらに字下げして `- ${view.member}: false` のように指定します。会員と未認証の両方で表示する状態では、この指定を省きます。固定値は表示例に適用します。操作の開始条件や分岐条件は [Actions](actions.md#blocks) に書きます。

値はキーごとに決めます。基準の図と追加の図の両方で、まず状態の `requires:` の値を使います。残りは `view:` で選んだサンプルを参照し、まだ値のない共有キーは画面の `default` で補います。それでも未確定ならエラーになります。共有キーには宣言の既定候補を補いません。ローカルの値は従来どおり宣言の既定値を使います。`view:` で明示的に選んだ値が状態の固定値と異なるとエラーになります。補完に使う `default` の値は固定値と異なっていても構いません。

テンプレート単体の表示ではテンプレート自身の `default` を使えます。画面と組み合わせる場合は、画面で確定した共有値を使います。枠の状態が固定した共有値や、枠のシナリオが明示的に選んだサンプルの共有値がこれと異なる場合はエラーになります。枠の単体用の `default` や画面と同名のサンプルから共有値を補完したり、上書きしたりすることはありません。

画面の追加シナリオに、枠のシナリオ名と、部分画面を選ぶ配置先の Layout ID とシナリオ名を書きます。

```markdown markvspec-skip reason=requires-cross-section-context
## Preview Scenarios

### public-refresh-failed
未認証でメニューを開き、一覧にだけ再取得エラーを表示します。

- state: ready
- view: public
- template:
  - scenario: show-menu
- partials:
  - L-News:
    - scenario: refresh-failed
```

指定を省くと、枠は枠の初期状態、部分画面は配置先の [`partial.states` の対応と既定の選択順](layout.md#partial-host)に従います。部分画面のシナリオは、同じファイルを複数の配置先で使う場合も、指定した配置先だけを置き換えます。表示データは、選んだシナリオの状態の基準データに、そのシナリオのサンプルを反映して決まります。この例の一覧には、通常時の一覧データに代わって再取得失敗時のデータが入ります。

状態別の表示（**State Views**）では、概要、ケース欄、図の順に確認できます。枠や子のケース欄には選択したシナリオが示され、子の場合は配置先も表示されます。VS Code ではリンクから定義元のシナリオと分岐に移動できます。`cases:` は操作を定義する文書に書きます。ケース欄は図の根拠を示し、操作の実行や処理順の指定には使いません。

存在しない枠・配置先・シナリオ・分岐や、その表示例では隠れている配置先を指定すると、検証時にエラーが出ます。診断で記述箇所と定義元を確認してください。

[掲示板の作例](../../../examples/showcase/shared-board.html)で、`ready`、`visitor`、`public-refresh-failed` の図を比較できます。最後の図では案内「Sign in」と見出し「News」が残り、メニューが開き、一覧「Latest news」にエラーが表示されます。編集するには、`shared-board.vspec.md`、`shared-frame.vspec.md`、`shared-news.partial.vspec.md` を同じディレクトリに置きます。

## Field And Cross-Field Validations

1つの入力の制約は `## Field Validations`、複数の入力やフォームグループにまたがる検証は `## Cross-field Validations` に書きます。

```markdown markvspec-skip reason=requires-cross-section-context
## Field Validations

### V-EmailRules Email rules

- target: E-EmailInput
- constraints:
  - required:
    - message: Email is required.

## Cross-field Validations

### V-LoginForm Required login fields

- target: F-LoginForm
- inputs:
  - E-EmailInput
  - E-PasswordInput
- check: email and password are both present
```

[Single Field Validation](../../../examples/showcase/single-field-validation.html) と
[Login Basic](../../../examples/showcase/login-basic.html) を参照してください。

[検証対象と診断](validations.md#targets)で、グループを参照する場合と入口の値を検証する場合を比較できます。

## Slots

テンプレートでスロットを宣言する場合は `## Slots`、画面や部分画面からスロットの内容を
渡す場合は `## Slot: name` を使います。

```markdown markvspec-skip reason=requires-cross-section-context
## Slots

### content Main content

- required
- default: E-EmptySlotMessage
```

テンプレート側の各 `## Layout: mobile` などで、挿入先の `#### Items` に `- slot: content` を置きます。次に、[共通枠を参照する画面](file-format.md#template)側で中身を指定します。

```markdown markvspec-skip reason=requires-cross-section-context
## Slot: content

### L-AccountContent Account content

#### Items

- E-Title
```

ビューポートごとに内容を変える場合は `## Slot: name: viewport` と書きます。
[Profile Page With Template](../../../examples/showcase/profile-page-with-template.html) と
[Responsive Slot Page](../../../examples/showcase/responsive-slot-page.html) を参照してください。

同じ名前では、表示中のビューポートに一致する指定、ビューポートなしの指定の順に選びます。同名・同じビューポートの重複は警告です。Responsive Slot Page の `desktop` では「Desktop overview」、`mobile` では指定なしの「Mobile overview」が出ます。どちらもなければ、[Default Slot Page](../../../examples/showcase/default-slot-page.html) のように共通枠の `default` が参照する要素を表示します。[合成後の表](layout.md#composition)で配置を確認できます。

画面の `Slot` や共通枠の `Items` で指定した名前が共通枠の `Slots` にない場合はエラーです。共通枠にある `Layout` のどの区分とも画面の指定が一致しない場合もエラーです。必須の差し込み口には、該当する画面の内容か有効な `default` が必要です。[共通枠と画面を組み合わせる実習](../manual/reuse.md)で指定箇所を確認できます。

## Error Codes

同じエラーに共通のコード、表示先、表示形式を指定するには `## Error Codes` を使います。

```markdown markvspec-skip reason=requires-cross-section-context
## Error Codes

### ER1:ERR-EMAIL-ALREADY-REGISTERED Email already registered

- business rule: R-EmailMustBeUnique
- target: E-SubmitError
- message: Email is already registered.
- display: banner
```

ここでは `E-SubmitError` にバナーを出す方針を記録します。実際の表示先と内容は操作の `case:` の下で `display:` に指定します。[Form Submit Flow](../../../examples/showcase/form-submit-flow.html) では同じコードに `target: E-EmailInput.error` と `display: inline` を指定し、メール欄に文言を出します。

[Error Codes の必須属性と表示方法](rules.md#error-codes)で、操作側に別途書く内容を確認してください。

## History

標準の列を使うときは `## History` から書き始めます。版ごとに日付と作成者を記録し、その下に変更内容を書きます。

```markdown markvspec-fragment section=history
## History

### 0.1

- date: 2026-05-10
- author: Docs Team
- reason: Initial version.

ログイン画面の初版を作成。
```

列を追加・変更する場合は [History Fields](history.md#history-fields) を履歴の前に置きます。日付列の見出しを変えるときも `type: date` と `required: true` を併記して検査を保ちます。
[History And Errors](../../../examples/showcase/history-and-errors.html) を参照してください。

<div id="080-の参照範囲"></div>

## 参照式の定義元と使用範囲

外枠と画面で同じ名前の画面データを宣言しても値は共有されません。例えば画面の `登録入力.consent` に `true` を与えても、外枠の条件からはその値を読めません。条件を書いた文書の宣言と、その文書に与えた値を調べます。値が不明なため表示されない場合と、明示した `false` によって表示されない場合は図だけでは区別できません。

`${名前空間.項目名}` の先頭で定義を探す節が決まります。例えば `${entry.restoreInput}` は受信した値、`${view.selectedTab}` は画面の表示用に選んだ値です。

| 参照例 | 定義元 | 使用範囲 |
| --- | --- | --- |
| `${entry.restoreInput}` | [Entry Points](#entry-points) の params | 受信と初回処理。初回応答後に必要なら `target` を使う |
| `${model.profile.name}` | [Screen Data](#screen-data) または [Actions の Data](actions.md#action-data) | 同じ文書内。別の操作からも参照できる。`scope` は利用範囲の説明、`source` は取得元 |
| `${view.selectedTab}` | View Context | 表示用の選択状態。[共有値](#composed-preview-scenarios)は共通枠で宣言し、画面で値を決める。部分画面には引き継がない |
| `${input.hasErrors}` | [Business Rules の Inputs](rules.md#rule-inputs) | 同じルールの Results 内 |
| `${rule.field}` | [Business Rules の Results](rules.md#名前付き判定結果) | 文書内で一意の名前。合成時も重複を確認 |

`src` 内の外部テンプレート式と区別します。[実例](../../../examples/showcase/decisions.html)・[判定の評価範囲](./rules.md)

<div id="小さな例"></div>

## 要素と未決事項の記述例

```markdown markvspec-skip reason=requires-cross-section-context
## Elements

### E-Message Paragraph

- text: Check your inbox.
- tone: info

## Open Questions

- Should the resend action be visible before 30 seconds?
```

**出力で配置を探す。** [Hello Screen](../../../examples/showcase/hello-screen.html) の `## Layout: mobile` は、英語の **State Views** にある **Layouts** 表で確認できます。節の順序に頼らず、`L1` の `Items` にある3つの ID を Markdown と見比べます。

![L1 の Items は E-Title、E-Lead、E-ContinueButton の順](../../assets/walkthrough/ref-placement.png)

<div id="注意点"></div>

## 節名と説明文を書くときの注意

- 節の見出しには英語の固定名を使います。日本語文書でも `## Elements` のように書きます。
- Markdown の見出しは要素や操作などの宣言に使います。装飾のためだけに使わないでください。
- 要素は ID と型（`### E-Email Input`）、操作は ID と名前（`### A-Save 保存`）で宣言します。マーカーを付ける場合は `### 1:E-Email Input` や `### A1:A-Save 保存` のように ID の前に置きます。
- `#### Items` などの小見出しは、直前に宣言した対象に属します。
- 節名を誤ると、その節の定義が補足の文章として扱われることがあります。配布しないメモには[独立したコメント](file-format.md#authoring-comments)を使います。

## 関連ページ

- [File Format](file-format.md)
- [Elements](elements.md)
- [Actions](actions.md)
- [Business Rules](rules.md)
- [Hello Screen](../../../examples/showcase/hello-screen.html)
